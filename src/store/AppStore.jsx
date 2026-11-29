import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import {
  ADMIN_NAME,
  DEMO_BRAND,
  DEMO_PLAYER,
  RULES,
  brandQuota,
  levelIdx,
  levelOf,
  packageById,
  seedAdminLog,
  seedBrandTx,
  seedBrands,
  seedDailies,
  seedDisputes,
  seedFraudFlags,
  seedInvites,
  seedNotifs,
  seedParticipations,
  seedPlayers,
  seedQuests,
  seedReports,
  seedTargets,
  seedWithdrawals,
} from '../data/mock'
import { isToday, rupiah, uid } from '../utils/format'

const STORAGE_KEY = 'xon-mockup-v1'

const seed = () => ({
  auth: { loggedIn: false, role: null, onboarded: false, playerId: DEMO_PLAYER, brandId: DEMO_BRAND },
  players: seedPlayers(),
  brands: seedBrands(),
  quests: seedQuests(),
  participations: seedParticipations(),
  disputes: seedDisputes(),
  fraudFlags: seedFraudFlags(),
  reports: seedReports(),
  invites: seedInvites(),
  withdrawals: seedWithdrawals(),
  targets: seedTargets(),
  dailies: seedDailies(),
  brandTx: seedBrandTx(),
  notifs: seedNotifs(),
  adminLog: seedAdminLog(),
})

const load = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    /* abaikan */
  }
  return seed()
}

const now = () => new Date().toISOString()
const notif = (role, to, icon, title, body, link) => ({ id: uid('n'), role, to, icon, title, body, link, date: now(), read: false })
const log = (action, target, note = '') => ({ id: uid('al'), action, target, note, date: now(), by: ADMIN_NAME })
const clamp = (n, a, b) => Math.max(a, Math.min(b, n))

/* ---------- Helper murni pada state ---------- */

const findQ = (s, id) => s.quests.find((q) => q.id === id)
const findP = (s, id) => s.participations.find((p) => p.id === id)
const setP = (s, id, fn) => ({ ...s, participations: s.participations.map((p) => (p.id === id ? fn(p) : p)) })
const setPlayer = (s, id, fn) => ({ ...s, players: { ...s.players, [id]: fn(s.players[id]) } })
const setBrand = (s, id, fn) => ({ ...s, brands: { ...s.brands, [id]: fn(s.brands[id]) } })
const addNotifs = (s, ...ns) => ({ ...s, notifs: [...ns, ...s.notifs] })
const addLog = (s, entry) => ({ ...s, adminLog: [entry, ...s.adminLog] })
const markDaily = (s, id, playerId) =>
  playerId === s.auth.playerId ? { ...s, dailies: s.dailies.map((d) => (d.id === id ? { ...d, done: true } : d)) } : s

/** Setujui bukti: bayar reward dari escrow, beri XP (+bonus streak), naikkan reputasi */
function approve(s, pid, { rating = null, comment = '', mode = 'brand' } = {}) {
  const p = findP(s, pid)
  if (!p || p.status === 'selesai') return s
  const q = findQ(s, p.questId)
  const pl = s.players[p.playerId]
  const brand = s.brands[q.brandId]

  // Streak: rating sempurna menambah hitungan; tidak sempurna → kembali normal
  let streak = pl.streak || { days: 0, total: 0, perfect: true, bonus: false }
  let bonus = 0
  if (rating === 5) {
    streak = { ...streak, total: streak.total + 1 }
    if (streak.days >= RULES.streakDays && streak.total >= RULES.streakQuests) {
      streak.bonus = true
      bonus = RULES.streakBonusXp
    }
  } else if (rating !== null) {
    streak = { days: 0, total: 0, perfect: true, bonus: false }
  }
  const xpEarned = q.xp + bonus
  const before = levelOf(pl.xp)
  const after = levelOf(pl.xp + xpEarned)

  let n = setP(s, pid, (x) => ({
    ...x,
    status: 'selesai',
    paidAt: now(),
    xpEarned,
    review: rating ? { rating, comment, date: now() } : null,
    autoApproved: mode === 'auto',
    adminApproved: mode === 'admin',
  }))
  n = setPlayer(n, p.playerId, (x) => ({
    ...x,
    xp: x.xp + xpEarned,
    reputation: clamp((x.reputation ?? 90) + (rating && rating <= 2 ? -2 : 1), 0, 100),
    streak,
  }))
  const how = mode === 'auto' ? 'Lolos otomatis (48 jam tanpa review, cek bersih)' : mode === 'admin' ? 'Disetujui admin melalui sengketa' : `Disetujui ${brand.name}`
  const ns = [
    notif('player', p.playerId, 'money', 'Reward diterima 🎉', `${rupiah(q.reward)} + ${xpEarned} XP · ${how}`, `/p/kerja/${pid}`),
  ]
  if (bonus) ns.push(notif('player', p.playerId, 'streak', 'Bonus streak aktif! 🔥', `+${bonus} XP tambahan untuk setiap quest sempurna mulai sekarang.`, '/p/level'))
  if (after.id !== before.id) ns.push(notif('player', p.playerId, 'level', `Naik ke level ${after.name}! ${after.emoji}`, `Quest baru terbuka: ${after.perk}.`, '/p/level'))
  if (mode !== 'brand') ns.push(notif('brand', q.brandId, 'money', mode === 'auto' ? 'Bukti lolos otomatis' : 'Sengketa diputuskan: player menang', `${pl.name} · ${q.title} · ${rupiah(q.reward)} dibayarkan dari escrow`, `/b/tinjau/${pid}`))
  return addNotifs(n, ...ns)
}

