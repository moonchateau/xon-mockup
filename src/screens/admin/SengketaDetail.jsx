import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Clock } from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { labelSisaJam, rupiah, sisaJam, tanggalJam, waktuLalu } from '../../utils/format'
import { Screen } from '../../components/Layout'
import { QuestCover } from '../../components/QuestCard'
import { AutoChecks, Avatar, BrandName, Empty, MapView, ProofThumbs, Sheet, Stars, StatusBadge, Tier, TopBar } from '../../components/ui'

const RADIUS_PX = 80 // diameter lingkaran radius pada peta simulasi

export default function SengketaDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const { state, dispatch, showToast } = useStore()
  const [sheet, setSheet] = useState(null) // 'player' | 'brand'
  const [note, setNote] = useState('')
  const d = state.disputes.find((x) => x.id === id)
  const p = d && state.participations.find((x) => x.id === d.pid)
  const q = p && state.quests.find((x) => x.id === p.questId)

  if (!d || !p || !q)
    return (
      <Screen>
        <TopBar title="Detail Sengketa" backTo="/a/sengketa" />
        <Empty emoji="🤔" title="Sengketa tidak ditemukan" />
      </Screen>
    )

  const pl = state.players[p.playerId]
  const brand = state.brands[q.brandId]
  const open = d.status === 'terbuka'
  const overdue = open && sisaJam(d.slaDue) < 6
  const proof = p.proof

  // Posisi player di peta: jarak sebenarnya diskalakan terhadap radius quest
  const dist = proof?.gps?.distM ?? 0
  const pxPerM = RADIUS_PX / 2 / (q.radius || 150)
  const offsetPct = Math.min(40, (dist * pxPerM) / 3.6) // peta ± 360px lebar
  const me = q.mapPos ? { x: Math.min(95, q.mapPos.x + offsetPct), y: Math.min(90, q.mapPos.y + offsetPct * 0.45) } : null

  const close = () => {
    setSheet(null)
    setNote('')
  }
  const decide = () => {
    dispatch({ type: 'RESOLVE_DISPUTE', disputeId: d.id, winner: sheet, note: note.trim() })
    showToast('Keputusan tercatat di audit log')
    close()
    nav('/a/sengketa', { replace: true })
  }

  const footer = open && (
    <div className="cta-bar">
      <button className="btn btn-ghost" onClick={() => setSheet('brand')}>Pertahankan penolakan</button>
      <button className="btn btn-success grow" onClick={() => setSheet('player')}>Bayar ke player</button>
    </div>
  )

  return (
    <Screen className={open ? 'pb-cta' : 'pb-nav'} footer={footer}>
      <TopBar title="Detail Sengketa" backTo="/a/sengketa" />
      <div className="pad">
        {open && (
          <div className={`banner ${overdue ? 'danger' : 'warning'}`}>
            <Clock size={18} />
            <div><b>SLA: {labelSisaJam(d.slaDue)}.</b> Dibuka {waktuLalu(d.createdAt)} oleh {d.openedBy === 'player' ? 'player' : 'brand'}.</div>
          </div>
        )}

        <div className="card mt12 row">
          <QuestCover quest={q} size={44} />
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="bold small clamp2">{q.title}</div>
            <div className="xs muted">Reward {rupiah(q.reward)}</div>
          </div>
          <StatusBadge status={open ? 'terbuka' : 'selesai'} label={open ? 'Terbuka' : 'Selesai'} />
        </div>

        <div className="section-head"><h2>Alasan sengketa</h2></div>
        <div className="card stack">
          <div>
            <div className="xs muted bold">{d.openedBy === 'player' ? 'Pernyataan player' : 'Pernyataan brand'}</div>
            <p className="small mt4" style={{ lineHeight: 1.5 }}>"{d.reason}"</p>
          </div>
          {p.rejectReason && (
            <div>
              <div className="xs muted bold">Alasan penolakan brand</div>
              <p className="small mt4 text-danger" style={{ lineHeight: 1.5 }}>{p.rejectReason}</p>
            </div>
          )}
        </div>

        <div className="section-head"><h2>Bukti yang dikirim</h2></div>
        <div className="card">
          {proof ? (
            <>
              <ProofThumbs photos={proof.photos} video={proof.video} />
              {proof.text && <p className="small mt8">📝 {proof.text}</p>}
              {proof.link && <p className="small mt8 text-teal">🔗 {proof.link}</p>}
              {p.submittedAt && <div className="xs muted mt8">Dikirim {tanggalJam(p.submittedAt)}</div>}
            </>
          ) : (
            <p className="small muted">Tidak ada bukti terlampir.</p>
          )}
          <div className="mt12"><AutoChecks checks={p.checks} ai={p.ai} /></div>
        </div>

        {me && (
          <>
            <div className="section-head"><h2>Lokasi vs radius quest</h2></div>
            <MapView
              pins={[{ id: q.id, x: q.mapPos.x, y: q.mapPos.y, label: '🏪', dim: true }]}
              radius={{ x: q.mapPos.x, y: q.mapPos.y, size: RADIUS_PX }}
              me={me}
              legend={`Radius ${q.radius}m · player ${dist >= 1000 ? (dist / 1000).toFixed(1).replace('.', ',') + ' km' : dist + ' m'} dari titik`}
            />
          </>
        )}

        <div className="section-head"><h2>Brief quest</h2></div>
        <div className="card stack">
          <div>
            <div className="xs muted bold">Langkah</div>
            <ol className="small mt4" style={{ paddingLeft: 18, lineHeight: 1.6 }}>{q.objectives.map((o, i) => <li key={i}>{o}</li>)}</ol>
          </div>
          <div>
            <div className="xs muted bold">Kriteria bukti</div>
            <p className="small mt4">{q.proofExample || '-'}</p>
          </div>
        </div>

        <div className="section-head"><h2>Pihak terkait</h2></div>
        <div className="stack-sm">
          <div className="card row">
            <Avatar name={pl.name} color={pl.color} size={44} />
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="bold">{pl.name} <span className="xs muted">· Player</span></div>
              <div className="row mt4" style={{ gap: 6 }}>
                <Tier xp={pl.xp} />
                <Stars value={pl.rating} size={12} />
                <span className="xs muted">Reputasi {pl.reputation}</span>
              </div>
              {pl.flagged && <span className="badge danger mt4">Pernah ditandai anti-fraud</span>}
            </div>
          </div>
          <div className="card row">
            <Avatar name={brand.name} color={brand.color} size={44} square />
            <div className="grow" style={{ minWidth: 0 }}>
              <BrandName brand={brand} size="" />
              <div className="xs muted mt4">Brand · Reputasi {brand.reputation} · Rating {brand.rating || '-'}</div>
            </div>
          </div>
        </div>

        {!open && (
          <div className={`banner ${d.winner === 'player' ? 'success' : 'info'} mt16`} style={{ flexDirection: 'column' }}>
            <span className="bold">⚖️ {d.winner === 'player' ? 'Player menang — reward dibayarkan' : 'Brand menang — penolakan final'}</span>
            <span>{d.note}</span>
            <span className="xs">Diputuskan {d.decidedAt ? tanggalJam(d.decidedAt) : '-'}</span>
          </div>
        )}
      </div>

      <Sheet
        open={!!sheet}
        onClose={close}
        title={sheet === 'player' ? 'Bayar reward ke player' : 'Pertahankan penolakan'}
        subtitle={sheet === 'player' ? `${rupiah(q.reward)} dibayarkan dari escrow ke ${pl.name}.` : 'Keputusan bersifat final. Player tidak dapat mengajukan sengketa lagi.'}
      >
        <label className="field">
          <span>Catatan keputusan (wajib)</span>
          <textarea className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Dasar pertimbangan admin…" />
        </label>
        <button className={`btn block ${sheet === 'player' ? 'btn-success' : 'btn-danger'}`} disabled={!note.trim()} onClick={decide}>
          {sheet === 'player' ? 'Putuskan: player menang' : 'Putuskan: brand menang (final)'}
        </button>
      </Sheet>
    </Screen>
  )
}
