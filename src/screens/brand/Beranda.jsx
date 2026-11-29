import { useNavigate } from 'react-router-dom'
import { BarChart3, Bell, ChevronRight, ClipboardCheck, Package, Plus, ShieldAlert, Sparkles, UserSearch, Users, Wallet, Zap } from 'lucide-react'
import { packageById } from '../../data/mock'
import { useBrandFinance, useBrandSubmissions, useMe, useStore, useUnread } from '../../store/AppStore'
import { labelSisaJam, rupiah, rupiahSingkat, sapaan, waktuLalu } from '../../utils/format'
import { Avatar, BrandName, StatusBadge } from '../../components/ui'
import QuestCard from '../../components/QuestCard'

export default function BrandBeranda() {
  const nav = useNavigate()
  const { state } = useStore()
  const { brand, brandId } = useMe()
  const fin = useBrandFinance()
  const subs = useBrandSubmissions()
  const unread = useUnread('brand')
  const verified = brand.kyb?.status === 'lolos'
  const pkg = packageById(brand.package)

  const mine = state.quests.filter((q) => q.brandId === brandId)
  const live = mine.filter((q) => ['aktif', 'ditinjau_admin'].includes(q.status))
  const pending = subs.filter((p) => p.status === 'ditinjau').sort((a, b) => new Date(a.autoApproveAt) - new Date(b.autoApproveAt))
  const working = subs.filter((p) => ['berjalan', 'ditinjau', 'ditolak', 'sengketa'].includes(p.status))
  const doneCount = subs.filter((p) => p.status === 'selesai').length
  const activity = state.notifs.filter((n) => n.role === 'brand' && n.to === brandId).slice(0, 4)

  const actions = [
    { icon: Plus, label: 'Buat Quest', to: '/b/buat', c: 'var(--primary)' },
    { icon: Sparkles, label: 'Template UMKM', to: '/b/buat?template=1', c: 'var(--teal)' },
    { icon: BarChart3, label: 'Laporan', to: '/b/laporan', c: 'var(--info)' },
    { icon: UserSearch, label: 'Cari Player', to: '/b/player', c: 'var(--success)' },
  ]

  return (
    <div className="pad pb-nav">
      <div className="row" style={{ padding: '12px 0 16px' }}>
        <Avatar name={brand.name} color={brand.color} size={44} square />
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="small muted bold">{sapaan()},</div>
          <BrandName brand={brand} size="h3" />
        </div>
        <button className="icon-btn solid" onClick={() => nav('/b/notifikasi')} aria-label="Notifikasi">
          <Bell size={20} />
          {unread > 0 && <span className="dot" />}
        </button>
      </div>

      {!verified && (
        <button className={`card tap row mb12 ${brand.kyb?.status === 'ditolak' ? 'outline-danger' : 'outline-primary'}`} onClick={() => nav('/b/kyb')}>
          <span className="list-ic" style={{ background: 'var(--primary-50)', color: 'var(--primary)' }}>
            <ShieldAlert size={20} />
          </span>
          <span className="grow">
            <b className="small" style={{ display: 'block' }}>
              {brand.kyb?.status === 'diproses' ? 'Verifikasi usaha sedang ditinjau admin' : brand.kyb?.status === 'ditolak' ? 'Verifikasi usaha ditolak' : 'Selesaikan verifikasi usaha (KYB)'}
            </b>
            <span className="xs ink2">Kamu baru bisa memasang quest setelah lolos KYB dan mendapat badge Brand Terverifikasi.</span>
          </span>
          <ChevronRight size={18} color="var(--muted)" />
        </button>
      )}
      {brand.badBrand && (
        <div className="banner danger mb12">
          <span>⚠️</span>
          <div>
            <b>Label BAD BRAND aktif.</b> Reputasimu 0 akibat rating buruk dari player. Peringkat quest turun dan reward minimal dinaikkan.
          </div>
        </div>
      )}

      <div className="hero">
        <div className="small muted-w bold">Saldo brand</div>
        <div className="row between mt4">
          <div className="xbold" style={{ fontSize: 28, letterSpacing: '-0.02em' }}>
            {rupiah(fin.balance)}
          </div>
          <button className="btn sm btn-primary" onClick={() => nav('/b/topup')}>
            <Plus size={15} /> Top Up
          </button>
        </div>
        <div className="row mt16" style={{ gap: 8 }}>
          <div className="glass grow">
            <div className="xs muted-w">🔒 Escrow terkunci</div>
            <div className="bold">{rupiahSingkat(fin.held)}</div>
          </div>
          <div className="glass grow">
            <div className="xs muted-w">Reward dibayarkan</div>
            <div className="bold">{rupiahSingkat(fin.paidOut)}</div>
          </div>
        </div>
      </div>

      {pending.length > 0 && (
        <button className="card tap mt12 row outline-primary" onClick={() => nav('/b/quest?tab=tinjau')}>
          <span className="list-ic" style={{ background: 'var(--warning-50)', color: 'var(--warning)' }}>
            <ClipboardCheck size={20} />
          </span>
          <span className="grow">
            <b className="small" style={{ display: 'block' }}>
              {pending.length} bukti menunggu review
            </b>
            <span className="xs ink2">Terdekat lolos otomatis {labelSisaJam(pending[0].autoApproveAt)} jika tidak direview</span>
          </span>
          <ChevronRight size={18} color="var(--muted)" />
        </button>
      )}

      <div className="stat-grid mt12">
        <button className="stat" onClick={() => nav('/b/paket')}>
          <div className="ic" style={{ background: 'var(--primary-50)', color: 'var(--primary)' }}>
            <Zap size={16} />
          </div>
          <div className="v">
            {fin.activeCount}
            <span className="muted" style={{ fontSize: 13 }}>
              /{fin.quota === Infinity ? '∞' : fin.quota}
            </span>
          </div>
          <div className="k">Quest tayang</div>
        </button>
        <div className="stat">
          <div className="ic" style={{ background: 'var(--info-50)', color: 'var(--info)' }}>
            <Users size={16} />
          </div>
          <div className="v">{working.length}</div>
          <div className="k">Player aktif</div>
        </div>
        <div className="stat">
          <div className="ic" style={{ background: 'var(--success-50)', color: 'var(--success)' }}>
            <Wallet size={16} />
          </div>
          <div className="v">{doneCount}</div>
          <div className="k">Bukti disetujui</div>
        </div>
      </div>

      <div className="card mt12" style={{ padding: 12 }}>
        <div className="row" style={{ justifyContent: 'space-around' }}>
          {actions.map((a) => (
            <button key={a.label} className="cat" onClick={() => nav(a.to)} style={{ flex: 1 }}>
              <span className="ic" style={{ width: 46, height: 46, color: a.c, background: 'var(--surface-2)' }}>
                <a.icon size={21} />
              </span>
              {a.label}
            </button>
          ))}
        </div>
      </div>

      <button className="card tap row mt12" onClick={() => nav('/b/paket')}>
        <Package size={18} color={pkg.color} />
        <span className="grow small">
          Paket <b>{pkg.name}</b> · filter: {pkg.filters.join(', ')}
        </span>
        <span className="link">Kelola</span>
      </button>

      <div className="section-head">
        <h2>Quest Tayang</h2>
        <button className="link" onClick={() => nav('/b/quest')}>
          Lihat semua
        </button>
      </div>
      {live.length === 0 ? (
        <div className="card center">
          <div style={{ fontSize: 40 }}>🚀</div>
          <div className="bold mt8">Belum ada quest</div>
          <p className="small muted mt4">{verified ? 'Buat quest pertamamu. Quest pertama ditinjau admin sebelum tayang.' : 'Selesaikan KYB untuk mulai memasang quest.'}</p>
          <button className="btn btn-primary mt12" onClick={() => nav(verified ? '/b/buat' : '/b/kyb')}>
            {verified ? 'Buat Quest' : 'Lihat Status KYB'}
          </button>
        </div>
      ) : (
        <div className="stack">
          {live.slice(0, 3).map((q) => {
            const pc = subs.filter((p) => p.questId === q.id && p.status === 'ditinjau').length
            return (
              <QuestCard
                key={q.id}
                quest={q}
                to={`/b/quest/${q.id}`}
                right={q.status === 'ditinjau_admin' ? <StatusBadge status="ditinjau_admin" /> : pc > 0 ? <span className="badge warning">{pc} perlu review</span> : <StatusBadge status="aktif" />}
              />
            )
          })}
        </div>
      )}

      {activity.length > 0 && (
        <>
          <div className="section-head">
            <h2>Aktivitas Terbaru</h2>
            <button className="link" onClick={() => nav('/b/notifikasi')}>
              Semua
            </button>
          </div>
          <div className="menu-group">
            {activity.map((n) => {
              const w = Object.values(state.players).find((x) => n.title.startsWith(x.name))
              return (
                <button key={n.id} className="list-item" onClick={() => n.link && nav(n.link)}>
                  {w ? <Avatar name={w.name} color={w.color} size={36} /> : <span className="list-ic" style={{ background: 'var(--surface-2)' }}>🔔</span>}
                  <span className="grow">
                    <span className="small bold clamp2">{n.title}</span>
                    <span className="xs muted ellipsis" style={{ display: 'block' }}>
                      {n.body}
                    </span>
                  </span>
                  <span className="xs muted" style={{ whiteSpace: 'nowrap' }}>
                    {waktuLalu(n.date)}
                  </span>
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