function refundUnused(s, questId, label) {
  const q = findQ(s, questId)
  if (!q.funded) return s
  const used = s.participations.filter((p) => p.questId === questId && ['selesai', 'berjalan', 'ditinjau', 'ditolak', 'sengketa'].includes(p.status)).length
  const refund = Math.max(0, q.slots - used) * q.reward
  if (!refund) return s
  return { ...s, brandTx: [{ id: uid('bt'), brandId: q.brandId, type: 'refund', label: `${label}: ${q.title}`, amount: refund, date: now() }, ...s.brandTx] }
}

function reducer(state, a) {
  const s = state
  switch (a.type) {
    /* ---------------- Auth ---------------- */
    case 'ONBOARDED':
      return { ...s, auth: { ...s.auth, onboarded: true } }
    case 'LOGIN':
      return {
        ...s,
        auth: { ...s.auth, loggedIn: true, onboarded: true, role: a.role, playerId: a.playerId || s.auth.playerId, brandId: a.brandId || s.auth.brandId },
      }
    case 'SWITCH_ROLE':
      return { ...s, auth: { ...s.auth, loggedIn: true, role: a.role } }
    case 'USE_DEMO_ACCOUNTS':
      return { ...s, auth: { ...s.auth, playerId: DEMO_PLAYER, brandId: DEMO_BRAND } }
    case 'LOGOUT':
      return { ...s, auth: { ...s.auth, loggedIn: false, role: null } }
    case 'RESTART':
      return { ...s, auth: { ...seed().auth } }
    case 'RESET':
      return { ...seed(), auth: { ...s.auth, playerId: DEMO_PLAYER, brandId: DEMO_BRAND } }

    /* ---------------- Player: akun ---------------- */
    case 'REGISTER_PLAYER': {
      const pl = {
        id: a.id,
        name: a.name || 'Player Baru',
        phone: a.phone,
        city: '',
        interests: [],
        color: '#2EE6C5',
        xp: 0,
        reputation: 100,
        rating: 0,
        badges: [],
        streak: { days: 0, total: 0, perfect: true, bonus: false },
        referral: { code: (a.name || 'XON').split(' ')[0].toUpperCase() + '-' + a.id.slice(-3).toUpperCase(), invited: 0, qualified: 0, xpEarned: 0 },
        kyc: { status: 'belum' },
        wallets: [],
        push: { quest: true, review: true, wallet: true, promo: false },
        bio: '',
        joined: now(),
        device: 'Android · ID baru',
        isNew: true,
      }
      return { ...s, players: { ...s.players, [a.id]: pl }, auth: { ...s.auth, loggedIn: true, onboarded: true, role: 'player', playerId: a.id } }
    }
    case 'SET_PROFILE':
      return setPlayer(s, a.playerId, (x) => ({ ...x, ...a.data }))
    case 'SET_KYC': {
      let n = setPlayer(s, a.playerId, (x) => ({
        ...x,
        name: a.kyc.name || x.name,
        kyc: { ...x.kyc, ...a.kyc },
        wallets: a.kyc.bank ? [{ id: 'kyc-bank', label: a.kyc.bank.label, sub: a.kyc.bank.number, name: a.kyc.bank.name, em: a.kyc.bank.type === 'ewallet' ? '💳' : '🏦' }] : x.wallets,
      }))
      if (a.kyc.status === 'lolos') n = addNotifs(n, notif('player', a.playerId, 'shield', 'Verifikasi identitas berhasil ✅', 'Kamu sekarang bisa mengambil quest dan menarik reward.', '/p/jelajah'))
      return n
    }
    case 'TOGGLE_PUSH':
      return setPlayer(s, a.playerId, (x) => ({ ...x, push: { ...x.push, [a.key]: !x.push?.[a.key] } }))
    case 'SET_TITLE_BADGE':
      return setPlayer(s, a.playerId, (x) => ({ ...x, titleBadge: a.badge }))

    /* ---------------- Player: quest ---------------- */
    case 'TAKE_QUEST': {
      const q = findQ(s, a.questId)
      const pl = s.players[a.playerId]
      const p = {
        id: a.pid || uid('p'),
        questId: a.questId,
        playerId: a.playerId,
        status: 'berjalan',
        progress: q.objectives.map(() => false),
        takenAt: now(),
        lockedUntil: q.endDate,
        proof: null,
        checks: null,
        ai: null,
        rejectReason: '',
        attempts: 0,
        review: null,
        brandRating: null,
        paidAt: null,
        xpEarned: 0,
        autoApproveAt: null,
      }
      let n = { ...s, participations: [...s.participations, p], invites: s.invites.map((i) => (i.questId === q.id && i.playerId === a.playerId ? { ...i, status: 'diterima' } : i)) }
      n = addNotifs(n, notif('brand', q.brandId, 'user', `${pl.name} mengambil quest`, `${q.title} · slot terkunci sampai deadline`, `/b/quest/${q.id}`))
      return markDaily(n, 'd-take', a.playerId)
    }
    case 'TOGGLE_OBJECTIVE':
      return setP(s, a.pid, (p) => ({ ...p, progress: p.progress.map((v, i) => (i === a.index ? !v : v)) }))
    case 'SUBMIT_PROOF': {
      const p = findP(s, a.pid)
      const q = findQ(s, p.questId)
      const pl = s.players[p.playerId]
      const submittedAt = now()
      let n = setP(s, a.pid, (x) => ({
        ...x,
        status: 'ditinjau',
        proof: a.proof,
        checks: a.checks,
        ai: a.ai,
        submittedAt,
        autoApproveAt: new Date(Date.now() + RULES.autoApproveHours * 3600000).toISOString(),
        attempts: x.attempts + (x.status === 'ditolak' ? 1 : 0),
        rejectReason: '',
      }))
      n = addNotifs(n, notif('brand', q.brandId, 'review', `${pl.name} mengirim bukti`, q.title, `/b/tinjau/${p.id}`))
      return markDaily(n, 'd-submit', p.playerId)
    }
    case 'CANCEL_PARTICIPATION': {
      const p = findP(s, a.pid)
      let n = { ...s, participations: s.participations.filter((x) => x.id !== a.pid) }
      n = setPlayer(n, p.playerId, (x) => ({ ...x, xp: Math.max(0, x.xp - RULES.cancelXpPenalty), reputation: clamp((x.reputation ?? 90) - RULES.cancelRepPenalty, 0, 100) }))
      return n
    }
    case 'OPEN_DISPUTE': {
      const p = findP(s, a.pid)
      const q = findQ(s, p.questId)
      const pl = s.players[p.playerId]
      const d = { id: a.id || uid('d'), pid: a.pid, openedBy: 'player', reason: a.reason, status: 'terbuka', createdAt: now(), slaDue: new Date(Date.now() + RULES.disputeSlaHours * 3600000).toISOString() }
      let n = { ...s, disputes: [d, ...s.disputes] }
      n = setP(n, a.pid, (x) => ({ ...x, status: 'sengketa', disputeId: d.id }))
      return addNotifs(
        n,
        notif('admin', 'admin', 'dispute', 'Sengketa baru (SLA 24 jam)', `${pl.name} vs ${s.brands[q.brandId].name} · ${q.title}`, `/a/sengketa/${d.id}`),
        notif('brand', q.brandId, 'dispute', 'Sengketa dibuka', `${pl.name} mengajukan sengketa atas penolakan bukti. Admin memutuskan ≤24 jam.`, `/b/tinjau/${p.id}`),
      )
    }
    case 'RATE_BRAND': {
      const p = findP(s, a.pid)
      const q = findQ(s, p.questId)
      let n = setP(s, a.pid, (x) => ({ ...x, brandRating: { rating: a.rating, comment: a.comment, date: now() } }))
      n = setBrand(n, q.brandId, (b) => {
        const reputation = clamp((b.reputation ?? 80) + (a.rating >= 4 ? 1 : a.rating <= 2 ? -4 : 0), 0, 100)
        return { ...b, reputation, badBrand: reputation === 0 }
      })
      n = addNotifs(n, notif('brand', q.brandId, 'star', `Rating baru: ${a.rating} bintang`, `Dari ${s.players[p.playerId].name} · ${q.title}`, `/b/profil`))
      return markDaily(n, 'd-rate', p.playerId)
    }
    case 'REPORT_QUEST': {
      const q = findQ(s, a.questId)
      const n = { ...s, reports: [{ id: uid('r'), questId: a.questId, by: a.playerId, reason: a.reason, note: a.note, status: 'terbuka', date: now() }, ...s.reports] }
      return addNotifs(n, notif('admin', 'admin', 'report', 'Laporan quest baru', `"${q.title}" — ${a.reason}`, `/a/quest/${q.id}`))
    }
    case 'WITHDRAW':
      return { ...s, withdrawals: [{ id: uid('wd'), playerId: a.playerId, amount: a.amount, bank: a.bank, date: now(), status: 'berhasil' }, ...s.withdrawals] }
    case 'SET_TARGET':
      return { ...s, targets: { ...s.targets, [a.playerId]: a.target } }

    /* ---------------- Brand ---------------- */
    case 'REGISTER_BRAND': {
      const b = { reputation: 100, rating: 0, package: 'starter', firstQuestApproved: false, totalQuests: 0, color: '#2EE6C5', ...a.brand }
      let n = { ...s, brands: { ...s.brands, [b.id]: b }, auth: { ...s.auth, loggedIn: true, onboarded: true, role: 'brand', brandId: b.id } }
      return addNotifs(n, notif('admin', 'admin', 'shield', 'Pengajuan KYB baru', `${b.name} · ${b.industry}`, `/a/kyb/${b.id}`))
    }
    case 'UPDATE_BRAND': {
      const before = s.brands[a.brandId]
      const n = setBrand(s, a.brandId, (b) => ({ ...b, ...a.data, kyb: { ...b.kyb, ...(a.data.kyb || {}) } }))
      // Pengajuan ulang KYB → masuk antrean admin
      if (a.data.kyb?.status === 'diproses' && before.kyb?.status !== 'diproses')
        return addNotifs(n, notif('admin', 'admin', 'shield', 'Pengajuan ulang KYB', `${before.name} memperbaiki data verifikasi usaha`, `/a/kyb/${a.brandId}`))
      return n
    }
    case 'SAVE_QUEST': {
      const brand = s.brands[a.quest.brandId]
      let quest = { ...a.quest }
      // Quest pertama brand → ditinjau admin sebelum tayang
      if (quest.status === 'aktif' && !brand.firstQuestApproved) quest.status = 'ditinjau_admin'
      const exists = s.quests.some((q) => q.id === quest.id)
      const needsFunding = ['aktif', 'ditinjau_admin'].includes(quest.status) && !quest.funded
      let n = { ...s }
      if (needsFunding) {
        const total = quest.slots * quest.reward
        quest.funded = true
        n.brandTx = [
          { id: uid('bt'), brandId: quest.brandId, type: 'fee', label: `Biaya layanan 5%: ${quest.title}`, amount: -Math.round(total * RULES.feeRate), date: now() },
          { id: uid('bt'), brandId: quest.brandId, type: 'escrow', label: `Escrow: ${quest.title}`, amount: -total, date: now() },
          ...s.brandTx,
        ]
      }
      n.quests = exists ? s.quests.map((q) => (q.id === quest.id ? quest : q)) : [quest, ...s.quests]
      if (quest.status === 'ditinjau_admin') n = addNotifs(n, notif('admin', 'admin', 'quest', 'Quest pertama menunggu tinjauan', `${brand.name} · ${quest.title}`, `/a/quest/${quest.id}`))
      return n
    }
    case 'CLOSE_QUEST': {
      let n = refundUnused(s, a.questId, 'Pengembalian sisa escrow')
      return { ...n, quests: n.quests.map((q) => (q.id === a.questId ? { ...q, status: 'selesai' } : q)) }
    }
    case 'DELETE_QUEST':
      return { ...s, quests: s.quests.filter((q) => q.id !== a.questId) }
    case 'APPROVE_WORK':
      return approve(s, a.pid, { rating: a.rating, comment: a.comment, mode: 'brand' })
    case 'REJECT_WORK': {
      const p = findP(s, a.pid)
      const q = findQ(s, p.questId)
      let n = setP(s, a.pid, (x) => ({ ...x, status: 'ditolak', rejectReason: a.reason }))
      n = setPlayer(n, p.playerId, (x) => ({ ...x, reputation: clamp((x.reputation ?? 90) - RULES.rejectRepPenalty, 0, 100) }))
      return addNotifs(n, notif('player', p.playerId, 'reject', 'Bukti ditolak', `${q.title}: "${a.reason}". Kirim ulang atau ajukan sengketa.`, `/p/kerja/${p.id}`))
    }
    case 'TOPUP':
      return { ...s, brandTx: [{ id: uid('bt'), brandId: a.brandId, type: 'topup', label: `Top up via ${a.method}`, amount: a.amount, date: now() }, ...s.brandTx] }
    case 'SET_PACKAGE': {
      const pkg = packageById(a.package)
      let n = setBrand(s, a.brandId, (b) => ({ ...b, package: pkg.id }))
      if (pkg.price) n = { ...n, brandTx: [{ id: uid('bt'), brandId: a.brandId, type: 'paket', label: `Paket ${pkg.name} (1 bulan)`, amount: -pkg.price, date: now() }, ...n.brandTx] }
      return n
    }
    case 'INVITE_PLAYER': {
      const q = findQ(s, a.questId)
      const b = s.brands[q.brandId]
      const n = { ...s, invites: [{ id: uid('i'), questId: a.questId, playerId: a.playerId, brandId: q.brandId, status: 'terkirim', date: now() }, ...s.invites] }
      return addNotifs(n, notif('player', a.playerId, 'invite', `Undangan quest dari ${b.name} ✉️`, `Kamu diundang khusus ke "${q.title}"`, `/p/quest/${q.id}`))
    }

    /* ---------------- Admin ---------------- */
    case 'KYB_DECISION': {
      const b = s.brands[a.brandId]
      let n = setBrand(s, a.brandId, (x) => ({ ...x, kyb: { ...x.kyb, status: a.approve ? 'lolos' : 'ditolak', note: a.note, verifiedAt: a.approve ? now() : null }, blocked: a.block || x.blocked }))
      n = addLog(n, log(a.approve ? 'KYB disetujui' : a.block ? 'KYB ditolak & akun tiruan diblokir' : 'KYB ditolak', b.name, a.note))
      return addNotifs(
        n,
        notif('brand', a.brandId, 'shield', a.approve ? 'Brand Terverifikasi ✅' : 'Verifikasi usaha ditolak', a.approve ? 'Badge Brand Terverifikasi aktif. Kamu sekarang bisa memasang quest.' : `Alasan: ${a.note || '-'}`, '/b/kyb'),
      )
    }
    case 'KYC_DECISION': {
      const pl = s.players[a.playerId]
      let n = setPlayer(s, a.playerId, (x) => ({ ...x, kyc: { ...x.kyc, status: a.approve ? 'lolos' : 'ditolak', note: a.note } }))
      n = addLog(n, log(a.approve ? 'KYC disetujui (manual)' : 'KYC ditolak', pl.name, a.note))
      return addNotifs(n, notif('player', a.playerId, 'shield', a.approve ? 'Verifikasi identitas berhasil ✅' : 'Verifikasi identitas ditolak', a.note || '', '/p/profil'))
    }
    case 'QUEST_DECISION': {
      const q = findQ(s, a.questId)
      let n = { ...s, quests: s.quests.map((x) => (x.id === a.questId ? { ...x, status: a.approve ? 'aktif' : 'ditolak', adminNote: a.note } : x)) }
      if (a.approve) n = setBrand(n, q.brandId, (b) => ({ ...b, firstQuestApproved: true }))
      else n = refundUnused(n, a.questId, 'Pengembalian escrow (quest ditolak)')
      n = addLog(n, log(a.approve ? 'Quest disetujui tayang' : 'Quest ditolak', q.title, a.note))
      return addNotifs(n, notif('brand', q.brandId, 'quest', a.approve ? 'Quest kamu sudah tayang 🚀' : 'Quest ditolak admin', a.approve ? q.title : `${q.title} — ${a.note}. Dana escrow dikembalikan.`, `/b/quest/${q.id}`))
    }
    case 'TAKEDOWN_QUEST': {
      const q = findQ(s, a.questId)
      let n = { ...s, quests: s.quests.map((x) => (x.id === a.questId ? { ...x, status: 'takedown', adminNote: a.note } : x)) }
      n = { ...n, reports: n.reports.map((r) => (r.questId === a.questId ? { ...r, status: 'ditindak' } : r)) }
      n = refundUnused(n, a.questId, 'Pengembalian escrow (takedown)')
      n = addLog(n, log('Quest di-takedown', q.title, a.note))
      const reporters = [...new Set(s.reports.filter((r) => r.questId === a.questId).map((r) => r.by))]
      return addNotifs(
        n,
        notif('brand', q.brandId, 'warning', 'Quest diturunkan admin', `${q.title} — ${a.note}`, `/b/quest/${q.id}`),
        ...reporters.map((pid) => notif('player', pid, 'shield', 'Laporanmu ditindaklanjuti', `Quest "${q.title}" sudah diturunkan. Terima kasih!`, '/p/beranda')),
      )
    }
    case 'DISMISS_REPORTS': {
      const q = findQ(s, a.questId)
      const n = { ...s, reports: s.reports.map((r) => (r.questId === a.questId ? { ...r, status: 'ditolak' } : r)) }
      return addLog(n, log('Laporan quest ditolak', q.title, a.note))
    }
    case 'RESOLVE_DISPUTE': {
      const d = s.disputes.find((x) => x.id === a.disputeId)
      const p = findP(s, d.pid)
      const q = findQ(s, p.questId)
      const pl = s.players[p.playerId]
      let n = { ...s, disputes: s.disputes.map((x) => (x.id === d.id ? { ...x, status: 'selesai', winner: a.winner, note: a.note, decidedAt: now() } : x)) }
      if (a.winner === 'player') n = approve(n, d.pid, { mode: 'admin' })
      else {
        n = setP(n, d.pid, (x) => ({ ...x, status: 'ditolak', final: true, rejectReason: `${x.rejectReason} (keputusan final admin)` }))
        n = addNotifs(n, notif('player', p.playerId, 'dispute', 'Sengketa diputuskan', `Penolakan brand dipertahankan: ${a.note}`, `/p/kerja/${p.id}`), notif('brand', q.brandId, 'dispute', 'Sengketa diputuskan: brand menang', `${pl.name} · ${q.title}`, `/b/tinjau/${p.id}`))
      }
      return addLog(n, log('Sengketa diputuskan', `${q.title} · ${pl.name}`, `${a.winner === 'player' ? 'Player' : 'Brand'} menang — ${a.note}`))
    }
    case 'FRAUD_ACTION': {
      const f = s.fraudFlags.find((x) => x.id === a.flagId)
      const pl = s.players[f.playerId]
      let n = { ...s, fraudFlags: s.fraudFlags.map((x) => (x.id === a.flagId ? { ...x, status: a.action === 'blokir' ? 'diblokir' : 'aman' } : x)) }
      n = setPlayer(n, f.playerId, (x) => ({ ...x, blocked: a.action === 'blokir', flagged: a.action === 'blokir' }))
      return addLog(n, log(a.action === 'blokir' ? 'Akun diblokir' : 'Flag ditandai aman', pl.name, `${f.type} — ${a.note || ''}`))
    }
    case 'APPEAL_DECISION': {
      const f = s.fraudFlags.find((x) => x.id === a.flagId)
      const pl = s.players[f.playerId]
      let n = { ...s, fraudFlags: s.fraudFlags.map((x) => (x.id === a.flagId ? { ...x, status: a.accept ? 'aman' : 'diblokir', appeal: { ...x.appeal, status: a.accept ? 'diterima' : 'ditolak' } } : x)) }
      if (a.accept) n = setPlayer(n, f.playerId, (x) => ({ ...x, blocked: false, flagged: false }))
      return addLog(n, log(a.accept ? 'Banding diterima, blokir dicabut' : 'Banding ditolak', pl.name, a.note))
    }

    /* ---------------- Sistem ---------------- */
    case 'AUTO_APPROVE_DUE': {
      const due = s.participations.filter(
        (p) => p.status === 'ditinjau' && p.autoApproveAt && new Date(p.autoApproveAt) <= new Date() && p.checks && !Object.values(p.checks).includes('gagal'),
      )
      return due.reduce((acc, p) => approve(acc, p.id, { mode: 'auto' }), s)
    }
    case 'READ_NOTIFS':
      return { ...s, notifs: s.notifs.map((n) => (n.role === a.role && n.to === a.to ? { ...n, read: true } : n)) }
    case 'READ_NOTIF':
      return { ...s, notifs: s.notifs.map((n) => (n.id === a.id ? { ...n, read: true } : n)) }
    default:
      return s
  }
}

