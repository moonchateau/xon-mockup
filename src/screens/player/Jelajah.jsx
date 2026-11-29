import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { List, Map, Search, SlidersHorizontal, X } from 'lucide-react'
import { KATEGORI, LEVELS, levelIdx, levelOf } from '../../data/mock'
import { useMe, useQuestHelpers, useStore } from '../../store/AppStore'
import QuestCard from '../../components/QuestCard'
import { Empty, MapView, Sheet } from '../../components/ui'
import { rupiahSingkat } from '../../utils/format'

const URUTAN = [
  { id: 'terdekat', label: 'Terdekat' },
  { id: 'reward', label: 'Reward tertinggi' },
  { id: 'tenggat', label: 'Segera berakhir' },
  { id: 'terbaru', label: 'Terbaru' },
]
const JARAK = [
  { id: 'semua', label: 'Semua' },
  { id: '1', label: '≤ 1 km' },
  { id: '5', label: '≤ 5 km' },
  { id: '15', label: '≤ 15 km' },
  { id: 'online', label: 'Online saja' },
]
const REWARD = [
  { id: 0, label: 'Semua' },
  { id: 50000, label: '≥ Rp50 rb' },
  { id: 150000, label: '≥ Rp150 rb' },
  { id: 500000, label: '≥ Rp500 rb' },
]
const DURASI = [
  { id: 'semua', label: 'Semua' },
  { id: '30', label: '≤ 30 menit' },
  { id: '120', label: '≤ 2 jam' },
  { id: 'long', label: '> 2 jam' },
]

