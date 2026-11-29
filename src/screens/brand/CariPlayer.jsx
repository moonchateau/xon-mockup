import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock, Send, ShieldCheck, Star } from 'lucide-react'
import { BADGES, CITIES, KATEGORI, LEVELS, badgeById, kategoriById, levelIdx, levelOf, packageById } from '../../data/mock'
import { useMe, useQuestHelpers, useStore } from '../../store/AppStore'
import { rupiah } from '../../utils/format'
import { Screen } from '../../components/Layout'
import { Avatar, Empty, Sheet, Stars, Tier, TopBar } from '../../components/ui'

const RATINGS = [0, 4, 4.5, 4.8]

export default function CariPlayer() {
  const nav = useNavigate()
  const { brand, brandId } = useMe()
  const { state, dispatch, showToast } = useStore()
  const { filled } = useQuestHelpers()
  const [city, setCity] = useState('')
  const [level, setLevel] = useState(0)
  const [rating, setRating] = useState(0)
  const [minat, setMinat] = useState('')
  const [badge, setBadge] = useState('')
  const [sel, setSel] = useState(null)

  const pkg = packageById(brand.package)

  const players = useMemo(
    () =>
      Object.values(state.players)
        .filter((p) => !p.blocked && p.kyc?.status === 'lolos')
        .filter((p) => !city || p.city === city)
        .filter((p) => levelIdx(levelOf(p.xp).id) >= level)
        .filter((p) => (p.rating || 0) >= rating)
        .filter((p) => !minat || p.interests?.includes(minat))
        .filter((p) => !badge || p.badges?.includes(badge))
        .sort((a, b) => b.reputation - a.reputation),
    [state.players, city, level, rating, minat, badge],
  )

  if (!pkg.invite) {
    return (
      <Screen>
        <TopBar title="Cari & Undang Player" />
        <div className="pad" style={{ paddingTop: 8 }}>
          <div className="hero">
            <div style={{ fontSize: 40 }}>🔒</div>
            <h1 className="h1 mt8">Fitur Paket Bisnis</h1>
            <p className="muted-w small mt8" style={{ lineHeight: 1.55 }}>
              Temukan player berprestasi lewat profil reputasi publik, filter berdasarkan kota, level, rating dan minat, lalu undang langsung ke quest-mu.
            </p>
            <p className="xs muted-w mt12">Paket kamu sekarang: <b>{pkg.name}</b></p>
            <button className="btn btn-primary block mt16" onClick={() => nav('/b/paket')}>Lihat Paket Bisnis</button>
          </div>
          <div className="card mt16">
            <div className="row"><Lock size={16} color="var(--muted)" /><span className="small bold">Yang kamu dapat di Bisnis</span></div>
            <ul className="small ink2 mt8" style={{ paddingLeft: 18, lineHeight: 1.7 }}>
              <li>Filter player: kota, level, rating, badge & minat</li>
              <li>Undang player langsung ke quest aktif</li>
              <li>Kuota hingga 50 quest aktif</li>
            </ul>
          </div>
        </div>
      </Screen>
    )
  }

  const player = sel ? state.players[sel] : null
  const done = player ? state.participations.filter((p) => p.playerId === player.id && p.status === 'selesai').length : 0
  const myQuests = state.quests.filter((q) => q.brandId === brandId && q.status === 'aktif')
  const invited = (qid) => player && state.invites.some((i) => i.questId === qid && i.playerId === player.id)
  const reason = (q) => {
    if (invited(q.id)) return 'invited'
    if (state.participations.some((p) => p.questId === q.id && p.playerId === player.id)) return 'Sudah mengambil'
    if (filled(q) >= q.slots) return 'Slot penuh'
    if (levelIdx(levelOf(player.xp).id) < levelIdx(q.minLevel)) return `Min. level ${LEVELS[levelIdx(q.minLevel)].name}`
    return null
  }

  const invite = (q) => {
    dispatch({ type: 'INVITE_PLAYER', questId: q.id, playerId: player.id })
    showToast('Undangan terkirim')
  }

  return (
    <Screen>
      <TopBar title="Cari & Undang Player" />
      <div className="pad" style={{ paddingTop: 8, paddingBottom: 24 }}>
        <div className="row" style={{ gap: 8 }}>
          <select className="input grow" value={city} onChange={(e) => setCity(e.target.value)} style={{ height: 44 }}>
            <option value="">Semua kota</option>
            {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="input grow" value={level} onChange={(e) => setLevel(Number(e.target.value))} style={{ height: 44 }}>
            {LEVELS.map((l, i) => <option key={l.id} value={i}>{i ? `Min. ${l.name}` : 'Semua level'}</option>)}
          </select>
        </div>
        <div className="row mt8" style={{ gap: 8 }}>
          <select className="input grow" value={rating} onChange={(e) => setRating(Number(e.target.value))} style={{ height: 44 }}>
            {RATINGS.map((r) => <option key={r} value={r}>{r ? `Rating ≥ ${String(r).replace('.', ',')}` : 'Semua rating'}</option>)}
          </select>
          <select className="input grow" value={badge} onChange={(e) => setBadge(e.target.value)} style={{ height: 44 }}>
            <option value="">Semua badge</option>
            {BADGES.map((b) => <option key={b.id} value={b.id}>{b.emoji} {b.name}</option>)}
          </select>
        </div>
        <div className="chips mt12">
          <button className={`chip ${!minat ? 'active' : ''}`} onClick={() => setMinat('')}>Semua minat</button>
          {KATEGORI.map((k) => (
            <button key={k.id} className={`chip ${minat === k.id ? 'active' : ''}`} onClick={() => setMinat(minat === k.id ? '' : k.id)}>{k.emoji} {k.label}</button>
          ))}
        </div>

        <div className="section-head"><h2>{players.length} player ditemukan</h2></div>
        {players.length === 0 ? (
          <Empty emoji="🔍" title="Tidak ada player cocok" text="Longgarkan filter untuk melihat lebih banyak player." />
        ) : (
          <div className="stack">
            {players.map((p) => {
              const tb = badgeById(p.titleBadge)
              return (
                <button key={p.id} className="card tap row" onClick={() => setSel(p.id)}>
                  <Avatar name={p.name} color={p.color} size={46} />
                  <div className="grow">
                    <div className="row gap6"><span className="bold ellipsis">{p.name}</span>{tb && <span title={tb.name}>{tb.emoji}</span>}</div>
                    <div className="xs muted mt4">{p.city}</div>
                    <div className="row gap6 mt4 wrap"><Tier xp={p.xp} /><span className="xs bold row gap4"><Star size={12} fill="var(--primary)" strokeWidth={0} /> {p.rating ? String(p.rating).replace('.', ',') : '-'}</span></div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="px" style={{ fontSize: 15, color: 'var(--teal)' }}>{p.reputation}</div>
                    <div className="xs muted">reputasi</div>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      <Sheet open={!!player} onClose={() => setSel(null)} title={player ? player.name : ''}>
        {player && (
          <>
            <div className="row mb12">
              <Avatar name={player.name} color={player.color} size={56} />
              <div className="grow">
                <div className="small muted">{player.city}</div>
                <div className="row gap6 mt4"><Tier xp={player.xp} /><Stars value={player.rating} /></div>
              </div>
            </div>
            <div className="stat-grid mb12">
              <div className="stat"><div className="px" style={{ color: 'var(--teal)' }}>{player.reputation}</div><div className="xs muted">Reputasi</div></div>
              <div className="stat"><div className="px">{player.rating ? String(player.rating).replace('.', ',') : '-'}</div><div className="xs muted">Rating</div></div>
              <div className="stat"><div className="px">{done}</div><div className="xs muted">Quest selesai</div></div>
            </div>
            <div className="row gap6 mb8 small"><ShieldCheck size={15} color="var(--success)" /><span className="muted">Identitas terverifikasi (KYC)</span></div>
            {player.interests?.length > 0 && <div className="small muted mb8">Minat: {player.interests.map((i) => kategoriById(i).label).join(', ')}</div>}
            <div className="row wrap mb16" style={{ gap: 6 }}>
              {player.badges?.length ? player.badges.map((id) => { const b = badgeById(id); return b && <span key={id} className="badge neutral">{b.emoji} {b.name}</span> }) : <span className="xs muted">Belum ada badge</span>}
            </div>
            <div className="bold small mb8">Undang ke quest</div>
            {myQuests.length === 0 ? (
              <p className="small muted">Kamu belum punya quest yang sedang tayang.</p>
            ) : (
              <div className="stack-sm">
                {myQuests.map((q) => {
                  const r = reason(q)
                  return (
                    <div key={q.id} className="file-row" style={{ border: '1px solid var(--line)' }}>
                      <span className="grow">
                        <span className="ellipsis" style={{ display: 'block' }}>{q.title}</span>
                        <span className="xs muted">{rupiah(q.reward)} · {LEVELS[levelIdx(q.minLevel)].name}+</span>
                      </span>
                      {r === 'invited' ? <span className="badge success">Terkirim ✓</span> : r ? <span className="xs muted">{r}</span> : <button className="btn sm btn-primary" onClick={() => invite(q)}><Send size={13} /> Undang</button>}
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}
      </Sheet>
    </Screen>
  )
}
