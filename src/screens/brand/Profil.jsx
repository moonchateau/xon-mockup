import { useNavigate } from 'react-router-dom'
import { BarChart3, Bell, Building2, HelpCircle, KeyRound, LogOut, MapPin, Package, RefreshCw, Repeat, ShieldCheck, Star, UserSearch, Users } from 'lucide-react'
import { packageById } from '../../data/mock'
import { useBrandSubmissions, useMe, useQuestHelpers, useStore } from '../../store/AppStore'
import { tanggal } from '../../utils/format'
import { Avatar, BrandName, ProgressBar, Stars, StatusBadge } from '../../components/ui'
import { MenuItem } from '../player/Profil'

export default function BrandProfil() {
  const nav = useNavigate()
  const { state, dispatch, showToast } = useStore()
  const { brand, brandId } = useMe()
  const subs = useBrandSubmissions()
  const { playerOf } = useQuestHelpers()
  const pkg = packageById(brand.package)
  const mine = state.quests.filter((q) => q.brandId === brandId)
  const hired = new Set(subs.map((p) => p.playerId)).size
  const ratings = subs.filter((p) => p.brandRating).sort((a, b) => new Date(b.brandRating.date || b.paidAt) - new Date(a.brandRating.date || a.paidAt))
  const avg = ratings.length ? ratings.reduce((s, p) => s + p.brandRating.rating, 0) / ratings.length : brand.rating
  const soon = () => showToast('Fitur ini segera hadir', 'info')

  return (
    <div className="pb-nav">
      <div style={{ padding: '18px 16px 66px', borderBottom: '2px solid var(--line)', background: `linear-gradient(160deg, ${brand.color}55, var(--surface) 70%)` }}>
        <h1 className="h1">Profil Brand</h1>
      </div>
      <div className="pad" style={{ marginTop: -50 }}>
        <div className="card center" style={{ boxShadow: 'var(--shadow)' }}>
          <div style={{ marginTop: -48, display: 'inline-block', borderRadius: 24, border: '4px solid var(--surface)' }}>
            <Avatar name={brand.name} color={brand.color} size={80} square />
          </div>
          <div className="mt8" style={{ display: 'flex', justifyContent: 'center' }}>
            <BrandName brand={brand} size="h3" />
          </div>
          <div className="small muted bold mt4">{brand.industry}</div>
          <div className="xs muted bold row mt4" style={{ justifyContent: 'center', gap: 4 }}>
            <MapPin size={12} /> {brand.city}
          </div>
          <div className="row mt12" style={{ justifyContent: 'center', gap: 6 }}>
            <StatusBadge status={brand.kyb?.status || 'belum'} label={brand.kyb?.status === 'lolos' ? '✓ Brand Terverifikasi' : undefined} />
            <span className="badge primary">
              <Package size={11} /> {pkg.name}
            </span>
          </div>
          {brand.bio && (
            <p className="small ink2 mt12" style={{ lineHeight: 1.55 }}>
              {brand.bio}
            </p>
          )}
          <div className="divider" />
          <div className="row" style={{ justifyContent: 'space-around' }}>
            <div>
              <div className="h2">{mine.length}</div>
              <div className="xs muted bold">Quest</div>
            </div>
            <div>
              <div className="h2">{hired}</div>
              <div className="xs muted bold">Player</div>
            </div>
            <div>
              <div className="h2 row gap4" style={{ justifyContent: 'center' }}>
                <Star size={16} fill="var(--primary)" color="var(--primary)" /> {avg ? avg.toFixed(1) : '–'}
              </div>
              <div className="xs muted bold">Rating</div>
            </div>
          </div>
        </div>

        {/* Reputasi */}
        <div className="section-head">
          <h2>Reputasi Brand</h2>
          <span className={`px ${brand.reputation === 0 ? 'text-danger' : 'text-teal'}`}>{brand.reputation}/100</span>
        </div>
        <div className="card">
          <ProgressBar value={brand.reputation} max={100} variant={brand.reputation < 30 ? 'danger' : 'teal'} />
          <p className="xs muted mt12" style={{ lineHeight: 1.5 }}>
            Rating dua arah: player menilai brand setelah quest selesai. Brand dengan rating buruk turun peringkat. Jika reputasi mencapai 0, brand mendapat label <b className="text-danger">BAD BRAND</b> dan reward minimal quest dinaikkan.
          </p>
          {brand.badBrand && (
            <div className="banner danger mt12">
              <span>⚠️</span>
              <div>Label BAD BRAND sedang aktif pada brand kamu.</div>
            </div>
          )}
        </div>

        {ratings.length > 0 && (
          <>
            <div className="section-head">
              <h2>Rating dari Player</h2>
            </div>
            <div className="stack">
              {ratings.slice(0, 3).map((p) => {
                const w = playerOf(p.playerId)
                const q = state.quests.find((x) => x.id === p.questId)
                return (
                  <div key={p.id} className="card">
                    <div className="row">
                      <Avatar name={w.name} color={w.color} size={34} />
                      <div className="grow" style={{ minWidth: 0 }}>
                        <div className="bold small">{w.name}</div>
                        <div className="xs muted ellipsis">{q.title}</div>
                      </div>
                      <Stars value={p.brandRating.rating} size={12} />
                    </div>
                    {p.brandRating.comment && <p className="small ink2 mt8">"{p.brandRating.comment}"</p>}
                    {p.brandRating.date && <div className="xs muted mt8">{tanggal(p.brandRating.date)}</div>}
                  </div>
                )
              })}
            </div>
          </>
        )}

        <div className="section-head">
          <h2>Akun Brand</h2>
        </div>
        <div className="menu-group">
          <MenuItem icon={ShieldCheck} label="Verifikasi Usaha (KYB)" sub={brand.kyb?.status === 'lolos' ? 'Brand Terverifikasi' : brand.kyb?.status === 'diproses' ? 'Sedang ditinjau admin' : 'Belum lengkap'} bg="var(--teal-50)" color="var(--teal)" onClick={() => nav('/b/kyb')} />
          <MenuItem icon={Package} label="Paket" sub={`${pkg.name} · ${pkg.filters.join(', ')}`} bg="var(--primary-50)" color="var(--primary)" onClick={() => nav('/b/paket')} />
          <MenuItem icon={BarChart3} label="Laporan" sub="Rekap hasil, biaya & bukti · ekspor PDF" onClick={() => nav('/b/laporan')} />
          <MenuItem icon={UserSearch} label="Cari & Undang Player" sub={pkg.invite ? 'Tersedia di paket kamu' : 'Paket Bisnis'} onClick={() => nav('/b/player')} />
          <MenuItem icon={KeyRound} label="Keamanan & 2FA" sub="Autentikasi 2 langkah aktif" onClick={soon} />
          <MenuItem icon={Users} label="Anggota Tim" onClick={soon} />
          <MenuItem icon={Building2} label="Informasi Brand" onClick={() => nav('/b/kyb')} />
          <MenuItem icon={Bell} label="Notifikasi" onClick={() => nav('/b/notifikasi')} />
          <MenuItem icon={HelpCircle} label="Pusat Bantuan" onClick={soon} />
        </div>

        <div className="section-head">
          <h2>Mode Demo</h2>
        </div>
        <div className="menu-group">
          <MenuItem
            icon={Repeat}
            label="Ganti ke Mode Player"
            bg="var(--primary-50)"
            color="var(--primary)"
            onClick={() => {
              dispatch({ type: 'SWITCH_ROLE', role: 'player' })
              nav('/p/beranda')
            }}
          />
          <MenuItem
            icon={ShieldCheck}
            label="Ganti ke Panel Admin"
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
        <p className="xs muted center mt20">XON untuk Brand v0.2 · Mockup</p>
      </div>
    </div>
  )
}
