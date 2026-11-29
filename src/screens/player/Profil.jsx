import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, ChevronRight, Copy, CreditCard, Gift, HelpCircle, LogOut, MapPin, RefreshCw, Repeat, Share2, ShieldCheck, Star, Target, Trophy } from 'lucide-react'
import { badgeById, nextLevelOf, levelOf } from '../../data/mock'
import { useMe, usePlayerFinance, useStore } from '../../store/AppStore'
import { rupiahSingkat, tanggal } from '../../utils/format'
import { Avatar, ProgressBar, Sheet, Stars, StatusBadge, Tier, Toggle } from '../../components/ui'

export function MenuItem({ icon: Icon, label, sub, onClick, color = 'var(--ink-2)', bg = 'var(--surface-2)', danger, right }) {
  return (
    <button className="list-item" onClick={onClick}>
      <span className="list-ic" style={{ background: danger ? 'var(--danger-50)' : bg, color: danger ? 'var(--danger)' : color }}>
        <Icon size={18} />
      </span>
      <span className="grow">
        <span className={`bold small ${danger ? 'text-danger' : ''}`} style={{ display: 'block' }}>
          {label}
        </span>
        {sub && <span className="xs muted">{sub}</span>}
      </span>
      {right || (!danger && <ChevronRight size={18} color="var(--muted)" />)}
    </button>
  )
}

const PUSH = [
  ['quest', 'Quest baru di sekitarmu'],
  ['review', 'Status review & sengketa'],
  ['wallet', 'Reward & penarikan'],
  ['promo', 'Promo & info XON'],
]

