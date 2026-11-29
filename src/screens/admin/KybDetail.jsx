import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, Check, X } from 'lucide-react'
import { KYB_TIERS, kybScore, packageById } from '../../data/mock'
import { useStore } from '../../store/AppStore'
import { waktuLalu } from '../../utils/format'
import { Screen } from '../../components/Layout'
import { Avatar, Empty, Sheet, StatusBadge, Toggle, TopBar } from '../../components/ui'

const REASONS = ['Dokumen tidak lengkap', 'Dokumen tidak terbaca', 'Kepemilikan merek tidak terbukti', 'Surat kuasa tidak ada', 'Dicurigai akun tiruan']

function Row({ ok, label, sub }) {
  return (
    <div className="check-row">
      <span className={`check-dot ${ok ? 'ok' : 'fail'}`}>{ok ? <Check size={14} strokeWidth={3} /> : <X size={14} strokeWidth={3} />}</span>
      <span className="grow">
        {label}
        {sub && <span className="xs muted" style={{ display: 'block', fontWeight: 500 }}>{sub}</span>}
      </span>
      <span className={`xs bold ${ok ? 'text-success' : 'text-danger'}`}>{ok ? 'Ada' : 'Belum'}</span>
    </div>
  )
}

export default function KybDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const { state, dispatch, showToast } = useStore()
  const [sheet, setSheet] = useState(false)
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [block, setBlock] = useState(false)
  const b = state.brands[id]

  if (!b)
    return (
      <Screen>
        <TopBar title="Detail KYB" backTo="/a/verifikasi" />
        <Empty emoji="🤔" title="Brand tidak ditemukan" />
      </Screen>
    )

  const k = b.kyb || {}
  const score = kybScore(b)
  const tier = [...KYB_TIERS].reverse().find((t) => score >= t.min)
  const limit = Math.min(packageById(b.package).activeQuota, tier ? tier.limit : 0)
  const orig = b.similarTo ? state.brands[b.similarTo] : null
  const pending = k.status === 'diproses'

  const decide = (approve) => {
    const text = approve ? 'Dokumen lengkap & valid.' : [reason, note.trim()].filter(Boolean).join(' — ')
    dispatch({ type: 'KYB_DECISION', brandId: b.id, approve, note: text, block: !approve && block })
    showToast(approve ? `${b.name} kini Brand Terverifikasi` : block ? `${b.name} ditolak & diblokir` : `Pengajuan ${b.name} ditolak`)
    nav('/a/verifikasi', { replace: true })
  }

  return (
    <Screen
      className={pending ? 'pb-cta' : 'pb-nav'}
      footer={
        pending && (
          <div className="cta-bar">
            <button className="btn btn-danger-soft" onClick={() => { setBlock(!!orig); setSheet(true) }}>Tolak</button>
            <button className="btn btn-success grow" onClick={() => decide(true)}>
              <Check size={18} strokeWidth={3} /> Setujui
            </button>
          </div>
        )
      }
    >
      <TopBar title="Detail KYB" backTo="/a/verifikasi" />
      <div className="pad">
        <div className="card row">
          <Avatar name={b.name} color={b.color} size={54} square />
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="h3">{b.name}</div>
            <div className="xs muted">{b.industry} · {b.city}</div>
            <div className="xs muted">{b.email || 'Belum ada email'}</div>
          </div>
          <StatusBadge status={k.status} />
        </div>

        {orig && (
          <div className="banner danger mt12" style={{ flexDirection: 'column' }}>
            <span className="bold row gap6"><AlertTriangle size={16} /> Nama mirip merek terlindungi</span>
            <span>
              "{b.name}" mirip dengan <b>{orig.name}</b> yang sudah terverifikasi. Email {b.email || '-'} bukan domain resmi ({orig.email || '-'}), dokumen belum lengkap, dan akun mengaku sebagai agensi tanpa surat kuasa.
            </span>
            <span className="bold">Rekomendasi: tolak dan blokir sebagai akun tiruan.</span>
            <div className="card flat row" style={{ width: '100%' }}>
              <Avatar name={orig.name} color={orig.color} size={34} square />
              <div className="grow xs"><b>{orig.name}</b><br />{orig.industry} · {orig.email}</div>
              <span className="badge success">Asli</span>
            </div>
          </div>
        )}

        <div className="section-head"><h2>Checklist dokumen</h2></div>
        <div className="card">
          <Row ok={!!b.email && !/@(gmail|yahoo|outlook|hotmail)\./.test(b.email)} label="Email resmi (domain usaha)" sub={b.email || 'Belum diisi'} />
          <Row ok={!!k.docs?.nib} label="NIB" />
          <Row ok={!!k.docs?.npwp} label="NPWP" />
          <Row ok={!!k.docs?.akta} label="Akta pendirian" />
          <Row ok={!!k.pic?.kyc} label="KYC penanggung jawab" sub={k.pic?.name} />
          {k.agency && <Row ok={!!k.letterOfAuthority} label="Surat kuasa (agensi)" sub="Wajib bila mengajukan atas nama merek lain" />}
          <Row ok={!!k.ownership?.verified} label="Kepemilikan merek" sub={k.ownership ? `${k.ownership.method === 'domain' ? 'Domain' : 'Instagram'}: ${k.ownership.value || '-'}${k.ownership.verified ? '' : ' (belum terverifikasi)'}` : undefined} />
        </div>

        <div className="section-head"><h2>Skor & kuota quest</h2></div>
        <div className="card">
          <div className="row between">
            <span className="bold">Skor kelengkapan</span>
            <span className="px h3">{score}/3</span>
          </div>
          <p className="small muted mt8">Dengan data saat ini brand mendapat tingkat "{tier ? tier.label : 'Belum ada'}": maks. {limit} quest aktif (paket {packageById(b.package).name}).</p>
          <div className="divider" />
          {KYB_TIERS.map((t) => (
            <div key={t.min} className="kv">
              <span style={{ color: score >= t.min ? 'var(--success)' : undefined }}>{score >= t.min ? '✓ ' : ''}{t.label}</span>
              <span className="bold">{t.limit === Infinity ? 'Sesuai paket' : `${t.limit} quest`}</span>
            </div>
          ))}
          {k.submittedAt && <div className="xs muted mt8">Diajukan {waktuLalu(k.submittedAt)}</div>}
        </div>

        {!pending && (
          <div className={`banner ${k.status === 'lolos' ? 'success' : 'danger'} mt16`}>
            <span>{k.status === 'lolos' ? '✅' : '⛔'}</span>
            <div>{k.status === 'lolos' ? 'Brand sudah terverifikasi.' : `Pengajuan ditolak${b.blocked ? ' dan akun diblokir' : ''}.`} {k.note}</div>
          </div>
        )}
      </div>

      <Sheet open={sheet} onClose={() => setSheet(false)} title="Tolak pengajuan KYB" subtitle="Alasan akan dikirim ke brand dan dicatat di audit log.">
        <div className="chips mb12" style={{ flexWrap: 'wrap', overflow: 'visible', margin: 0, padding: 0 }}>
          {REASONS.map((r) => (
            <button key={r} className={`chip ${reason === r ? 'active' : ''}`} onClick={() => setReason(r)}>{r}</button>
          ))}
        </div>
        <label className="field">
          <span>Catatan</span>
          <textarea className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Tambahkan catatan untuk brand…" />
        </label>
        <div className="row between mb16">
          <div>
            <div className="bold small">Blokir sebagai akun tiruan</div>
            <div className="xs muted">Akun tidak bisa dipakai lagi</div>
          </div>
          <Toggle on={block} onChange={() => setBlock(!block)} label="Blokir" />
        </div>
        <button className="btn btn-danger block" disabled={!reason && !note.trim()} onClick={() => decide(false)}>Tolak pengajuan</button>
      </Sheet>
    </Screen>
  )
}
