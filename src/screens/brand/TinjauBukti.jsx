import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Check, ChevronRight, Link2, MapPin, MessageCircle, RotateCcw, ShieldCheck, Star } from 'lucide-react'
import { REJECT_REASONS, badgeById } from '../../data/mock'
import { useMe, useQuestHelpers, useStore } from '../../store/AppStore'
import { labelSisaJam, rupiah, tanggal, tanggalJam } from '../../utils/format'
import { Screen } from '../../components/Layout'
import { AutoChecks, Avatar, Empty, MapView, ProgressBar, ProofThumbs, Sheet, Stars, StatusBadge, Tier, TopBar } from '../../components/ui'

const QUICK_TAGS = ['Tepat waktu', 'Kualitas bagus', 'Sesuai brief', 'Kreatif', 'Profesional']
const RATING_LABEL = ['', 'Buruk', 'Kurang', 'Cukup', 'Bagus', 'Sempurna!']

export default function TinjauBukti() {
  const { pid } = useParams()
  const nav = useNavigate()
  const { state, dispatch, showToast } = useStore()
  const { brandId } = useMe()
  const { participation, quest: getQuest, playerOf } = useQuestHelpers()
  const [approve, setApprove] = useState(false)
  const [reject, setReject] = useState(false)
  const [rating, setRating] = useState(5)
  const [tags, setTags] = useState(['Kualitas bagus'])
  const [comment, setComment] = useState('')
  const [reason, setReason] = useState('')
  const [rejNote, setRejNote] = useState('')
  const p = participation(pid)
  const q = p ? getQuest(p.questId) : null

  if (!p || q.brandId !== brandId)
    return (
      <Screen>
        <TopBar title="Review Bukti" />
        <Empty emoji="🤔" title="Data tidak ditemukan" />
      </Screen>
    )

  const w = playerOf(p.playerId)
  const done = p.progress.filter(Boolean).length
  const completed = state.participations.filter((x) => x.playerId === w.id && x.status === 'selesai').length
  const flagged = p.checks && Object.values(p.checks).includes('gagal')
  const dispute = p.disputeId ? state.disputes.find((d) => d.id === p.disputeId) : null
  const title = badgeById(w.titleBadge)
  // Posisi GPS player relatif terhadap radius (simulasi)
  const dist = p.proof?.gps?.distM ?? 0
  const offset = Math.min(30, (dist / Math.max(q.radius, 1)) * 12)

  const pay = () => {
    const finalComment = [comment.trim(), tags.join(' · ')].filter(Boolean).join('\n')
    dispatch({ type: 'APPROVE_WORK', pid: p.id, rating, comment: finalComment })
    setApprove(false)
    const next = state.participations.find((x) => x.id !== p.id && x.questId === q.id && x.status === 'ditinjau')
    nav('/sukses', {
      replace: true,
      state: {
        emoji: '💸',
        title: 'Disetujui & dibayar!',
        text: `${rupiah(q.reward)} dari escrow otomatis dibayarkan ke ${w.name}, beserta rating ${rating} bintang darimu.`,
        primary: next ? { label: 'Review Bukti Berikutnya', to: `/b/tinjau/${next.id}` } : { label: 'Kembali ke Quest', to: `/b/quest/${q.id}` },
        secondary: { label: 'Ke Beranda', to: '/b/beranda' },
        confetti: true,
      },
    })
  }

  const doReject = () => {
    const full = [reason, rejNote.trim()].filter(Boolean).join(' — ')
    dispatch({ type: 'REJECT_WORK', pid: p.id, reason: full })
    setReject(false)
    showToast('Bukti ditolak. Player bisa kirim ulang atau ajukan sengketa.', 'info')
  }

  return (
    <Screen
      className={p.status === 'ditinjau' ? 'pb-cta' : 'pb-nav'}
      footer={
        p.status === 'ditinjau' && (
          <div className="cta-bar">
            <button className="btn btn-ghost" onClick={() => setReject(true)}>
              <RotateCcw size={16} /> Tolak
            </button>
            <button className="btn btn-success grow" onClick={() => setApprove(true)}>
              <Check size={18} strokeWidth={3} /> Setujui & Bayar
            </button>
          </div>
        )
      }
    >
      <TopBar title="Review Bukti" backTo={`/b/quest/${q.id}`} />
      <div className="pad">
        {/* Player */}
        <div className="card">
          <div className="row">
            <Avatar name={w.name} color={w.color} size={52} />
            <div className="grow">
              <div className="h3 row gap6">
                {w.name} {title && <span title={title.name}>{title.emoji}</span>}
              </div>
              <div className="row wrap mt4" style={{ gap: 6 }}>
                <Tier xp={w.xp} />
                <span className="badge primary">
                  <Star size={11} fill="currentColor" /> {w.rating || '–'}
                </span>
                <span className="badge neutral">Reputasi {w.reputation}</span>
                {w.kyc?.status === 'lolos' && (
                  <span className="badge teal">
                    <ShieldCheck size={11} /> KYC
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="row between xs bold mt12 muted">
            <span>
              <MapPin size={11} /> {w.city}
            </span>
            <span>{completed} quest lolos</span>
          </div>
          <button className="btn btn-soft block sm mt12" onClick={() => showToast('Fitur chat segera hadir', 'info')}>
            <MessageCircle size={16} /> Kirim Pesan
          </button>
        </div>

        <button className="card tap mt12 row" onClick={() => nav(`/b/quest/${q.id}`)}>
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="xs muted bold">Quest · {rupiah(q.reward)}</div>
            <div className="bold small ellipsis">{q.title}</div>
          </div>
          <StatusBadge status={p.status} />
          <ChevronRight size={18} color="var(--muted)" />
        </button>

        {p.status === 'ditinjau' && (
          <div className={`banner ${flagged ? 'danger' : 'info'} mt12`}>
            <span>{flagged ? '⚠️' : '⏱️'}</span>
            <div>
              {flagged ? (
                <>
                  <b>Cek otomatis menemukan masalah.</b> Bukti ini tidak akan lolos otomatis — mohon review manual.
                </>
              ) : (
                <>
                  Cek otomatis bersih. Jika tidak direview, bukti <b>otomatis lolos {labelSisaJam(p.autoApproveAt)}</b>.
                </>
              )}
            </div>
          </div>
        )}
        {p.status === 'berjalan' && (
          <div className="banner info mt12">
            <span>🛠️</span>
            <div>Player masih mengerjakan quest. Slot terkunci sampai {tanggal(q.endDate)}.</div>
          </div>
        )}
        {p.status === 'ditolak' && (
          <div className="banner warning mt12">
            <span>↩️</span>
            <div>
              <b>{p.final ? 'Ditolak final (keputusan admin)' : 'Ditolak — menunggu kirim ulang'}</b>
              <div className="mt4">Alasan: "{p.rejectReason}"</div>
            </div>
          </div>
        )}
        {dispute && (
          <div className="card mt12 outline-danger">
            <div className="row between">
              <span className="bold small">⚖️ Sengketa</span>
              <StatusBadge status={dispute.status} label={dispute.status === 'terbuka' ? `SLA ${labelSisaJam(dispute.slaDue)}` : dispute.winner === 'player' ? 'Player menang' : 'Brand menang'} />
            </div>
            <p className="small ink2 mt8" style={{ lineHeight: 1.5 }}>
              Alasan player: "{dispute.reason}"
            </p>
            {dispute.note && <p className="small mt8">Keputusan admin: {dispute.note}</p>}
          </div>
        )}

        {/* Bukti */}
        {p.proof && (
          <>
            <div className="section-head">
              <h2>Bukti</h2>
              <span className="xs muted bold">{p.submittedAt && tanggalJam(p.submittedAt)}</span>
            </div>
            <div className="card">
              <ProofThumbs photos={p.proof.photos} video={p.proof.video} />
              {p.proof.text && (
                <div className="mt12" style={{ background: 'var(--surface-2)', borderRadius: 10, padding: '10px 12px' }}>
                  <div className="xs muted bold">Keterangan</div>
                  <p className="small mt4" style={{ lineHeight: 1.5 }}>
                    {p.proof.text}
                  </p>
                </div>
              )}
              {p.proof.link && (
                <p className="small text-teal mt12 row gap4">
                  <Link2 size={14} /> {p.proof.link}
                </p>
              )}
            </div>
          </>
        )}

        {/* Peta */}
        {p.proof?.gps && q.mapPos && (
          <>
            <div className="section-head">
              <h2>Peta Lokasi</h2>
              <span className={`xs bold ${p.proof.gps.ok ? 'text-success' : 'text-danger'}`}>{dist >= 1000 ? `${String((dist / 1000).toFixed(1)).replace('.', ',')} km` : `${dist} m`} dari titik</span>
            </div>
            <div className="card" style={{ padding: 10 }}>
              <MapView height={160} pins={[{ id: 'q', x: q.mapPos.x, y: q.mapPos.y, label: '📍' }]} radius={{ x: q.mapPos.x, y: q.mapPos.y + 2, size: 70 }} me={{ x: Math.min(95, q.mapPos.x + offset), y: Math.min(92, q.mapPos.y + 2 + offset / 2) }} legend={`● player · radius ${q.radius} m`} />
            </div>
          </>
        )}

        {/* Cek otomatis */}
        {p.checks && (
          <>
            <div className="section-head">
              <h2>Verifikasi Otomatis</h2>
            </div>
            <div className="card">
              <AutoChecks checks={p.checks} ai={p.ai} />
            </div>
          </>
        )}

        <div className="section-head">
          <h2>Progres Tugas</h2>
          <span className="small bold text-success">
            {done}/{p.progress.length}
          </span>
        </div>
        <div className="card" style={{ paddingTop: 6, paddingBottom: 6 }}>
          <div style={{ padding: '6px 0 4px' }}>
            <ProgressBar value={done} max={p.progress.length} variant="success" thin />
          </div>
          {q.objectives.map((o, i) => (
            <div key={i} className="check-item">
              <span className={`checkbox ${p.progress[i] ? 'on' : ''}`}>{p.progress[i] && <Check size={15} strokeWidth={3} />}</span>
              <span className={`txt ${p.progress[i] ? '' : 'muted'}`}>{o}</span>
            </div>
          ))}
        </div>

        {p.status === 'selesai' && (
          <>
            <div className="section-head">
              <h2>Pembayaran & Rating</h2>
            </div>
            <div className="card">
              <div className="kv">
                <span>{p.autoApproved ? 'Lolos otomatis' : p.adminApproved ? 'Disetujui admin' : 'Dibayar'}</span>
                <span className="text-success">
                  {rupiah(q.reward)} · {tanggal(p.paidAt)}
                </span>
              </div>
              {p.review ? (
                <>
                  <div className="divider" />
                  <div className="xs muted bold">Rating kamu untuk player</div>
                  <Stars value={p.review.rating} size={16} />
                  <p className="small ink2 mt8" style={{ whiteSpace: 'pre-line' }}>
                    {p.review.comment}
                  </p>
                </>
              ) : (
                <p className="xs muted mt8">Tidak ada rating (lolos otomatis / keputusan admin).</p>
              )}
              {p.brandRating && (
                <>
                  <div className="divider" />
                  <div className="xs muted bold">Rating player untuk brand kamu</div>
                  <Stars value={p.brandRating.rating} size={16} />
                  {p.brandRating.comment && <p className="small ink2 mt8">{p.brandRating.comment}</p>}
                </>
              )}
            </div>
          </>
        )}
      </div>

      <Sheet open={approve} onClose={() => setApprove(false)} title="Setujui & beri rating" subtitle={`Rating 1–5 untuk ${w.name.split(' ')[0]}. Rating sempurna menjaga streak bonus XP player.`}>
        <div className="center mt8">
          <Stars value={rating} size={36} onChange={setRating} large />
          <div className="bold mt8 px" style={{ color: 'var(--primary)' }}>
            {RATING_LABEL[rating]}
          </div>
        </div>
        <div className="row wrap mt16" style={{ gap: 6, justifyContent: 'center' }}>
          {QUICK_TAGS.map((t) => (
            <button key={t} className={`chip ${tags.includes(t) ? 'active' : ''}`} style={{ height: 32 }} onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])}>
              {t}
            </button>
          ))}
        </div>
        <label className="field mt16">
          <span>Komentar (opsional)</span>
          <textarea className="input" style={{ minHeight: 70 }} placeholder="Ceritakan kualitas hasil kerjanya…" value={comment} onChange={(e) => setComment(e.target.value)} />
        </label>
        <div className="card flat row between">
          <span className="small bold" style={{ color: '#94f0c5' }}>
            Dibayar dari escrow ke {w.name.split(' ')[0]}
          </span>
          <span className="h3 text-success">{rupiah(q.reward)}</span>
        </div>
        <button className="btn btn-success block mt16" onClick={pay}>
          Setujui, Bayar & Kirim Rating
        </button>
      </Sheet>

      <Sheet open={reject} onClose={() => setReject(false)} title="Tolak bukti" subtitle="Wajib sertakan alasan. Player bisa kirim ulang atau mengajukan sengketa ke Admin XON.">
        <div className="row wrap mb12" style={{ gap: 6 }}>
          {REJECT_REASONS.map((t) => (
            <button key={t} className={`chip ${reason === t ? 'active' : ''}`} style={{ height: 32 }} onClick={() => setReason(t)}>
              {t}
            </button>
          ))}
        </div>
        <textarea className="input" placeholder="Detail tambahan agar player bisa memperbaiki…" value={rejNote} onChange={(e) => setRejNote(e.target.value)} />
        <button className="btn btn-danger block mt16" disabled={!reason} onClick={doReject}>
          Tolak dengan Alasan
        </button>
      </Sheet>
    </Screen>
  )
}
