import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Check, Smartphone, X } from 'lucide-react'
import { RULES } from '../../data/mock'
import { useStore } from '../../store/AppStore'
import { tanggal, usia } from '../../utils/format'
import { Screen } from '../../components/Layout'
import { Avatar, Empty, Sheet, StatusBadge, TopBar } from '../../components/ui'

const REASONS = ['Usia di bawah 18 tahun', 'Liveness tidak lolos', 'Data KTP tidak sesuai', 'Dugaan akun ganda']

export default function KycDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const { state, dispatch, showToast } = useStore()
  const [sheet, setSheet] = useState(false)
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const p = state.players[id]

  if (!p)
    return (
      <Screen>
        <TopBar title="Detail KYC" backTo="/a/verifikasi" />
        <Empty emoji="🤔" title="Player tidak ditemukan" />
      </Screen>
    )

  const k = p.kyc || {}
  const age = k.dob ? usia(k.dob) : null
  const under = age !== null && age < RULES.minAge
  const liveOk = (k.liveness ?? 0) >= 80
  const pending = k.status === 'diproses'

  const decide = (approve) => {
    const text = approve ? note.trim() || 'Data identitas diverifikasi manual.' : [reason, note.trim()].filter(Boolean).join(' — ')
    dispatch({ type: 'KYC_DECISION', playerId: p.id, approve, note: text })
    showToast(approve ? `KYC ${p.name} disetujui` : `KYC ${p.name} ditolak`)
    nav('/a/verifikasi', { replace: true })
  }

  const Check3 = ({ ok, label, sub }) => (
    <div className="check-row">
      <span className={`check-dot ${ok ? 'ok' : 'fail'}`}>{ok ? <Check size={14} strokeWidth={3} /> : <X size={14} strokeWidth={3} />}</span>
      <span className="grow">
        {label}
        <span className="xs muted" style={{ display: 'block', fontWeight: 500 }}>{sub}</span>
      </span>
      <span className={`xs bold ${ok ? 'text-success' : 'text-danger'}`}>{ok ? 'Lolos' : 'Gagal'}</span>
    </div>
  )

  return (
    <Screen
      className={pending ? 'pb-cta' : 'pb-nav'}
      footer={
        pending && (
          <div className="cta-bar">
            <button className="btn btn-danger-soft" onClick={() => { setReason(under ? REASONS[0] : ''); setSheet(true) }}>Tolak</button>
            <button className="btn btn-success grow" disabled={under} onClick={() => decide(true)}>
              <Check size={18} strokeWidth={3} /> Setujui
            </button>
          </div>
        )
      }
    >
      <TopBar title="Detail KYC" backTo="/a/verifikasi" />
      <div className="pad">
        <div className="card row">
          <Avatar name={p.name} color={p.color} size={54} />
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="h3">{p.name}</div>
            <div className="xs muted">{p.city || '-'}</div>
          </div>
          <StatusBadge status={k.status} />
        </div>

        {under && (
          <div className="banner danger mt12">
            <span>⛔</span>
            <div><b>Usia di bawah {RULES.minAge} tahun.</b> Rekomendasi: tolak. Tombol setujui dinonaktifkan.</div>
          </div>
        )}
        {k.note && !under && <div className="banner warning mt12"><span>⚠️</span><div>{k.note}</div></div>}

        <div className="section-head"><h2>Data identitas</h2></div>
        <div className="card">
          <div className="kv"><span>NIK</span><span className="bold">{k.nik || '-'}</span></div>
          <div className="kv"><span>Tanggal lahir</span><span className="bold">{k.dob ? `${tanggal(k.dob)} (${age} th)` : '-'}</span></div>
          <div className="kv"><span>Skor liveness</span><span className={`bold ${liveOk ? 'text-success' : 'text-danger'}`}>{k.liveness ?? '-'}%</span></div>
          <div className="kv"><span className="row gap4"><Smartphone size={14} /> Perangkat</span><span className="bold">{p.device || '-'}</span></div>
        </div>

        <div className="section-head"><h2>Hasil cek mitra verifikasi</h2></div>
        <div className="card">
          <Check3 ok={!under} label={`Usia minimal ${RULES.minAge} tahun`} sub={age !== null ? `Berdasarkan NIK: ${age} tahun` : 'Tanggal lahir tidak tersedia'} />
          <Check3 ok={liveOk} label="Liveness (deteksi wajah hidup)" sub={`Skor ${k.liveness ?? '-'}% · ambang 80%`} />
          <Check3 ok={!!k.nik} label="Format NIK valid" sub="NIK terbaca dan sesuai pola Dukcapil" />
        </div>

        {!pending && (
          <div className={`banner ${k.status === 'lolos' ? 'success' : 'danger'} mt16`}>
            <span>{k.status === 'lolos' ? '✅' : '⛔'}</span>
            <div>{k.status === 'lolos' ? 'KYC sudah disetujui.' : 'KYC ditolak.'} {k.status !== 'lolos' && k.note}</div>
          </div>
        )}
      </div>

      <Sheet open={sheet} onClose={() => setSheet(false)} title="Tolak verifikasi KYC" subtitle="Alasan dikirim ke player dan dicatat di audit log.">
        <div className="chips mb12" style={{ flexWrap: 'wrap', overflow: 'visible', margin: 0, padding: 0 }}>
          {REASONS.map((r) => (
            <button key={r} className={`chip ${reason === r ? 'active' : ''}`} onClick={() => setReason(r)}>{r}</button>
          ))}
        </div>
        <label className="field">
          <span>Catatan</span>
          <textarea className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Catatan untuk player…" />
        </label>
        <button className="btn btn-danger block" disabled={!reason && !note.trim()} onClick={() => decide(false)}>Tolak verifikasi</button>
      </Sheet>
    </Screen>
  )
}
