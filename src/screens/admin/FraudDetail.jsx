import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Smartphone } from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { waktuLalu } from '../../utils/format'
import { Screen } from '../../components/Layout'
import { AutoChecks, Avatar, Empty, ProofThumbs, Sheet, Stars, StatusBadge, Tier, TopBar } from '../../components/ui'

const SEV = { tinggi: 'danger', sedang: 'warning', rendah: 'neutral' }

function PlayerCard({ p, title }) {
  if (!p) return null
  return (
    <div className="card">
      {title && <div className="xs muted bold mb8">{title}</div>}
      <div className="row">
        <Avatar name={p.name} color={p.color} size={46} />
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="bold">{p.name}</div>
          <div className="xs muted">{p.city || '-'}</div>
          <div className="row mt4" style={{ gap: 6 }}>
            <Tier xp={p.xp} />
            {p.blocked && <span className="badge danger">Diblokir</span>}
          </div>
        </div>
      </div>
      <div className="divider" />
      <div className="kv"><span>Rating</span><span className="row gap4 bold"><Stars value={p.rating} size={12} /> {p.rating || '-'}</span></div>
      <div className="kv"><span>Reputasi</span><span className={`bold ${p.reputation < 60 ? 'text-danger' : ''}`}>{p.reputation}/100</span></div>
      <div className="kv"><span className="row gap4"><Smartphone size={14} /> Perangkat</span><span className="bold">{p.device || '-'}</span></div>
    </div>
  )
}

export default function FraudDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const { state, dispatch, showToast } = useStore()
  const [sheet, setSheet] = useState(null) // 'aman' | 'blokir' | 'tolak' | 'terima'
  const [note, setNote] = useState('')
  const f = state.fraudFlags.find((x) => x.id === id)

  if (!f)
    return (
      <Screen>
        <TopBar title="Detail Flag" backTo="/a/moderasi" />
        <Empty emoji="🤔" title="Flag tidak ditemukan" />
      </Screen>
    )

  const pl = state.players[f.playerId]
  const related = f.relatedId ? state.players[f.relatedId] : null
  const part = f.pid ? state.participations.find((p) => p.id === f.pid) : null
  const quest = part ? state.quests.find((q) => q.id === part.questId) : null
  const open = f.status === 'terbuka'
  const appealing = f.appeal?.status === 'menunggu'

  const close = () => {
    setSheet(null)
    setNote('')
  }
  const submit = () => {
    const n = note.trim()
    if (sheet === 'aman' || sheet === 'blokir') {
      dispatch({ type: 'FRAUD_ACTION', flagId: f.id, action: sheet, note: n })
      showToast(sheet === 'blokir' ? `${pl.name} diblokir` : 'Flag ditandai aman')
    } else {
      dispatch({ type: 'APPEAL_DECISION', flagId: f.id, accept: sheet === 'terima', note: n })
      showToast(sheet === 'terima' ? 'Banding diterima, blokir dicabut' : 'Banding ditolak')
    }
    close()
    nav('/a/moderasi', { replace: true })
  }

  const footer = appealing ? (
    <div className="cta-bar">
      <button className="btn btn-danger-soft" onClick={() => setSheet('tolak')}>Tolak banding</button>
      <button className="btn btn-success grow" onClick={() => setSheet('terima')}>Terima & cabut blokir</button>
    </div>
  ) : open ? (
    <div className="cta-bar">
      <button className="btn btn-ghost" onClick={() => setSheet('aman')}>Tandai aman</button>
      <button className="btn btn-danger grow" onClick={() => setSheet('blokir')}>Blokir akun</button>
    </div>
  ) : null

  const sheetTitle = { aman: 'Tandai aman', blokir: 'Blokir akun', tolak: 'Tolak banding', terima: 'Terima banding' }[sheet]
  const dangerous = sheet === 'blokir' || sheet === 'tolak'

  return (
    <Screen className={footer ? 'pb-cta' : 'pb-nav'} footer={footer}>
      <TopBar title="Detail Anti-fraud" backTo="/a/moderasi" />
      <div className="pad">
        <div className="card">
          <div className="row between">
            <span className="h3">{f.type}</span>
            <span className={`badge ${SEV[f.severity]}`}>Risiko {f.severity}</span>
          </div>
          <p className="small mt8" style={{ lineHeight: 1.5 }}>{f.detail}</p>
          <div className="row between mt8">
            <span className="xs muted">Terdeteksi {waktuLalu(f.date)}</span>
            <StatusBadge status={f.status} />
          </div>
        </div>

        {f.appeal && (
          <div className={`banner ${appealing ? 'info' : 'warning'} mt12`} style={{ flexDirection: 'column' }}>
            <span className="bold">⚖️ Banding dari player · {f.appeal.status === 'menunggu' ? 'menunggu keputusan' : f.appeal.status}</span>
            <span>"{f.appeal.text}"</span>
            <span className="xs">Diajukan {waktuLalu(f.appeal.date)}</span>
          </div>
        )}

        <div className="section-head"><h2>Akun terkait</h2></div>
        <div className="stack-sm">
          <PlayerCard p={pl} title={related ? 'Akun yang ditandai' : undefined} />
          {related && <PlayerCard p={related} title="Akun lain di perangkat yang sama" />}
        </div>

        {part && (
          <>
            <div className="section-head"><h2>Submission terkait</h2></div>
            <div className="card">
              <div className="small bold">{quest?.title}</div>
              <div className="xs muted mb12">{state.players[part.playerId]?.name} · {waktuLalu(part.submittedAt || part.takenAt)}</div>
              {part.proof && <ProofThumbs photos={part.proof.photos} video={part.proof.video} />}
              <div className="mt12"><AutoChecks checks={part.checks} ai={part.ai} /></div>
            </div>
          </>
        )}
      </div>

      <Sheet open={!!sheet} onClose={close} title={sheetTitle} subtitle="Catatan wajib diisi dan akan tercatat di audit log.">
        <label className="field">
          <span>Catatan</span>
          <textarea className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Dasar keputusan…" />
        </label>
        <button className={`btn block ${dangerous ? 'btn-danger' : 'btn-success'}`} disabled={!note.trim()} onClick={submit}>
          Konfirmasi
        </button>
      </Sheet>
    </Screen>
  )
}