export default function Profil() {
  const nav = useNavigate()
  const { state, dispatch, showToast } = useStore()
  const { player, playerId } = useMe()
  const fin = usePlayerFinance()
  const [allReviews, setAllReviews] = useState(false)
  const lvl = levelOf(player.xp)
  const next = nextLevelOf(player.xp)
  const title = badgeById(player.titleBadge)
  const mine = state.participations.filter((p) => p.playerId === playerId)
  const history = mine.filter((p) => p.status === 'selesai').sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt))
  const reviews = history
    .filter((p) => p.review)
    .map((p) => {
      const q = state.quests.find((x) => x.id === p.questId)
      return { ...p.review, id: p.id, quest: q, brand: state.brands[q.brandId] }
    })
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0
  const soon = () => showToast('Fitur ini segera hadir', 'info')

  const ReviewCard = ({ r }) => (
    <div className="card">
      <div className="row">
        <Avatar name={r.brand.name} color={r.brand.color} size={34} square />
        <div className="grow">
          <div className="bold small">{r.brand.name}</div>
          <div className="xs muted ellipsis">{r.quest.title}</div>
        </div>
        <Stars value={r.rating} size={12} />
      </div>
      {r.comment && (
        <p className="small ink2 mt8" style={{ lineHeight: 1.5, whiteSpace: 'pre-line' }}>
          "{r.comment}"
        </p>
      )}
      <div className="xs muted mt8">{tanggal(r.date)}</div>
    </div>
  )

  return (
    <div className="pb-nav">
      <div style={{ padding: '18px 16px 66px', borderBottom: '2px solid var(--line)', background: 'linear-gradient(rgba(255,255,255,.03) 1px, transparent 1px) 0 0/12px 12px, linear-gradient(90deg, rgba(255,255,255,.03) 1px, transparent 1px) 0 0/12px 12px, var(--surface)' }}>
        <div className="row between">
          <h1 className="h1">Profil</h1>
          <button className="icon-btn solid" onClick={() => showToast('Tautan profil reputasi publik disalin', 'info')} aria-label="Bagikan profil">
            <Share2 size={18} />
          </button>
        </div>
      </div>
      <div className="pad" style={{ marginTop: -50 }}>
        <div className="card center" style={{ boxShadow: 'var(--shadow)' }}>
          <div style={{ marginTop: -48, display: 'inline-block', borderRadius: '50%', border: '4px solid var(--surface)' }}>
            <Avatar name={player.name} color={player.color} size={80} />
          </div>
          <h2 className="h2 mt8 row" style={{ justifyContent: 'center', gap: 6 }}>
            {player.name}
            {title && <span title={title.name}>{title.emoji}</span>}
          </h2>
          {title && <div className="px xs text-teal mt4">{title.name.toUpperCase()}</div>}
          <div className="small muted bold row mt4" style={{ justifyContent: 'center', gap: 4 }}>
            <MapPin size={13} /> {player.city || 'Kota belum diatur'}
          </div>
          <div className="row mt12" style={{ justifyContent: 'center', gap: 6 }}>
            <Tier xp={player.xp} />
            <StatusBadge status={player.kyc?.status || 'belum'} label={player.kyc?.status === 'lolos' ? '✓ KYC' : undefined} />
          </div>
          <button className="mt16" style={{ width: '100%', textAlign: 'left' }} onClick={() => nav('/p/level')}>
            <div className="row between xs bold" style={{ marginBottom: 6 }}>
              <span className="muted px">{player.xp.toLocaleString('id-ID')} XP</span>
              <span className="text-teal">{next ? `${next.emoji} ${next.name} di ${next.min.toLocaleString('id-ID')}` : 'Level maksimal'}</span>
            </div>
            <ProgressBar value={player.xp - lvl.min} max={(next?.min || player.xp) - lvl.min || 1} variant="pixel teal" />
          </button>
          <div className="divider" />
          <div className="row" style={{ justifyContent: 'space-around' }}>
            <div>
              <div className="h2">{history.length}</div>
              <div className="xs muted bold">Quest lolos</div>
            </div>
            <div>
              <div className="h2 row gap4" style={{ justifyContent: 'center' }}>
                <Star size={16} fill="var(--primary)" color="var(--primary)" />
                {avg ? avg.toFixed(1) : '–'}
              </div>
              <div className="xs muted bold">{reviews.length} rating</div>
            </div>
            <div>
              <div className="h2">{player.reputation}</div>
              <div className="xs muted bold">Reputasi</div>
            </div>
          </div>
        </div>

        {/* Badge */}
        <div className="section-head">
          <h2>Badge</h2>
          <button className="link" onClick={() => nav('/p/level')}>
            Semua
          </button>
        </div>
        {(player.badges || []).length === 0 ? (
          <p className="small muted">Belum ada badge. Selesaikan quest untuk mendapatkannya!</p>
        ) : (
          <div className="row wrap" style={{ gap: 8 }}>
            {player.badges.map((id) => {
              const b = badgeById(id)
              return (
                <span key={id} className={`badge ${id === player.titleBadge ? 'teal' : 'neutral'}`} style={{ height: 32, fontSize: 12, padding: '0 10px' }}>
                  {b.emoji} {b.name}
                </span>
              )
            })}
          </div>
        )}

        {/* Riwayat */}
        <div className="section-head">
          <h2>Riwayat Quest</h2>
          <button className="link" onClick={() => nav('/p/quest')}>
            Semua
          </button>
        </div>
        <div className="menu-group">
          {history.length === 0 ? (
            <p className="small muted" style={{ padding: '14px 0' }}>
              Belum ada quest selesai.
            </p>
          ) : (
            history.slice(0, 3).map((p) => {
              const q = state.quests.find((x) => x.id === p.questId)
              return (
                <button key={p.id} className="list-item" onClick={() => nav(`/p/kerja/${p.id}`)}>
                  <span className="list-ic" style={{ background: 'var(--success-50)', color: 'var(--success)' }}>
                    <Trophy size={17} />
                  </span>
                  <span className="grow">
                    <span className="bold small ellipsis" style={{ display: 'block' }}>
                      {q.title}
                    </span>
                    <span className="xs muted">
                      {state.brands[q.brandId].name} · {tanggal(p.paidAt)}
                    </span>
                  </span>
                  <span className="xp">+{p.xpEarned}</span>
                </button>
              )
            })
          )}
        </div>

        {/* Ulasan */}
        {reviews.length > 0 && (
          <>
            <div className="section-head">
              <h2>Rating dari Brand</h2>
              <button className="link" onClick={() => setAllReviews(true)}>
                Lihat semua
              </button>
            </div>
            <ReviewCard r={reviews[0]} />
          </>
        )}

        {/* Referral */}
        <div className="section-head">
          <h2>Ajak Teman</h2>
        </div>
        <div className="card outline-teal">
          <div className="row">
            <span className="list-ic" style={{ background: 'var(--teal-50)', color: 'var(--teal)' }}>
              <Gift size={19} />
            </span>
            <div className="grow">
              <div className="bold small">Bonus XP untuk kamu & teman</div>
              <div className="xs muted">Diberikan setelah teman lolos KYC dan menyelesaikan quest pertama.</div>
            </div>
          </div>
          <div className="row mt12">
            <div className="grow file-row px" style={{ justifyContent: 'center', fontSize: 15, letterSpacing: '0.08em' }}>
              {player.referral?.code || '-'}
            </div>
            <button className="btn sm btn-teal" onClick={() => showToast('Kode referral disalin', 'info')}>
              <Copy size={14} /> Salin
            </button>
          </div>
          <div className="row between xs bold mt12">
            <span className="muted">
              {player.referral?.invited || 0} diundang · {player.referral?.qualified || 0} memenuhi syarat
            </span>
            <span className="text-teal">+{player.referral?.xpEarned || 0} XP didapat</span>
          </div>
        </div>

        {/* Notifikasi push */}
        <div className="section-head">
          <h2>Notifikasi Push</h2>
        </div>
        <div className="menu-group">
          {PUSH.map(([k, l]) => (
            <div key={k} className="list-item">
              <span className="grow small bold">{l}</span>
              <Toggle on={!!player.push?.[k]} onChange={() => dispatch({ type: 'TOGGLE_PUSH', playerId, key: k })} label={l} />
            </div>
          ))}
        </div>

        {/* Akun */}
        <div className="section-head">
          <h2>Akun</h2>
        </div>
        <div className="menu-group">
          <MenuItem icon={ShieldCheck} label="Verifikasi Identitas (KYC)" sub={player.kyc?.status === 'lolos' ? 'Terverifikasi' : 'Belum terverifikasi'} bg="var(--teal-50)" color="var(--teal)" onClick={() => nav('/p/kyc')} />
          <MenuItem icon={MapPin} label="Kota & Minat" sub={player.city || 'Belum diatur'} onClick={() => nav('/p/minat?from=profil')} />
          <MenuItem icon={Target} label="Target Keuangan" sub={fin.target?.name || 'Belum diatur'} bg="var(--primary-50)" color="var(--primary)" onClick={() => nav('/p/target')} />
          <MenuItem icon={CreditCard} label="Rekening & E-wallet" sub={(player.wallets || []).map((w) => w.label).join(', ') || 'Belum ada'} onClick={() => nav('/p/tarik')} />
          <MenuItem icon={Bell} label="Notifikasi" onClick={() => nav('/p/notifikasi')} />
          <MenuItem icon={HelpCircle} label="Pusat Bantuan" onClick={soon} />
        </div>

        <div className="section-head">
          <h2>Mode Demo</h2>
        </div>
        <div className="menu-group">
          <MenuItem
            icon={Repeat}
            label="Ganti ke Mode Brand"
            sub="Lihat aplikasi dari sisi brand"
            bg="var(--primary-50)"
            color="var(--primary)"
            onClick={() => {
              dispatch({ type: 'SWITCH_ROLE', role: 'brand' })
              nav('/b/beranda')
            }}
          />
          <MenuItem
            icon={ShieldCheck}
            label="Ganti ke Panel Admin"
            sub="Verifikasi, sengketa, anti-fraud"
            onClick={() => {
              dispatch({ type: 'SWITCH_ROLE', role: 'admin' })
              nav('/a/beranda')
            }}
          />
          <MenuItem
            icon={RefreshCw}
            label="Reset Data Demo"
            onClick={() => {
              dispatch({ type: 'RESET' })
              showToast('Data demo sudah direset')
            }}
          />
          <MenuItem
            icon={LogOut}
            label="Keluar"
            danger
            onClick={() => {
              dispatch({ type: 'LOGOUT' })
              nav('/peran', { replace: true })
            }}
          />
        </div>
        <p className="xs muted center mt20">
          XON v0.2 · Mockup · Total reward {rupiahSingkat(fin.totalIn)}
        </p>
      </div>

      <Sheet open={allReviews} onClose={() => setAllReviews(false)} title={`Rating dari brand · ${avg.toFixed(1)} ★`}>
        <div className="stack mt12">
          {reviews.map((r) => (
            <ReviewCard key={r.id} r={r} />
          ))}
        </div>
      </Sheet>
    </div>
  )
}
