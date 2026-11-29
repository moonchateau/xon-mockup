import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { BarChart3, CalendarDays, ChevronDown, ChevronRight, MoreVertical, Share2, Star, UserPlus, XCircle } from 'lucide-react'
import { PROOF_TYPES, kategoriById, packageById } from '../../data/mock'
import { useMe, useQuestHelpers, useStore } from '../../store/AppStore'
import { labelSisaHari, labelSisaJam, rupiah, tanggalPendek, waktuLalu } from '../../utils/format'
import { Screen } from '../../components/Layout'
import { Avatar, Empty, ProgressBar, Sheet, StatusBadge, Tier, TopBar, XpTag } from '../../components/ui'
import { LocationTag, QuestCover } from '../../components/QuestCard'

const FILTERS = [
  { id: 'semua', label: 'Semua' },
  { id: 'ditinjau', label: 'Perlu review', match: ['ditinjau'] },
  { id: 'berjalan', label: 'Dikerjakan', match: ['berjalan', 'ditolak'] },
  { id: 'sengketa', label: 'Sengketa', match: ['sengketa'] },
  { id: 'selesai', label: 'Selesai', match: ['selesai'] },
]

export default function KelolaQuest() {
  const { id } = useParams()
  const nav = useNavigate()
  const { dispatch, showToast } = useStore()
  const { brand, brandId } = useMe()
  const { quest: getQuest, participantsOf, filled, playerOf } = useQuestHelpers()
  const [filter, setFilter] = useState('semua')
  const [menu, setMenu] = useState(false)
  const [closeSheet, setCloseSheet] = useState(false)
  const [showDetail, setShowDetail] = useState(false)
  const q = getQuest(id)

  if (!q || q.brandId !== brandId)
    return (
      <Screen>
        <TopBar title="Kelola Quest" backTo="/b/quest" />
        <Empty emoji="🤔" title="Quest tidak ditemukan" />
      </Screen>
    )

  const parts = participantsOf(q.id)
  const by = (arr) => parts.filter((p) => arr.includes(p.status))
  const counts = Object.fromEntries(FILTERS.filter((f) => f.match).map((f) => [f.id, by(f.match).length]))
  const current = FILTERS.find((f) => f.id === filter)
  const order = { ditinjau: 0, sengketa: 1, ditolak: 2, berjalan: 3, selesai: 4 }
  const list = (current.match ? by(current.match) : parts).sort((a, b) => order[a.status] - order[b.status])
  const f = filled(q)
  const paid = counts.selesai * q.reward
  const escrow = q.slots * q.reward
  const k = kategoriById(q.category)
  const live = q.status === 'aktif'
  const canInvite = packageById(brand.package).invite && live

  return (
    <Screen
      className={live ? 'pb-cta' : 'pb-nav'}
      footer={
        live && (
          <div className="cta-bar">
            <button className="btn btn-ghost" onClick={() => setCloseSheet(true)}>
              Tutup
            </button>
            <button className="btn btn-primary grow" disabled={counts.ditinjau === 0} onClick={() => nav(`/b/tinjau/${by(['ditinjau'])[0].id}`)}>
              {counts.ditinjau > 0 ? `Review ${counts.ditinjau} Bukti` : 'Tidak ada bukti baru'}
            </button>
          </div>
        )
      }
    >
      <TopBar
        title="Kelola Quest"
        backTo="/b/quest"
        right={
          <button className="icon-btn" onClick={() => setMenu(true)} aria-label="Menu">
            <MoreVertical size={20} />
          </button>
        }
      />
      <div className="pad">
        {q.status === 'ditinjau_admin' && (
          <div className="banner info mb12">
            <span>🕵️</span>
            <div>
              <b>Menunggu tinjauan admin.</b> Quest pertama brand ditinjau sebelum tayang. Escrow {rupiah(escrow)} sudah terkunci.
            </div>
          </div>
        )}
        {['ditolak', 'takedown'].includes(q.status) && (
          <div className="banner danger mb12">
            <span>⛔</span>
            <div>
              <b>{q.status === 'takedown' ? 'Quest diturunkan admin' : 'Quest ditolak admin'}.</b> {q.adminNote} Escrow yang belum terpakai sudah dikembalikan ke saldo.
            </div>
          </div>
        )}

        <div className="card">
          <div className="row top">
            <QuestCover quest={q} size={50} />
            <div className="grow">
              <div className="row between gap6">
                <span className="xs muted bold">{k.label}</span>
                <StatusBadge status={q.status} />
              </div>
              <div className="bold mt4" style={{ fontSize: 15.5, lineHeight: 1.35 }}>
                {q.title}
              </div>
            </div>
          </div>
          <div className="qmeta">
            <LocationTag quest={q} />
            <span className="tag">
              <CalendarDays size={13} /> {tanggalPendek(q.startDate)} – {tanggalPendek(q.endDate)}
            </span>
          </div>
          <div className="divider" />
          <div className="row between">
            <div>
              <div className="xs muted bold">Slot terisi</div>
              <div className="h2">
                {Math.min(f, q.slots)}
                <span className="muted" style={{ fontSize: 15 }}>
                  /{q.slots}
                </span>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="xs muted bold">Deadline</div>
              <div className="bold">{live ? labelSisaHari(q.endDate) : '—'}</div>
            </div>
          </div>
          <div className="mt8">
            <ProgressBar value={f} max={q.slots} variant="pixel" />
          </div>
        </div>

        <div className="stat-grid mt12" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
          {[
            ['Dikerjakan', counts.berjalan, 'var(--info)'],
            ['Review', counts.ditinjau, 'var(--warning)'],
            ['Sengketa', counts.sengketa, 'var(--danger)'],
            ['Selesai', counts.selesai, 'var(--success)'],
          ].map(([l, v, c]) => (
            <div key={l} className="stat center" style={{ padding: 10 }}>
              <div className="v" style={{ color: c }}>
                {v}
              </div>
              <div className="k">{l}</div>
            </div>
          ))}
        </div>

        <div className="card mt12">
          <div className="row between small">
            <span className="muted bold">🔒 Escrow terpakai</span>
            <span className="bold">
              {rupiah(paid)} <span className="muted">/ {rupiah(escrow)}</span>
            </span>
          </div>
          <div className="mt8">
            <ProgressBar value={paid} max={escrow} variant="success" thin />
          </div>
          <div className="row mt12" style={{ gap: 8 }}>
            <button className="btn sm btn-ghost grow" onClick={() => nav(`/b/laporan/${q.id}`)}>
              <BarChart3 size={15} /> Laporan
            </button>
            {canInvite && (
              <button className="btn sm btn-soft-teal grow" onClick={() => nav('/b/player')}>
                <UserPlus size={15} /> Undang player
              </button>
            )}
          </div>
        </div>

        <button className="card tap mt12" onClick={() => setShowDetail(!showDetail)}>
          <div className="row between">
            <span className="bold small">Detail quest</span>
            <ChevronDown size={18} style={{ transform: showDetail ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
          </div>
          {showDetail && (
            <div className="mt12" style={{ textAlign: 'left' }}>
              <p className="small ink2">🎯 {q.goal}</p>
              <p className="small ink2 mt8" style={{ lineHeight: 1.55 }}>
                {q.description}
              </p>
              <div className="row wrap mt12" style={{ gap: 6 }}>
                <Tier level={q.minLevel} />
                <XpTag xp={q.xp} />
                {PROOF_TYPES.filter((t) => q.proof[t.id]).map((t) => (
                  <span key={t.id} className="badge teal">
                    {t.emoji} {t.label}
                  </span>
                ))}
              </div>
              <div className="bold xs mt12 mb8 muted">TUGAS</div>
              {q.objectives.map((o, i) => (
                <div key={i} className="bullet small">
                  {i + 1}. {o}
                </div>
              ))}
              <div className="bold xs mt12 mb8 muted">SYARAT</div>
              {q.requirements.map((o, i) => (
                <div key={i} className="bullet small">
                  • {o}
                </div>
              ))}
            </div>
          )}
        </button>

        <div className="section-head">
          <h2>Player ({parts.length})</h2>
        </div>
        <div className="chips mb12">
          {FILTERS.map((x) => (
            <button key={x.id} className={`chip ${filter === x.id ? 'active' : ''}`} onClick={() => setFilter(x.id)}>
              {x.label}
              {x.match && counts[x.id] > 0 ? ` (${counts[x.id]})` : ''}
            </button>
          ))}
        </div>

        {list.length === 0 ? (
          <div className="card">
            <Empty emoji="👀" title={parts.length === 0 ? 'Belum ada player' : 'Tidak ada di filter ini'} text={parts.length === 0 ? 'Player yang mengambil quest ini akan muncul di sini.' : undefined} />
          </div>
        ) : (
          <div className="menu-group">
            {list.map((p) => {
              const w = playerOf(p.playerId)
              const done = p.progress.filter(Boolean).length
              const flagged = p.checks && Object.values(p.checks).includes('gagal')
              return (
                <button key={p.id} className="list-item" onClick={() => nav(`/b/tinjau/${p.id}`)}>
                  <Avatar name={w.name} color={w.color} size={42} />
                  <div className="grow" style={{ minWidth: 0 }}>
                    <div className="row between gap6">
                      <span className="bold small ellipsis">{w.name}</span>
                      <StatusBadge status={p.status} />
                    </div>
                    <div className="xs muted row gap4 mt4">
                      <Tier xp={w.xp} short /> <Star size={11} fill="var(--primary)" color="var(--primary)" /> {w.rating || '–'} ·{' '}
                      {p.status === 'ditinjau' ? (flagged ? <span className="text-danger">cek gagal</span> : `auto-lolos ${labelSisaJam(p.autoApproveAt)}`) : p.status === 'selesai' ? (p.autoApproved ? 'lolos otomatis' : 'dibayar') : p.status === 'berjalan' ? `${done}/${p.progress.length} tugas` : p.status === 'ditolak' ? 'menunggu kirim ulang' : `sejak ${waktuLalu(p.submittedAt)}`}
                    </div>
                  </div>
                  <ChevronRight size={18} color="var(--muted)" />
                </button>
              )
            })}
          </div>
        )}
      </div>

      <Sheet open={menu} onClose={() => setMenu(false)} title="Opsi quest">
        <div className="menu-group mt12">
          <button
            className="list-item"
            onClick={() => {
              setMenu(false)
              showToast('Tautan quest disalin', 'info')
            }}
          >
            <span className="list-ic" style={{ background: 'var(--primary-50)', color: 'var(--primary)' }}>
              <Share2 size={18} />
            </span>
            <span className="bold small grow">Bagikan quest</span>
          </button>
          {live && (
            <button
              className="list-item"
              onClick={() => {
                setMenu(false)
                setCloseSheet(true)
              }}
            >
              <span className="list-ic" style={{ background: 'var(--danger-50)', color: 'var(--danger)' }}>
                <XCircle size={18} />
              </span>
              <span className="bold small grow text-danger">Tutup quest</span>
            </button>
          )}
        </div>
      </Sheet>

      <Sheet open={closeSheet} onClose={() => setCloseSheet(false)} title="Tutup quest ini?" subtitle="Quest tidak tampil lagi untuk player baru. Escrow dari slot yang belum diambil dikembalikan ke saldo brand.">
        {counts.berjalan + counts.ditinjau > 0 && (
          <div className="banner warning mb12">
            <span>⚠️</span>
            <div>{counts.berjalan + counts.ditinjau} player masih mengerjakan atau menunggu review. Slot mereka tetap dihormati.</div>
          </div>
        )}
        <div className="card flat row between">
          <span className="small muted bold">Escrow dikembalikan</span>
          <span className="bold text-success">{rupiah(Math.max(0, q.slots - parts.length) * q.reward)}</span>
        </div>
        <div className="row mt16">
          <button className="btn btn-ghost grow" onClick={() => setCloseSheet(false)}>
            Batal
          </button>
          <button
            className="btn btn-danger-soft grow"
            onClick={() => {
              dispatch({ type: 'CLOSE_QUEST', questId: q.id })
              setCloseSheet(false)
              showToast('Quest ditutup & sisa escrow dikembalikan')
            }}
          >
            Ya, tutup
          </button>
        </div>
      </Sheet>
    </Screen>
  )
}
