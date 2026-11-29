import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, Bell, Check, ChevronRight, Clock, Flame, Lock, Mail, ShieldAlert, Target } from 'lucide-react'
import { RULES, badgeById, kategoriById, levelIdx, levelOf, nextLevelOf } from '../../data/mock'
import { useMe, usePlayerFinance, useQuestHelpers, useStore, useUnread } from '../../store/AppStore'
import { labelSisaHari, rupiah, rupiahSingkat, sapaan } from '../../utils/format'
import { Avatar, ProgressBar, Tier, XpTag } from '../../components/ui'
import QuestCard, { QuestCover } from '../../components/QuestCard'

export default function Beranda() {
  const nav = useNavigate()
  const { state } = useStore()
  const { player } = useMe()
  const fin = usePlayerFinance()
  const { filled, myParticipation, brandOf } = useQuestHelpers()
  const unread = useUnread('player')
  const lvl = levelOf(player.xp)
  const next = nextLevelOf(player.xp)
  const kycOk = player.kyc?.status === 'lolos'
  const title = badgeById(player.titleBadge)

  const live = state.quests.filter((q) => q.status === 'aktif' && !brandOf(q).blocked)
  const open = live.filter((q) => !myParticipation(q.id) && filled(q) < q.slots)
  const reachable = open.filter((q) => levelIdx(q.minLevel) <= levelIdx(lvl.id))
  const nearby = reachable.filter((q) => !q.online && q.distanceKm != null && q.distanceKm < 20).sort((a, b) => a.distanceKm - b.distanceKm)
  const forYou = reachable.filter((q) => (player.interests || []).includes(q.category)).sort((a, b) => b.reward - a.reward)
  const locked = open.filter((q) => levelIdx(q.minLevel) > levelIdx(lvl.id)).sort((a, b) => levelIdx(a.minLevel) - levelIdx(b.minLevel))
  const ongoing = state.participations.filter((p) => p.playerId === player.id && ['berjalan', 'ditolak'].includes(p.status) && !p.final)
  const invites = state.invites.filter((i) => i.playerId === player.id && i.status === 'terkirim')
  const streak = player.streak || { days: 0, total: 0 }
  const t = fin.target
  const tPct = t ? Math.min(100, Math.round((fin.targetSaved / t.amount) * 100)) : 0

  return (
    <div className="pad pb-nav">
      {/* Header */}
      <div className="row" style={{ padding: '12px 0 16px' }}>
        <button onClick={() => nav('/p/profil')}>
          <Avatar name={player.name} color={player.color} size={44} />
        </button>
        <div className="grow">
          <div className="small muted bold">{sapaan()},</div>
          <div className="h3 row gap6">
            {player.name.split(' ')[0]} {title && <span title={title.name}>{title.emoji}</span>}
          </div>
        </div>
        <Tier xp={player.xp} />
        <button className="icon-btn solid" onClick={() => nav('/p/notifikasi')} aria-label="Notifikasi">
          <Bell size={20} />
          {unread > 0 && <span className="dot" />}
        </button>
      </div>

      {!kycOk && (
        <button className="card tap row mb12 outline-primary" onClick={() => nav('/p/kyc')}>
          <span className="list-ic" style={{ background: 'var(--primary-50)', color: 'var(--primary)' }}>
            <ShieldAlert size={20} />
          </span>
          <span className="grow">
            <b className="small" style={{ display: 'block' }}>
              {player.kyc?.status === 'ditolak' ? 'Verifikasi ditolak' : 'Verifikasi identitas dulu'}
            </b>
            <span className="xs ink2">{player.kyc?.status === 'ditolak' ? player.kyc.note : 'Saat ini kamu hanya bisa melihat quest. Verifikasi KTP + selfie untuk mulai ambil quest.'}</span>
          </span>
          <ChevronRight size={18} color="var(--muted)" />
        </button>
      )}

      {/* Saldo */}
      <div className="hero">
        <div className="small muted-w bold">Saldo reward</div>
        <div className="row between mt4">
          <div className="xbold" style={{ fontSize: 28, letterSpacing: '-0.02em' }}>
            {rupiah(fin.balance)}
          </div>
          <button className="btn sm btn-primary" onClick={() => nav('/p/tarik')}>
            Tarik <ArrowUpRight size={15} />
          </button>
        </div>
        <div className="row mt16" style={{ gap: 8 }}>
          <div className="glass grow">
            <div className="xs muted-w">Bulan ini</div>
            <div className="bold">{rupiahSingkat(fin.thisMonth)}</div>
          </div>
          <div className="glass grow">
            <div className="xs muted-w">Pending</div>
            <div className="bold">{rupiahSingkat(fin.pending)}</div>
          </div>
        </div>
      </div>

      {/* Level */}
      <button className="card tap mt12" onClick={() => nav('/p/level')}>
        <div className="row between">
          <span className="row gap6">
            <Tier xp={player.xp} />
            <span className="px small">{player.xp.toLocaleString('id-ID')} XP</span>
          </span>
          {next ? <span className="xs muted bold">{(next.min - player.xp).toLocaleString('id-ID')} XP lagi ke {next.emoji} {next.name}</span> : <span className="xs text-teal bold">Level tertinggi!</span>}
        </div>
        <div className="mt12">
          <ProgressBar value={player.xp - lvl.min} max={(next?.min || player.xp) - lvl.min || 1} variant="pixel teal" />
        </div>
        <div className="row between mt8 xs">
          <span className="muted bold">Reputasi {player.reputation}/100</span>
          {locked.length > 0 && next && (
            <span className="text-primary bold row gap4">
              <Lock size={12} /> {locked.filter((q) => q.minLevel === next.id).length} quest menunggu di {next.name}
            </span>
          )}
        </div>
      </button>

      {/* Daily & streak */}
      <div className="card mt12">
        <div className="row between">
          <span className="row gap6 bold small">
            <Flame size={17} color="var(--warning)" /> Streak {streak.days} hari
          </span>
          <span className={`badge ${streak.bonus ? 'success' : 'warning'}`}>{streak.bonus ? `Bonus +${RULES.streakBonusXp} XP aktif` : `${Math.min(streak.total, RULES.streakQuests)}/${RULES.streakQuests} quest sempurna`}</span>
        </div>
        {!streak.bonus && (
          <div className="mt8">
            <ProgressBar value={streak.total} max={RULES.streakQuests} variant="thin" thin />
          </div>
        )}
        <div className="divider" style={{ margin: '12px 0 4px' }} />
        <div className="xs muted bold mb8" style={{ marginTop: 8 }}>
          MISI HARIAN
        </div>
        {state.dailies.map((d) => (
          <div key={d.id} className="check-row">
            <span className={`check-dot ${d.done ? 'ok' : 'wait'}`}>{d.done ? <Check size={13} strokeWidth={3} /> : ''}</span>
            <span className={`grow ${d.done ? 'muted' : ''}`} style={{ textDecoration: d.done ? 'line-through' : 'none' }}>
              {d.title}
            </span>
            <XpTag xp={d.xp} />
          </div>
        ))}
      </div>

      {/* Undangan */}
      {invites.length > 0 && (
        <>
          <div className="section-head">
            <h2>✉️ Undangan Khusus</h2>
          </div>
          <div className="stack">
            {invites.map((i) => {
              const q = state.quests.find((x) => x.id === i.questId)
              return (
                <button key={i.id} className="card tap row outline-teal" onClick={() => nav(`/p/quest/${q.id}`)}>
                  <span className="list-ic" style={{ background: 'var(--teal-50)', color: 'var(--teal)' }}>
                    <Mail size={19} />
                  </span>
                  <span className="grow">
                    <span className="xs muted bold">{brandOf(q).name} mengundangmu</span>
                    <span className="bold small ellipsis" style={{ display: 'block' }}>{q.title}</span>
                  </span>
                  <span className="bold small">{rupiahSingkat(q.reward)}</span>
                </button>
              )
            })}
          </div>
        </>
      )}

      {/* Quest berjalan */}
      {ongoing.length > 0 && (
        <>
          <div className="section-head">
            <h2>Lanjutkan Quest</h2>
            <button className="link" onClick={() => nav('/p/quest')}>
              Lihat semua
            </button>
          </div>
          <div className="stack">
            {ongoing.slice(0, 2).map((p) => {
              const q = state.quests.find((x) => x.id === p.questId)
              const done = p.progress.filter(Boolean).length
              return (
                <button key={p.id} className="card tap" onClick={() => nav(`/p/kerja/${p.id}`)}>
                  <div className="row">
                    <QuestCover quest={q} size={42} />
                    <div className="grow">
                      <div className="bold ellipsis" style={{ fontSize: 14 }}>
                        {q.title}
                      </div>
                      <div className="xs muted bold row gap4 mt4">
                        {p.status === 'ditolak' ? (
                          <span className="text-danger">✕ Ditolak — kirim ulang</span>
                        ) : (
                          <>
                            <Clock size={12} /> Slot terkunci · {labelSisaHari(q.endDate)}
                          </>
                        )}
                      </div>
                    </div>
                    <ChevronRight size={18} color="var(--muted)" />
                  </div>
                  <div className="row mt12" style={{ gap: 10 }}>
                    <div className="grow">
                      <ProgressBar value={done} max={p.progress.length} variant="success" thin />
                    </div>
                    <span className="xs bold">
                      {done}/{p.progress.length} tugas
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </>
      )}

      {/* Terdekat */}
      {nearby.length > 0 && (
        <>
          <div className="section-head">
            <h2>📍 Di Sekitarmu</h2>
            <button className="link" onClick={() => nav('/p/jelajah?mode=peta')}>
              Lihat peta
            </button>
          </div>
          <div className="hscroll">
            {nearby.map((q) => {
              const k = kategoriById(q.category)
              const left = q.slots - filled(q)
              return (
                <button key={q.id} className="card tap feature-card" onClick={() => nav(`/p/quest/${q.id}`)}>
                  <div className="band" style={{ background: `linear-gradient(135deg, ${k.color}33, ${k.color}0d)` }}>
                    {k.emoji}
                    <span className={`badge ${left <= 2 ? 'danger' : 'neutral'}`}>{String(q.distanceKm).replace('.', ',')} km</span>
                  </div>
                  <div className="body">
                    <div className="xs muted bold ellipsis">{brandOf(q).name}</div>
                    <div className="bold clamp2 mt4" style={{ fontSize: 14, minHeight: 38 }}>
                      {q.title}
                    </div>
                    <div className="row between mt8">
                      <span className="price">{rupiah(q.reward)}</span>
                      <XpTag xp={q.xp} />
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </>
      )}

      {/* Target */}
      {t && (
        <button className="card tap mt16 row" onClick={() => nav('/p/target')}>
          <span style={{ fontSize: 26 }}>{t.emoji}</span>
          <span className="grow">
            <span className="row between">
              <span className="small bold row gap4">
                <Target size={13} color="var(--teal)" /> {t.name}
              </span>
              <span className="xs bold text-primary">{tPct}%</span>
            </span>
            <span style={{ display: 'block', marginTop: 8 }}>
              <ProgressBar value={fin.targetSaved} max={t.amount} thin />
            </span>
          </span>
          <ChevronRight size={18} color="var(--muted)" />
        </button>
      )}

      {/* Untukmu */}
      <div className="section-head">
        <h2>🎯 Sesuai Minatmu</h2>
        <button className="link" onClick={() => nav('/p/jelajah')}>
          Jelajah
        </button>
      </div>
      <div className="stack">
        {(forYou.length ? forYou : reachable).slice(0, 3).map((q) => (
          <QuestCard key={q.id} quest={q} lockable />
        ))}
      </div>

      {/* Terkunci */}
      {locked.length > 0 && (
        <>
          <div className="section-head">
            <h2>🔒 Target Berikutnya</h2>
            <button className="link" onClick={() => nav('/p/level')}>
              Syarat level
            </button>
          </div>
          <div className="stack">
            {locked.slice(0, 2).map((q) => (
              <QuestCard key={q.id} quest={q} lockable showSlots={false} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