export default function Jelajah() {
  const nav = useNavigate()
  const { state } = useStore()
  const { player } = useMe()
  const { myParticipation, brandOf, filled } = useQuestHelpers()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [sheet, setSheet] = useState(false)
  const [sel, setSel] = useState(null)
  const [f, setF] = useState({ jarak: 'semua', reward: 0, durasi: 'semua', level: 'semua' })
  const kat = params.get('kat') || 'semua'
  const urut = params.get('urut') || 'terdekat'
  const mode = params.get('mode') || 'daftar'
  const myLvl = levelIdx(levelOf(player.xp).id)

  const setParam = (k, v, def) => {
    const next = new URLSearchParams(params)
    if (!v || v === def) next.delete(k)
    else next.set(k, v)
    setParams(next, { replace: true })
  }

  const list = useMemo(() => {
    let r = state.quests.filter((x) => x.status === 'aktif' && !brandOf(x).blocked)
    if (kat !== 'semua') r = r.filter((x) => x.category === kat)
    if (f.jarak === 'online') r = r.filter((x) => x.online)
    else if (f.jarak !== 'semua') r = r.filter((x) => !x.online && x.distanceKm != null && x.distanceKm <= Number(f.jarak))
    if (f.reward) r = r.filter((x) => x.reward >= f.reward)
    if (f.durasi === '30') r = r.filter((x) => x.durationMin <= 30)
    if (f.durasi === '120') r = r.filter((x) => x.durationMin <= 120)
    if (f.durasi === 'long') r = r.filter((x) => x.durationMin > 120)
    if (f.level === 'bisa') r = r.filter((x) => levelIdx(x.minLevel) <= myLvl)
    else if (f.level !== 'semua') r = r.filter((x) => x.minLevel === f.level)
    if (q.trim()) {
      const s = q.toLowerCase()
      r = r.filter((x) => x.title.toLowerCase().includes(s) || brandOf(x).name.toLowerCase().includes(s))
    }
    const dist = (x) => (x.online ? 999 : x.distanceKm ?? 500)
    const sorters = {
      terdekat: (a, b) => dist(a) - dist(b),
      reward: (a, b) => b.reward - a.reward,
      tenggat: (a, b) => new Date(a.endDate) - new Date(b.endDate),
      terbaru: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    }
    return [...r].sort(sorters[urut])
  }, [state.quests, kat, q, urut, f, brandOf, myLvl])

  const activeFilters = [f.jarak !== 'semua', f.reward > 0, f.durasi !== 'semua', f.level !== 'semua'].filter(Boolean).length
  const mapPins = list.filter((x) => x.mapPos).map((x) => ({ id: x.id, x: x.mapPos.x, y: x.mapPos.y, label: rupiahSingkat(x.reward).replace('Rp', ''), dim: levelIdx(x.minLevel) > myLvl }))
  const selQuest = list.find((x) => x.id === sel)

  return (
    <div className="pad pb-nav">
      <div className="row between" style={{ padding: '14px 0 12px' }}>
        <div>
          <h1 className="h1">Jelajah Quest</h1>
          <p className="small muted mt4">📍 {player.city || 'Jakarta'} · {list.length} quest</p>
        </div>
        <div className="tabs" style={{ padding: 3 }}>
          <button className={`tab ${mode === 'daftar' ? 'active' : ''}`} style={{ width: 42, height: 34 }} onClick={() => setParam('mode', 'daftar', 'daftar')} aria-label="Daftar">
            <List size={17} />
          </button>
          <button className={`tab ${mode === 'peta' ? 'active' : ''}`} style={{ width: 42, height: 34 }} onClick={() => setParam('mode', 'peta', 'daftar')} aria-label="Peta">
            <Map size={17} />
          </button>
        </div>
      </div>

      <div className="row" style={{ gap: 8 }}>
        <label className="search grow">
          <Search size={18} />
          <input placeholder="Cari quest atau brand…" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && (
            <button onClick={() => setQ('')} aria-label="Hapus">
              <X size={16} />
            </button>
          )}
        </label>
        <button className="icon-btn solid" style={{ width: 48, height: 48, borderRadius: 12 }} onClick={() => setSheet(true)} aria-label="Filter">
          <SlidersHorizontal size={19} />
          {activeFilters > 0 && <span className="dot" style={{ background: 'var(--primary)' }} />}
        </button>
      </div>

      <div className="chips mt12">
        <button className={`chip ${kat === 'semua' ? 'active' : ''}`} onClick={() => setParam('kat', 'semua', 'semua')}>
          Semua
        </button>
        {KATEGORI.map((k) => (
          <button key={k.id} className={`chip ${kat === k.id ? 'active' : ''}`} onClick={() => setParam('kat', k.id, 'semua')}>
            {k.emoji} {k.label}
          </button>
        ))}
      </div>

      {mode === 'peta' ? (
        <>
          <div className="mt12">
            <MapView pins={mapPins} selected={sel} onSelect={setSel} tall legend="● Kamu · angka = reward (rb)" />
          </div>
          {selQuest ? (
            <div className="mt12 anim-rise" key={sel}>
              <QuestCard quest={selQuest} lockable />
            </div>
          ) : (
            <p className="small muted center mt12">Ketuk pin untuk melihat quest. Quest online tidak tampil di peta.</p>
          )}
        </>
      ) : (
        <>
          <div className="row between mt16 mb12">
            <span className="small muted bold">{list.length} quest ditemukan</span>
            <button className="small bold text-teal" onClick={() => setSheet(true)}>
              {URUTAN.find((u) => u.id === urut).label} ▾
            </button>
          </div>
          {list.length === 0 ? (
            <Empty emoji="🔍" title="Quest tidak ditemukan" text="Coba ubah kata kunci atau filter." />
          ) : (
            <div className="stack">
              {list.map((x) => {
                const mine = myParticipation(x.id)
                const full = filled(x) >= x.slots
                return <QuestCard key={x.id} quest={x} lockable right={mine ? <span className="badge teal">Diambil</span> : full ? <span className="badge neutral">Penuh</span> : null} />
              })}
            </div>
          )}
        </>
      )}

      <Sheet open={sheet} onClose={() => setSheet(false)} title="Urutkan & Filter">
        <div className="small bold mt12 mb8">Urutkan</div>
        <div className="select-grid">
          {URUTAN.map((u) => (
            <button key={u.id} className={`select-tile ${urut === u.id ? 'active' : ''}`} onClick={() => setParam('urut', u.id, 'terdekat')}>
              {u.label}
            </button>
          ))}
        </div>
        {[
          ['Jarak', 'jarak', JARAK],
          ['Reward', 'reward', REWARD],
          ['Durasi', 'durasi', DURASI],
        ].map(([label, key, opts]) => (
          <div key={key}>
            <div className="small bold mt16 mb8">{label}</div>
            <div className="row wrap" style={{ gap: 8 }}>
              {opts.map((o) => (
                <button key={o.id} className={`chip ${f[key] === o.id ? 'active' : ''}`} onClick={() => setF({ ...f, [key]: o.id })}>
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="small bold mt16 mb8">Level minimum</div>
        <div className="row wrap" style={{ gap: 8 }}>
          {[{ id: 'semua', name: 'Semua' }, { id: 'bisa', name: '✓ Bisa saya ambil' }, ...LEVELS].map((l) => (
            <button key={l.id} className={`chip ${f.level === l.id ? 'active' : ''}`} onClick={() => setF({ ...f, level: l.id })}>
              {l.emoji ? `${l.emoji} ` : ''}
              {l.name}
            </button>
          ))}
        </div>
        <div className="row mt20">
          <button className="btn btn-ghost" onClick={() => setF({ jarak: 'semua', reward: 0, durasi: 'semua', level: 'semua' })}>
            Reset
          </button>
          <button className="btn btn-primary grow" onClick={() => setSheet(false)}>
            Tampilkan {list.length} quest
          </button>
        </div>
      </Sheet>
    </div>
  )
}