const StoreCtx = createContext(null)

export function AppStoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  const [toast, setToast] = useState(null)
  const timer = useRef()

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      /* abaikan */
    }
  }, [state])

  // Cek bukti yang melewati 48 jam tanpa review (saat dibuka & tiap menit)
  useEffect(() => {
    dispatch({ type: 'AUTO_APPROVE_DUE' })
    const t = setInterval(() => dispatch({ type: 'AUTO_APPROVE_DUE' }), 60000)
    return () => clearInterval(t)
  }, [])

  const showToast = useCallback((msg, kind = 'success') => {
    clearTimeout(timer.current)
    setToast({ msg, kind, key: Date.now() })
    timer.current = setTimeout(() => setToast(null), 2600)
  }, [])

  const value = useMemo(() => ({ state, dispatch, toast, showToast }), [state, toast, showToast])
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export const useStore = () => useContext(StoreCtx)

/* =========================================================
   SELECTOR
   ========================================================= */

/** Akun yang sedang aktif */
export function useMe() {
  const { state } = useStore()
  return { player: state.players[state.auth.playerId], brand: state.brands[state.auth.brandId], playerId: state.auth.playerId, brandId: state.auth.brandId }
}

export function useQuestHelpers() {
  const { state } = useStore()
  const meP = state.auth.playerId
  return useMemo(() => {
    const filled = (q) => q.baseFilled + state.participations.filter((p) => p.questId === q.id).length
    const participantsOf = (qid) => state.participations.filter((p) => p.questId === qid)
    const myParticipation = (qid) => state.participations.find((p) => p.questId === qid && p.playerId === meP)
    const quest = (id) => state.quests.find((q) => q.id === id)
    const participation = (id) => state.participations.find((p) => p.id === id)
    const brandOf = (q) => state.brands[q.brandId]
    const playerOf = (id) => state.players[id]
    const takenToday = state.participations.filter((p) => p.playerId === meP && isToday(p.takenAt)).length
    const invitedTo = (qid) => state.invites.find((i) => i.questId === qid && i.playerId === meP)
    /** Bisakah player aktif mengambil quest ini? */
    const canTake = (q) => {
      const pl = state.players[meP]
      if (q.status !== 'aktif') return { ok: false, reason: 'closed', label: 'Quest tidak aktif' }
      if (myParticipation(q.id)) return { ok: false, reason: 'taken', label: 'Sudah diambil' }
      if (pl.blocked) return { ok: false, reason: 'blocked', label: 'Akun diblokir' }
      if (pl.kyc?.status !== 'lolos') return { ok: false, reason: 'kyc', label: 'Verifikasi identitas dulu' }
      if (levelIdx(levelOf(pl.xp).id) < levelIdx(q.minLevel)) return { ok: false, reason: 'level', label: 'Level belum cukup' }
      if (filled(q) >= q.slots) return { ok: false, reason: 'full', label: 'Slot penuh' }
      if (takenToday >= RULES.dailyQuestLimit) return { ok: false, reason: 'limit', label: 'Batas quest harian tercapai' }
      return { ok: true }
    }
    return { filled, participantsOf, myParticipation, quest, participation, brandOf, playerOf, canTake, takenToday, invitedTo }
  }, [state.participations, state.quests, state.players, state.brands, state.invites, meP])
}

