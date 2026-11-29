import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, Check, ShieldCheck } from 'lucide-react'
import { moderate } from '../../data/mock'
import { useStore } from '../../store/AppStore'
import { rupiah, tanggal, waktuLalu } from '../../utils/format'
import { Screen } from '../../components/Layout'
import { QuestCover, LocationTag } from '../../components/QuestCard'
import { BrandName, Empty, ProgressBar, Sheet, StatusBadge, TopBar } from '../../components/ui'

const PROOF_LABEL = { photo: 'Foto', video: 'Video', gps: 'GPS', text: 'Teks', link: 'Tautan' }

export default function QuestReview() {
  const { id } = useParams()
  const nav = useNavigate()
  const { state, dispatch, showToast } = useStore()
  const [sheet, setSheet] = useState(null) // 'tolak' | 'takedown'
  const [note, setNote] = useState('')
  const q = state.quests.find((x) => x.id === id)

  if (!q)
    return (
      <Screen>
        <TopBar title="Tinjau Quest" backTo="/a/verifikasi" />
        <Empty emoji="🤔" title="Quest tidak ditemukan" />
      </Screen>
    )

  const brand = state.brands[q.brandId]
  const reports = state.reports.filter((r) => r.questId === q.id)
  const openReports = reports.filter((r) => r.status === 'terbuka')
  const flagged = moderate([q.title, q.description, ...(q.objectives || [])].join(' '))
  const review = q.status === 'ditinjau_admin'
  const takedownable = q.status === 'aktif' && openReports.length > 0
  const backTo = review ? '/a/verifikasi' : '/a/moderasi'
  const filled = (q.baseFilled || 0) + state.participations.filter((p) => p.questId === q.id).length
  const proofs = Object.keys(PROOF_LABEL).filter((k) => q.proof?.[k]).map((k) => PROOF_LABEL[k])

  const close = () => {
    setSheet(null)
    setNote('')
  }
  const finish = (msg) => {
    showToast(msg)
    close()
    nav(backTo, { replace: true })
  }

  const approve = () => {
    dispatch({ type: 'QUEST_DECISION', questId: q.id, approve: true, note: 'Quest memenuhi pedoman XON.' })
    finish('Quest disetujui & tayang')
  }
  const reject = () => {
    dispatch({ type: 'QUEST_DECISION', questId: q.id, approve: false, note: note.trim() })
    finish('Quest ditolak, escrow dikembalikan ke brand')
  }
  const takedown = () => {
    dispatch({ type: 'TAKEDOWN_QUEST', questId: q.id, note: note.trim() })
    finish('Quest diturunkan')
  }
  const dismiss = () => {
    dispatch({ type: 'DISMISS_REPORTS', questId: q.id, note: 'Laporan tidak terbukti melanggar pedoman.' })
    finish('Laporan diabaikan')
  }

  const footer = review ? (
    <div className="cta-bar">
      <button className="btn btn-danger-soft" onClick={() => setSheet('tolak')}>Tolak</button>
      <button className="btn btn-success grow" onClick={approve}>
        <Check size={18} strokeWidth={3} /> Setujui & Tayangkan
      </button>
    </div>
  ) : takedownable ? (
    <div className="cta-bar">
      <button className="btn btn-ghost" onClick={dismiss}>Abaikan laporan</button>
      <button className="btn btn-danger grow" onClick={() => setSheet('takedown')}>Takedown</button>
    </div>
  ) : null

  return (
    <Screen className={footer ? 'pb-cta' : 'pb-nav'} footer={footer}>
      <TopBar title={review ? 'Tinjau Quest Pertama' : 'Tinjau Laporan Quest'} backTo={backTo} />
      <div className="pad">
        <div className="card">
          <div className="row top">
            <QuestCover quest={q} />
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="row between gap6">
                <BrandName brand={brand} size="xs" />
                <StatusBadge status={q.status} />
              </div>
              <div className="h3 mt4">{q.title}</div>
            </div>
          </div>
          <div className="info-grid mt12" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div className="info-tile"><div className="k">Reward</div><div className="v">{rupiah(q.reward)}</div></div>
            <div className="info-tile"><div className="k">Slot</div><div className="v">{Math.min(filled, q.slots)}/{q.slots}</div></div>
          </div>
          <div className="mt8"><LocationTag quest={q} /></div>
          <div className="xs muted mt8">Periode {tanggal(q.startDate)} – {tanggal(q.endDate)}</div>
          <div className="mt8"><ProgressBar value={Math.min(filled, q.slots)} max={q.slots} thin /></div>
        </div>

        <div className="section-head"><h2>Moderasi otomatis</h2></div>
        {flagged.length ? (
          <div className="banner danger" style={{ flexDirection: 'column' }}>
            <span className="bold row gap6"><AlertTriangle size={16} /> Kata terlarang terdeteksi</span>
            <div className="row wrap" style={{ gap: 6 }}>
              {flagged.map((f) => <span key={f} className="badge solid-danger">{f}</span>)}
            </div>
          </div>
        ) : (
          <div className="banner success">
            <ShieldCheck size={18} />
            <div>Tidak ada kata terlarang (judi, pinjol ilegal, MLM, konten dewasa, bayar di muka).</div>
          </div>
        )}
        {q.id === 'q16' && !flagged.length && (
          <div className="banner warning mt8"><span>⚠️</span><div>Deskripsi mengarahkan player ke WhatsApp admin dan tidak merinci tugas. Pola umum penipuan.</div></div>
        )}

        <div className="section-head"><h2>Reputasi brand</h2></div>
        <div className="card">
          <div className="row between"><BrandName brand={brand} /><span className="small muted">{brand.totalQuests || 0} quest</span></div>
          <div className="kv"><span>Reputasi</span><span className={`bold ${brand.reputation < 40 ? 'text-danger' : ''}`}>{brand.reputation ?? '-'}/100</span></div>
          <div className="kv"><span>Rating player</span><span className="bold">{brand.rating ? brand.rating.toFixed(1) : '-'}</span></div>
          <div className="kv"><span>KYB</span><StatusBadge status={brand.kyb?.status} /></div>
          {brand.badBrand && <div className="banner danger mt8"><span>🚩</span><div>Brand berstatus BAD BRAND (reputasi 0). Reward minimal dinaikkan dan quest ditandai bagi player.</div></div>}
        </div>

        <div className="section-head"><h2>Detail quest</h2></div>
        <div className="card stack">
          <div><div className="xs muted bold">Deskripsi</div><p className="small mt4" style={{ lineHeight: 1.5 }}>{q.description}</p></div>
          <div>
            <div className="xs muted bold">Langkah / objektif</div>
            <ol className="small mt4" style={{ paddingLeft: 18, lineHeight: 1.6 }}>{(q.objectives || []).map((o, i) => <li key={i}>{o}</li>)}</ol>
          </div>
          <div>
            <div className="xs muted bold">Persyaratan</div>
            <ul className="small mt4" style={{ paddingLeft: 18, lineHeight: 1.6 }}>{(q.requirements || []).map((o, i) => <li key={i}>{o}</li>)}</ul>
          </div>
          <div>
            <div className="xs muted bold">Kriteria bukti</div>
            <div className="row wrap mt4" style={{ gap: 6 }}>{proofs.map((p) => <span key={p} className="badge neutral">{p}</span>)}</div>
            {q.proofExample && <p className="small muted mt8">{q.proofExample}</p>}
          </div>
        </div>

        <div className="section-head">
          <h2>Laporan player</h2>
          <span className="badge neutral">{reports.length}</span>
        </div>
        {reports.length === 0 ? (
          <div className="card flat small muted">Belum ada laporan untuk quest ini.</div>
        ) : (
          <div className="stack-sm">
            {reports.map((r) => (
              <div key={r.id} className="card">
                <div className="row between">
                  <span className="bold small">{r.reason}</span>
                  <StatusBadge status={r.status} label={r.status === 'ditindak' ? 'Ditindak' : r.status === 'ditolak' ? 'Diabaikan' : undefined} />
                </div>
                <p className="small mt4" style={{ lineHeight: 1.5 }}>{r.note || <span className="muted">Tanpa catatan.</span>}</p>
                <div className="xs muted mt4">{state.players[r.by]?.name || 'Player'} · {waktuLalu(r.date)}</div>
              </div>
            ))}
          </div>
        )}

        {!footer && (
          <div className="banner info mt16">
            <span>ℹ️</span>
            <div>Status akhir quest: <b>{q.status === 'takedown' ? 'Diturunkan' : q.status === 'ditolak' ? 'Ditolak admin' : q.status}</b>. {q.adminNote && `Catatan: ${q.adminNote}`}</div>
          </div>
        )}
      </div>

      <Sheet
        open={!!sheet}
        onClose={close}
        title={sheet === 'takedown' ? 'Takedown quest' : 'Tolak quest'}
        subtitle={sheet === 'takedown' ? 'Quest diturunkan, sisa escrow dikembalikan ke brand, dan pelapor mendapat pemberitahuan.' : 'Alasan dikirim ke brand. Dana escrow dikembalikan.'}
      >
        <label className="field">
          <span>Alasan (wajib)</span>
          <textarea className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Contoh: meminta bayar di muka, melanggar pedoman…" />
        </label>
        <button className="btn btn-danger block" disabled={!note.trim()} onClick={sheet === 'takedown' ? takedown : reject}>
          {sheet === 'takedown' ? 'Turunkan quest' : 'Tolak quest'}
        </button>
      </Sheet>
    </Screen>
  )
}
