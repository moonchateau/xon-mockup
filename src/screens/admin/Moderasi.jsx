import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, Flag } from 'lucide-react'
import { RULES } from '../../data/mock'
import { useAdminStats, useStore } from '../../store/AppStore'
import { rupiahSingkat, waktuLalu } from '../../utils/format'
import { Avatar, Empty, StatusBadge } from '../../components/ui'
import { QuestCover } from '../../components/QuestCard'

const SEV = { tinggi: 'danger', sedang: 'warning', rendah: 'neutral' }

export default function Moderasi() {
  const nav = useNavigate()
  const { state } = useStore()
  const st = useAdminStats()
  const [tab, setTab] = useState('laporan')
  const resolved = state.fraudFlags.filter((f) => f.status !== 'terbuka')

  const tabs = [
    ['laporan', 'Laporan Quest', st.reportedQuests.length],
    ['fraud', 'Anti-fraud', st.openFlags.length],
    ['banding', 'Banding', st.appeals.length],
  ]

  const FlagCard = ({ f, dim }) => {
    const pl = state.players[f.playerId]
    return (
      <button className="card tap" style={dim ? { opacity: 0.6 } : undefined} onClick={() => nav(`/a/fraud/${f.id}`)}>
        <div className="row">
          <Avatar name={pl?.name} color={pl?.color} size={40} />
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="bold small ellipsis">{pl?.name}</div>
            <div className="xs muted">{f.type} · {waktuLalu(f.date)}</div>
          </div>
          {dim ? <StatusBadge status={f.status} /> : <span className={`badge ${SEV[f.severity]}`}>{f.severity}</span>}
          <ChevronRight size={18} color="var(--muted)" />
        </div>
      </button>
    )
  }

  return (
    <div className="pad pb-nav">
      <div style={{ padding: '14px 0 14px' }}>
        <h1 className="h1">Moderasi</h1>
        <p className="small muted mt4">Laporan quest, anti-fraud, dan banding player.</p>
      </div>
      <div className="tabs mb16">
        {tabs.map(([id, label, n]) => (
          <button key={id} className={`tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)} style={{ flex: 1 }}>
            {label} {n > 0 && <span className="count">{n}</span>}
          </button>
        ))}
      </div>

      {tab === 'laporan' && (
        <div className="stack-sm">
          {st.reportedQuests.length === 0 && <Empty emoji="🧹" title="Tidak ada laporan terbuka" text="Quest yang dilaporkan player muncul di sini." />}
          {st.reportedQuests.map((q) => {
            const n = st.openReports.filter((r) => r.questId === q.id).length
            return (
              <button key={q.id} className="card tap" onClick={() => nav(`/a/quest/${q.id}`)}>
                <div className="row">
                  <QuestCover quest={q} size={44} />
                  <div className="grow" style={{ minWidth: 0 }}>
                    <div className="xs muted">{state.brands[q.brandId]?.name}</div>
                    <div className="bold small clamp2">{q.title}</div>
                  </div>
                  <ChevronRight size={18} color="var(--muted)" />
                </div>
                <div className="row mt8" style={{ gap: 6 }}>
                  <span className="badge danger"><Flag size={11} /> {n} laporan</span>
                  <span className="xs muted">{st.openReports.find((r) => r.questId === q.id)?.reason}</span>
                </div>
              </button>
            )
          })}
        </div>
      )}

      {tab === 'fraud' && (
        <>
          <div className="stack-sm">
            {st.openFlags.length === 0 && <Empty emoji="🛡️" title="Tidak ada flag terbuka" />}
            {st.openFlags.map((f) => <FlagCard key={f.id} f={f} />)}
          </div>
          {resolved.length > 0 && (
            <>
              <div className="section-head"><h2>Sudah ditangani</h2></div>
              <div className="stack-sm">{resolved.map((f) => <FlagCard key={f.id} f={f} dim />)}</div>
            </>
          )}
        </>
      )}

      {tab === 'banding' && (
        <div className="stack-sm">
          {st.appeals.length === 0 && <Empty emoji="⚖️" title="Tidak ada banding" text="Banding pemblokiran akun muncul di sini." />}
          {st.appeals.map((f) => <FlagCard key={f.id} f={f} />)}
        </div>
      )}

      <div className="section-head"><h2>Aturan anti-fraud</h2></div>
      <div className="card">
        <div className="kv"><span>Akun</span><span className="bold">1 akun per perangkat & nomor</span></div>
        <div className="kv"><span>Lokasi palsu</span><span className="bold">Deteksi mock-location</span></div>
        <div className="kv"><span>Batas quest harian</span><span className="bold">{RULES.dailyQuestLimit} quest/hari</span></div>
        <div className="kv"><span>Batas tarik harian</span><span className="bold">{rupiahSingkat(RULES.dailyWithdrawLimit)}</span></div>
      </div>
    </div>
  )
}