export function usePlayerFinance(playerId) {
  const { state } = useStore()
  const id = playerId || state.auth.playerId
  return useMemo(() => {
    const payments = state.participations
      .filter((p) => p.playerId === id && p.status === 'selesai' && p.paidAt)
      .map((p) => {
        const q = state.quests.find((x) => x.id === p.questId)
        return { id: p.id, type: 'in', label: q.title, sub: state.brands[q.brandId].name, amount: q.reward, date: p.paidAt }
      })
    const outs = state.withdrawals.filter((w) => w.playerId === id).map((w) => ({ id: w.id, type: 'out', label: 'Tarik saldo', sub: w.bank, amount: w.amount, date: w.date }))
    const tx = [...payments, ...outs].sort((a, b) => new Date(b.date) - new Date(a.date))
    const totalIn = payments.reduce((s, x) => s + x.amount, 0)
    const totalOut = outs.reduce((s, x) => s + x.amount, 0)
    const pendingList = state.participations
      .filter((p) => p.playerId === id && ['berjalan', 'ditinjau', 'ditolak', 'sengketa'].includes(p.status))
      .map((p) => ({ p, q: state.quests.find((q) => q.id === p.questId) }))
    const pending = pendingList.reduce((s, x) => s + (x.q?.reward || 0), 0)
    const t = state.targets[id]
    const targetSaved = t ? payments.filter((x) => new Date(x.date) >= new Date(t.createdAt)).reduce((s, x) => s + x.amount, 0) : 0
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    const thisMonth = payments.filter((x) => new Date(x.date) >= monthStart).reduce((s, x) => s + x.amount, 0)
    const withdrawnToday = outs.filter((x) => isToday(x.date)).reduce((s, x) => s + x.amount, 0)
    const avgPay = payments.length ? totalIn / payments.length : 150000
    return { tx, payments, balance: totalIn - totalOut, totalIn, pending, pendingList, target: t, targetSaved, thisMonth, avgPay, withdrawnToday }
  }, [state.participations, state.quests, state.withdrawals, state.targets, state.brands, id])
}

