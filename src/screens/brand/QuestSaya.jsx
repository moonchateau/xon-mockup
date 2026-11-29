import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useBrandSubmissions, useMe, useQuestHelpers, useStore } from '../../store/AppStore'
import { labelSisaJam, rupiah, tanggalPendek, waktuLalu } from '../../utils/format'
import QuestCard from '../../components/QuestCard'
import { Avatar, Empty, StatusBadge, Tier } from '../../components/ui'

const TABS = [
  { id: 'tayang', label: 'Tayang', statuses: ['aktif', 'ditinjau_admin'] },
  { id: 'tinjau', label: 'Review' },
  { id: 'draf', label: 'Draf', statuses: ['draf'] },
  { id: 'selesai', label: 'Selesai', statuses: ['selesai', 'takedown', 'ditolak'] },
]

export default function BrandQuestSaya() {
  const nav = useNavigate()
  const { state } = useStore()
  const { brandId } = useMe()
  const subs = useBrandSubmissions()
  const { playerOf } = useQuestHelpers()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'tayang'
  const mine = state.quests.filter((q) => q.brandId === brandId)
  const queue = subs.filter((p) => ['ditinjau', 'sengketa'].includes(p.status)).sort((a, b) => (a.status === 'sengketa') - (b.status === 'sengketa') || new Date(a.autoApproveAt) - new Date(b.autoApproveAt))
  const count = (t) => (t.id === 'tinjau' ? subs.filter((p) => p.status === 'ditinjau').length : mine.filter((q) => t.statuses.includes(q.status)).length)
  const current = TABS.find((t) => t.id === tab)
  const list = current.statuses ? mine.filter((q) => current.statuses.includes(q.status)) : []

  return (
    <div className="pad pb-nav">
      <div className="row between" style={{ padding: '14px 0 14px' }}>
        <div>
          <h1 className="h1">Quest</h1>
          <p className="small muted mt4">Kelola quest & antrean review bukti</p>
        </div>
        <button className="btn sm btn-primary" onClick={() => nav('/b/buat')}>
          <Plus size={16} /> Buat
        </button>
      </div>
      <div className="tabs mb16">
        {TABS.map((t) => (
          <button key={t.id} className={`tab ${tab === t.id ? 'active' : ''}`} onClick={() => setParams(t.id === 'tayang' ? {} : { tab: t.id }, { replace: true })}>
            {t.label} {count(t) > 0 && <span className="count">{count(t)}</span>}
          </button>
        ))}
      </div>

      {tab === 'tinjau' ? (
        queue.length === 0 ? (
          <Empty emoji="✅" title="Antrean kosong" text="Bukti baru dari player akan muncul di sini." />
        ) : (
          <div className="stack">
            <div className="banner info">
              <span>⏱️</span>
              <div>Bukti yang tidak direview dalam 48 jam otomatis lolos jika cek otomatis bersih.</div>
            </div>
            {queue.map((p) => {
              const w = playerOf(p.playerId)
              const q = state.quests.find((x) => x.id === p.questId)
              const flagged = p.checks && Object.values(p.checks).includes('gagal')
              return (
                <button key={p.id} className={`card tap ${flagged ? 'outline-danger' : ''}`} onClick={() => nav(`/b/tinjau/${p.id}`)}>
                  <div className="row">
                    <Avatar name={w.name} color={w.color} size={42} />
                    <div className="grow" style={{ minWidth: 0 }}>
                      <div className="row gap6">
                        <span className="bold small ellipsis">{w.name}</span>
                        <Tier xp={w.xp} short />
                      </div>
                      <div className="xs muted ellipsis">{q.title}</div>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                  <div className="row wrap mt12" style={{ gap: 6 }}>
                    {p.checks &&
                      Object.entries(p.checks).map(([k, v]) => (
                        <span key={k} className={`badge ${v === 'lolos' ? 'success' : v === 'gagal' ? 'danger' : 'neutral'}`}>
                          {v === 'lolos' ? '✓' : v === 'gagal' ? '✕' : '–'} {k === 'gps' ? 'GPS' : k === 'waktu' ? 'Waktu' : 'Duplikat'}
                        </span>
                      ))}
                    {p.ai && <span className="badge teal">AI {p.ai.score}</span>}
                  </div>
                  <div className="row between mt12 xs bold">
                    <span className="muted">Dikirim {waktuLalu(p.submittedAt)}</span>
                    {p.status === 'sengketa' ? <span className="text-warning">Diproses admin</span> : flagged ? <span className="text-danger">Cek gagal · tidak auto-lolos</span> : <span className="text-teal">Auto-lolos {labelSisaJam(p.autoApproveAt)}</span>}
                  </div>
                  <div className="xs muted mt4">{rupiah(q.reward)} reward</div>
                </button>
              )
            })}
          </div>
        )
      ) : list.length === 0 ? (
        <Empty
          emoji={tab === 'draf' ? '📝' : tab === 'selesai' ? '🏁' : '📢'}
          title={tab === 'draf' ? 'Tidak ada draf' : tab === 'selesai' ? 'Belum ada quest selesai' : 'Belum ada quest tayang'}
          text="Buat quest baru untuk mulai merekrut player."
          action={
            <button className="btn btn-primary" onClick={() => nav('/b/buat')}>
              <Plus size={17} /> Buat Quest
            </button>
          }
        />
      ) : (
        <div className="stack">
          {list.map((q) => {
            const pc = subs.filter((p) => p.questId === q.id && p.status === 'ditinjau').length
            return (
              <QuestCard
                key={q.id}
                quest={q}
                to={q.status === 'draf' ? `/b/buat/${q.id}` : `/b/quest/${q.id}`}
                showSlots={q.status !== 'draf'}
                right={q.status === 'draf' ? <span className="badge neutral">Draf · {tanggalPendek(q.createdAt)}</span> : pc > 0 ? <span className="badge warning">{pc} perlu review</span> : <StatusBadge status={q.status} />}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
