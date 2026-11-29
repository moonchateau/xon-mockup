import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, ChevronRight } from 'lucide-react'
import { useAdminStats, useStore } from '../../store/AppStore'
import { usia, waktuLalu } from '../../utils/format'
import { Avatar, Empty, StatusBadge } from '../../components/ui'
import { QuestCover } from '../../components/QuestCard'

export default function Verifikasi() {
  const nav = useNavigate()
  const { state } = useStore()
  const st = useAdminStats()
  const [tab, setTab] = useState('kyb')

  const tabs = [
    ['kyb', 'KYB Brand', st.kybQueue.length],
    ['kyc', 'KYC Player', st.kycQueue.length],
    ['quest', 'Quest Pertama', st.questQueue.length],
  ]

  return (
    <div className="pad pb-nav">
      <div style={{ padding: '14px 0 14px' }}>
        <h1 className="h1">Verifikasi</h1>
        <p className="small muted mt4">Tinjau brand, player, dan quest pertama sebelum tayang.</p>
      </div>
      <div className="tabs mb16">
        {tabs.map(([id, label, n]) => (
          <button key={id} className={`tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)} style={{ flex: 1 }}>
            {label} {n > 0 && <span className="count">{n}</span>}
          </button>
        ))}
      </div>

      {tab === 'kyb' && (
        <div className="stack-sm">
          {st.kybQueue.length === 0 && <Empty emoji="✅" title="Antrean KYB kosong" text="Semua pengajuan brand sudah ditinjau." />}
          {st.kybQueue.map((b) => (
            <button key={b.id} className="card tap" onClick={() => nav(`/a/kyb/${b.id}`)}>
              <div className="row">
                <Avatar name={b.name} color={b.color} size={44} square />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="bold ellipsis">{b.name}</div>
                  <div className="xs muted">{b.industry} · {b.city}</div>
                </div>
                <ChevronRight size={18} color="var(--muted)" />
              </div>
              <div className="row wrap mt8" style={{ gap: 6 }}>
                <span className="badge warning">Diajukan {b.kyb.submittedAt ? waktuLalu(b.kyb.submittedAt) : '-'}</span>
                {b.kyb.agency && <span className="badge info">Agensi</span>}
                {b.similarTo && (
                  <span className="badge danger">
                    <AlertTriangle size={11} /> Nama mirip merek terlindungi
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {tab === 'kyc' && (
        <div className="stack-sm">
          {st.kycQueue.length === 0 && <Empty emoji="✅" title="Antrean KYC kosong" text="Tidak ada kasus yang perlu ditinjau manual." />}
          {st.kycQueue.map((p) => {
            const age = p.kyc.dob ? usia(p.kyc.dob) : null
            return (
              <button key={p.id} className="card tap" onClick={() => nav(`/a/kyc/${p.id}`)}>
                <div className="row">
                  <Avatar name={p.name} color={p.color} size={44} />
                  <div className="grow" style={{ minWidth: 0 }}>
                    <div className="bold ellipsis">{p.name}</div>
                    <div className="xs muted">{p.city || '-'} · Liveness {p.kyc.liveness ?? '-'}%</div>
                  </div>
                  <ChevronRight size={18} color="var(--muted)" />
                </div>
                <div className="row wrap mt8" style={{ gap: 6 }}>
                  {age !== null && age < 18 && <span className="badge danger">Usia {age} tahun</span>}
                  {p.kyc.liveness < 80 && <span className="badge warning">Liveness rendah</span>}
                  {p.kyc.note && <span className="xs muted">{p.kyc.note}</span>}
                </div>
              </button>
            )
          })}
        </div>
      )}

      {tab === 'quest' && (
        <div className="stack-sm">
          {st.questQueue.length === 0 && <Empty emoji="✅" title="Tidak ada quest menunggu" text="Quest pertama brand muncul di sini." />}
          {st.questQueue.map((q) => (
            <button key={q.id} className="card tap" onClick={() => nav(`/a/quest/${q.id}`)}>
              <div className="row">
                <QuestCover quest={q} size={44} />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="xs muted">{state.brands[q.brandId]?.name}</div>
                  <div className="bold small clamp2">{q.title}</div>
                </div>
                <ChevronRight size={18} color="var(--muted)" />
              </div>
              <div className="row between mt8">
                <StatusBadge status={q.status} />
                <span className="xs muted">Dibuat {waktuLalu(q.createdAt)}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