export function useBrandFinance(brandId) {
  const { state } = useStore()
  const id = brandId || state.auth.brandId
  return useMemo(() => {
    const tx = state.brandTx.filter((t) => t.brandId === id)
    const balance = tx.reduce((s, t) => s + t.amount, 0)
    const mine = state.quests.filter((q) => q.brandId === id)
    const funded = mine.filter((q) => ['aktif', 'ditinjau_admin'].includes(q.status) && q.funded)
    const paidFor = (qid) => state.participations.filter((p) => p.questId === qid && p.status === 'selesai').length
    const held = funded.reduce((s, q) => s + (q.slots - paidFor(q.id)) * q.reward, 0)
    const paidOut = state.participations
      .filter((p) => p.status === 'selesai' && mine.some((q) => q.id === p.questId))
      .reduce((s, p) => s + mine.find((q) => q.id === p.questId).reward, 0)
    const fees = -tx.filter((t) => t.type === 'fee').reduce((s, t) => s + t.amount, 0)
    const activeCount = mine.filter((q) => ['aktif', 'ditinjau_admin'].includes(q.status)).length
    const quota = brandQuota(state.brands[id])
    return { tx, balance, held, paidOut, fees, activeCount, quota }
  }, [state.brandTx, state.quests, state.participations, state.brands, id])
}

