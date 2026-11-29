import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, Clock } from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { labelSisaJam, sisaJam, tanggal } from '../../utils/format'
import { Empty } from '../../components/ui'

export default function Sengketa() {
  const nav = useNavigate()
  const { state } = useStore()
  const [tab, setTab] = useState('terbuka')

  const list = state.disputes.filter((d) => (tab === 'terbuka' ? d.status === 'terbuka' : d.status !== 'terbuka')).sort((a, b) => new Date(a.slaDue) - new Date(b.slaDue))
  const openCount = state.disputes.filter((d) => d.status === 'terbuka').length

  return (
    <div className="pad pb-nav">
      <div style={{ padding: '14px 0 14px' }}>
        <h1 className="h1">Sengketa</h1>
        <p className="small muted mt4">Tiket sengketa diputuskan maksimal 24 jam.</p>
      </div>
      <div className="tabs mb16">
        <button className={`tab ${tab === 'terbuka' ? 'active' : ''}`} onClick={() => setTab('terbuka')} style={{ flex: 1 }}>
          Terbuka {openCount > 0 && <span className="count">{openCount}</span>}
        </button>
        <button className={`tab ${tab === 'selesai' ? 'active' : ''}`} onClick={() => setTab('selesai')} style={{ flex: 1 }}>Selesai</button>
      </div>

      {list.length === 0 && <Empty emoji="⚖️" title={tab === 'terbuka' ? 'Tidak ada sengketa terbuka' : 'Belum ada sengketa selesai'} />}
      <div className="stack-sm">
        {list.map((d) => {
          const p = state.participations.find((x) => x.id === d.pid)
          const q = p && state.quests.find((x) => x.id === p.questId)
          if (!p || !q) return null
          const pl = state.players[p.playerId]
          const brand = state.brands[q.brandId]
          const late = d.status === 'terbuka' && sisaJam(d.slaDue) < 6
          return (
            <button key={d.id} className={`card tap ${late ? 'outline-danger' : ''}`} onClick={() => nav(`/a/sengketa/${d.id}`)}>
              <div className="row between gap6">
                <div className="bold small clamp2">{q.title}</div>
                <ChevronRight size={18} color="var(--muted)" />
              </div>
              <div className="small mt4">{pl?.name} <span className="muted">vs</span> {brand?.name}</div>
              <div className="row between mt8">
                <span className="xs muted">Dibuka oleh {d.openedBy === 'player' ? 'player' : 'brand'}</span>
                {d.status === 'terbuka' ? (
                  <span className={`badge ${late ? 'danger' : 'warning'}`}><Clock size={11} /> {labelSisaJam(d.slaDue)}</span>
                ) : (
                  <span className="badge success">{d.winner === 'player' ? 'Player menang' : 'Brand menang'} · {tanggal(d.decidedAt)}</span>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
