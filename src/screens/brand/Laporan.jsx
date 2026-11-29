import { useNavigate, useParams } from 'react-router-dom'
import { Download } from 'lucide-react'
import { RULES } from '../../data/mock'
import { useBrandFinance, useMe, useQuestHelpers, useStore } from '../../store/AppStore'
import { rupiah, tanggal } from '../../utils/format'
import { Screen } from '../../components/Layout'
import { QuestCover } from '../../components/QuestCard'
import { Avatar, Empty, ProgressBar, ProofThumbs, StatusBadge, Stars, TopBar } from '../../components/ui'

const LIVE = ['aktif', 'ditinjau_admin']

export default function Laporan() {
  const { id } = useParams()
  const nav = useNavigate()
  const { brandId } = useMe()
  const { state, showToast } = useStore()
  const fin = useBrandFinance()
  const { participantsOf, playerOf } = useQuestHelpers()

  const mine = state.quests.filter((q) => q.brandId === brandId)
  const done = (q) => participantsOf(q.id).filter((p) => p.status === 'selesai')
  const feeOf = (q) => (q.funded ? Math.round(q.slots * q.reward * RULES.feeRate) : 0)
  const refundOf = (q) => state.brandTx.filter((t) => t.brandId === brandId && t.type === 'refund' && t.label.endsWith(q.title)).reduce((s, t) => s + t.amount, 0)
  const exportPdf = () => showToast('Laporan PDF diunduh (simulasi)', 'info')
  const pdfBtn = <button className="btn sm btn-soft" onClick={exportPdf}><Download size={14} /> Ekspor PDF</button>

  /* ---------- Rincian per quest ---------- */
  if (id) {
    const q = mine.find((x) => x.id === id)
    if (!q) {
      return (
        <Screen>
          <TopBar title="Laporan Quest" />
          <Empty emoji="📄" title="Quest tidak ditemukan" text="Laporan hanya tersedia untuk quest milik brand kamu." action={<button className="btn btn-primary" onClick={() => nav('/b/laporan', { replace: true })}>Ke Laporan</button>} />
        </Screen>
      )
    }
    const parts = participantsOf(q.id)
    const ok = done(q)
    const rejected = parts.filter((p) => p.status === 'ditolak' || p.status === 'sengketa').length
    const decided = ok.length + rejected
    const approvalRate = decided ? Math.round((ok.length / decided) * 100) : null
    const rated = ok.filter((p) => p.review?.rating)
    const avg = rated.length ? rated.reduce((s, p) => s + p.review.rating, 0) / rated.length : 0
    const paid = ok.length * q.reward
    const fee = feeOf(q)
    const live = LIVE.includes(q.status)
    const remaining = live ? Math.max(0, q.slots - ok.length) * q.reward : 0
    const refund = refundOf(q)
    const withChecks = parts.filter((p) => p.checks)
    const clean = withChecks.filter((p) => !Object.values(p.checks).includes('gagal')).length
    const checkStat = (k) => {
      const rel = withChecks.filter((p) => p.checks[k] && p.checks[k] !== 'n/a')
      return { total: rel.length, pass: rel.filter((p) => p.checks[k] === 'lolos').length }
    }

    return (
      <Screen className="pb-cta" footer={<div className="cta-bar"><button className="btn btn-primary grow" onClick={exportPdf}><Download size={16} /> Ekspor PDF</button></div>}>
        <TopBar title="Laporan Quest" />
        <div className="pad" style={{ paddingTop: 8 }}>
          <div className="card">
            <div className="row">
              <QuestCover quest={q} />
              <div className="grow">
                <div className="bold" style={{ lineHeight: 1.3 }}>{q.title}</div>
                <div className="row mt4"><StatusBadge status={q.status} /><span className="xs muted">{tanggal(q.startDate)} – {tanggal(q.endDate)}</span></div>
              </div>
            </div>
            <div className="row between mt16 xs bold"><span>Selesai vs slot</span><span>{ok.length}/{q.slots}</span></div>
            <div className="mt8"><ProgressBar value={ok.length} max={q.slots} variant="teal" /></div>
          </div>

          <div className="stat-grid mt12">
            <div className="stat"><div className="px" style={{ color: 'var(--teal)' }}>{approvalRate === null ? '-' : approvalRate + '%'}</div><div className="xs muted">Approval rate</div></div>
            <div className="stat"><div className="px">{avg ? avg.toFixed(1).replace('.', ',') : '-'}</div><div className="xs muted">Rating diberi</div></div>
            <div className="stat"><div className="px">{parts.length}</div><div className="xs muted">Peserta</div></div>
          </div>

          <div className="section-head"><h2>Rincian Biaya</h2></div>
          <div className="card">
            <div className="kv"><span>Reward {rupiah(q.reward)} × {ok.length} selesai</span><span>{rupiah(paid)}</span></div>
            <div className="kv"><span>Biaya layanan {Math.round(RULES.feeRate * 100)}%</span><span>{rupiah(fee)}</span></div>
            <div className="kv"><span>{live ? 'Escrow masih ditahan' : 'Refund sisa escrow'}</span><span className={live ? '' : 'text-success'}>{rupiah(live ? remaining : refund)}</span></div>
            <div className="divider" />
            <div className="kv"><span className="bold" style={{ color: 'var(--ink)' }}>Total biaya</span><span>{rupiah(paid + fee)}</span></div>
          </div>

          <div className="section-head"><h2>Cek Otomatis</h2></div>
          <div className="card">
            {withChecks.length === 0 ? (
              <p className="small muted">Belum ada bukti yang dicek.</p>
            ) : (
              <>
                <div className="kv"><span>Bukti bersih (semua cek lolos)</span><span>{clean}/{withChecks.length}</span></div>
                {[['gps', 'Radius GPS'], ['waktu', 'Waktu'], ['duplikat', 'Foto duplikat']].map(([k, l]) => {
                  const s = checkStat(k)
                  return (
                    <div key={k} className="mt8">
                      <div className="row between xs bold mb8"><span className="muted">{l}</span><span>{s.total ? `${s.pass}/${s.total} lolos` : 'Tidak diperlukan'}</span></div>
                      {s.total > 0 && <ProgressBar value={s.pass} max={s.total} variant={s.pass === s.total ? 'success' : 'danger'} thin />}
                    </div>
                  )
                })}
              </>
            )}
          </div>

          <div className="section-head"><h2>Hasil bukti terkumpul</h2><span className="xs muted bold">{ok.length}</span></div>
          {ok.length === 0 ? (
            <Empty emoji="🖼️" title="Belum ada hasil" text="Bukti yang kamu setujui akan terkumpul di sini." />
          ) : (
            <div className="stack">
              {ok.map((p) => {
                const pl = playerOf(p.playerId)
                const pr = p.proof
                return (
                  <div key={p.id} className="card">
                    <div className="row mb12">
                      <Avatar name={pl.name} color={pl.color} size={34} />
                      <div className="grow"><div className="bold small">{pl.name}</div></div>
                      {p.review?.rating && <Stars value={p.review.rating} />}
                    </div>
                    {pr ? (
                      <>
                        <ProofThumbs photos={pr.photos} video={pr.video} />
                        {pr.link && <div className="small text-teal mt8" style={{ wordBreak: 'break-all' }}>🔗 {pr.link}</div>}
                        {pr.text && <div className="small ink2 mt8" style={{ lineHeight: 1.5 }}>“{pr.text}”</div>}
                      </>
                    ) : (
                      <p className="xs muted">Tanpa lampiran tersimpan.</p>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </Screen>
    )
  }

  /* ---------- Ringkasan ---------- */
  const rows = mine.map((q) => ({ q, ok: done(q).length }))
  const totalDone = rows.reduce((s, r) => s + r.ok, 0)
  const totalFee = mine.reduce((s, q) => s + feeOf(q), 0)
  const totalRefund = state.brandTx.filter((t) => t.brandId === brandId && t.type === 'refund').reduce((s, t) => s + t.amount, 0)

  return (
    <Screen>
      <TopBar title="Laporan" right={pdfBtn} />
      <div className="pad" style={{ paddingTop: 8, paddingBottom: 24 }}>
        <div className="stat-grid two">
          <div className="stat"><div className="xs muted">Quest dibuat</div><div className="px" style={{ fontSize: 20 }}>{mine.length}</div></div>
          <div className="stat"><div className="xs muted">Bukti disetujui</div><div className="px" style={{ fontSize: 20, color: 'var(--teal)' }}>{totalDone}</div></div>
          <div className="stat"><div className="xs muted">Reward dibayar</div><div className="px" style={{ fontSize: 16 }}>{rupiah(fin.paidOut)}</div></div>
          <div className="stat"><div className="xs muted">Biaya layanan</div><div className="px" style={{ fontSize: 16 }}>{rupiah(totalFee)}</div></div>
          <div className="stat"><div className="xs muted">Escrow ditahan</div><div className="px" style={{ fontSize: 16 }}>{rupiah(fin.held)}</div></div>
          <div className="stat"><div className="xs muted">Refund</div><div className="px" style={{ fontSize: 16, color: 'var(--success)' }}>{rupiah(totalRefund)}</div></div>
        </div>

        <div className="section-head"><h2>Per Quest</h2></div>
        {rows.length === 0 ? (
          <Empty emoji="📊" title="Belum ada quest" text="Buat quest pertamamu untuk melihat laporan." />
        ) : (
          <div className="stack">
            {rows.map(({ q, ok }) => (
              <button key={q.id} className="card tap" onClick={() => nav(`/b/laporan/${q.id}`)}>
                <div className="row">
                  <QuestCover quest={q} size={44} />
                  <div className="grow">
                    <div className="bold small ellipsis">{q.title}</div>
                    <div className="xs muted mt4">{rupiah(q.reward)} / player</div>
                  </div>
                  <StatusBadge status={q.status} />
                </div>
                <div className="row between xs bold mt12 mb8"><span className="muted">Selesai</span><span>{ok}/{q.slots}</span></div>
                <ProgressBar value={ok} max={q.slots} variant="teal" thin />
              </button>
            ))}
          </div>
        )}
      </div>
    </Screen>
  )
}