/** Daftar submission untuk brand aktif */
export function useBrandSubmissions(brandId) {
  const { state } = useStore()
  const id = brandId || state.auth.brandId
  return useMemo(() => {
    const qids = new Set(state.quests.filter((q) => q.brandId === id).map((q) => q.id))
    return state.participations.filter((p) => qids.has(p.questId))
  }, [state.participations, state.quests, id])
}

export function useAdminStats() {
  const { state } = useStore()
  return useMemo(() => {
    const kybQueue = Object.values(state.brands).filter((b) => b.kyb?.status === 'diproses')
    const kycQueue = Object.values(state.players).filter((p) => p.kyc?.status === 'diproses')
    const questQueue = state.quests.filter((q) => q.status === 'ditinjau_admin')
    const openReports = state.reports.filter((r) => r.status === 'terbuka')
    const reportedQuests = [...new Set(openReports.map((r) => r.questId))].map((id) => state.quests.find((q) => q.id === id)).filter(Boolean)
    const openDisputes = state.disputes.filter((d) => d.status === 'terbuka')
    const openFlags = state.fraudFlags.filter((f) => f.status === 'terbuka')
    const appeals = state.fraudFlags.filter((f) => f.appeal?.status === 'menunggu')
    const escrowHeld = state.quests
      .filter((q) => ['aktif', 'ditinjau_admin'].includes(q.status) && q.funded)
      .reduce((s, q) => s + (q.slots - state.participations.filter((p) => p.questId === q.id && p.status === 'selesai').length) * q.reward, 0)
    const payouts = state.participations.filter((p) => p.status === 'selesai' && p.paidAt)
    const payoutTotal = payouts.reduce((s, p) => s + (state.quests.find((q) => q.id === p.questId)?.reward || 0), 0)
    const feeRevenue = -state.brandTx.filter((t) => t.type === 'fee').reduce((s, t) => s + t.amount, 0)
    const packageRevenue = -state.brandTx.filter((t) => t.type === 'paket').reduce((s, t) => s + t.amount, 0)
    const suspicious = state.withdrawals.filter((w) => w.suspicious)
    return { kybQueue, kycQueue, questQueue, openReports, reportedQuests, openDisputes, openFlags, appeals, escrowHeld, payouts, payoutTotal, feeRevenue, packageRevenue, suspicious }
  }, [state])
}

export function useUnread(role) {
  const { state } = useStore()
  const to = role === 'player' ? state.auth.playerId : role === 'brand' ? state.auth.brandId : 'admin'
  return state.notifs.filter((n) => n.role === role && n.to === to && !n.read).length
}
