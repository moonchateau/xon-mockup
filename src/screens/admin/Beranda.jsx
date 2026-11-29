import { useNavigate } from 'react-router-dom'
import { Bell, ChevronRight, Flag, Gavel, Landmark, LogOut, Menu, Repeat, Scale, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react'
import { packageById } from '../../data/mock'
import { useAdminStats, useStore, useUnread } from '../../store/AppStore'
import { labelSisaJam, rupiahSingkat, sisaJam, tanggalJam } from '../../utils/format'
import { Logo } from '../../components/ui'

export default function Beranda() {
  const nav = useNavigate()
  const { state, dispatch } = useStore()
  const st = useAdminStats()
  const unread = useUnread('admin')

  const nearest = [...st.openDisputes].sort((a, b) => new Date(a.slaDue) - new Date(b.slaDue))[0]
  const urgent = nearest && sisaJam(nearest.slaDue) < 6

  const queues = [
    { to: '/a/verifikasi', icon: ShieldCheck, color: 'var(--teal)', n: st.kybQueue.length, label: 'KYB brand menunggu', sub: 'Dokumen usaha & kepemilikan merek' },
    { to: '/a/verifikasi', icon: Sparkles, color: 'var(--primary)', n: st.questQueue.length, label: 'Quest pertama menunggu', sub: 'Ditinjau sebelum tayang' },
    { to: '/a/sengketa', icon: Gavel, color: urgent ? 'var(--danger)' : 'var(--warning)', n: st.openDisputes.length, label: 'Sengketa terbuka', sub: nearest ? `SLA terdekat: ${labelSisaJam(nearest.slaDue)}` : 'Tidak ada sengketa', alert: urgent },
    { to: '/a/moderasi', icon: ShieldAlert, color: 'var(--danger)', n: st.openFlags.length, label: 'Flag anti-fraud', sub: 'Lokasi palsu, multi-akun, foto duplikat' },
    { to: '/a/moderasi', icon: Flag, color: 'var(--warning)', n: st.reportedQuests.length, label: 'Quest dilaporkan', sub: `${st.openReports.length} laporan terbuka` },
    { to: '/a/moderasi', icon: Scale, color: 'var(--info)', n: st.appeals.length, label: 'Banding menunggu', sub: 'Pemblokiran akun yang diajukan ulang' },
  ]

  const byPackage = ['starter', 'pro', 'bisnis'].map((id) => ({ pkg: packageById(id), n: Object.values(state.brands).filter((b) => b.package === id).length }))

  return (
    <div className="pad pb-nav">
      <div className="row between" style={{ padding: '14px 0 6px' }}>
        <div>
          <Logo size={24} />
          <div className="small muted bold mt4">Panel Admin</div>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button className="icon-btn solid" onClick={() => nav('/a/notifikasi')} aria-label="Notifikasi">
            <Bell size={20} />
            {unread > 0 && <span className="dot" />}
          </button>
          <button className="icon-btn solid" onClick={() => nav('/a/audit')} aria-label="Audit log">
            <Menu size={20} />
          </button>
        </div>
      </div>

      <div className="section-head" style={{ marginTop: 14 }}>
        <h2>Antrean kerja</h2>
        <span className="small muted">{queues.reduce((s, x) => s + x.n, 0)} item</span>
      </div>
      <div className="stack-sm">
        {queues.map((x) => (
          <button key={x.label} className={`card tap row ${x.alert ? 'outline-danger' : ''}`} onClick={() => nav(x.to)}>
            <div className="list-ic" style={{ background: 'var(--surface-3)', color: x.color }}>
              <x.icon size={20} />
            </div>
            <div className="grow">
              <div className="bold small">{x.label}</div>
              <div className={`xs ${x.alert ? 'text-danger bold' : 'muted'}`}>{x.sub}</div>
            </div>
            <span className={`badge ${x.n ? (x.alert ? 'danger' : 'primary') : 'neutral'}`}>{x.n}</span>
            <ChevronRight size={18} color="var(--muted)" />
          </button>
        ))}
      </div>

      <div className="section-head">
        <h2>Ringkasan keuangan</h2>
        <button className="small text-teal bold" onClick={() => nav('/a/keuangan')}>Detail</button>
      </div>
      <div className="stat-grid two">
        <div className="stat">
          <div className="v">{rupiahSingkat(st.escrowHeld)}</div>
          <div className="k">Escrow ditahan</div>
        </div>
        <div className="stat">
          <div className="v">{rupiahSingkat(st.payoutTotal)}</div>
          <div className="k">Total payout player</div>
        </div>
        <div className="stat">
          <div className="v">{rupiahSingkat(st.feeRevenue)}</div>
          <div className="k">Pendapatan biaya layanan</div>
        </div>
        <div className="stat">
          <div className="v">{rupiahSingkat(st.packageRevenue)}</div>
          <div className="k">Pendapatan paket</div>
        </div>
      </div>
      <div className="card flat mt8 row between small">
        <span className="muted bold row gap6"><Landmark size={15} /> Brand per paket</span>
        <span className="bold">{byPackage.map((x) => `${x.pkg.name} ${x.n}`).join(' · ')}</span>
      </div>

      <div className="section-head">
        <h2>Audit terbaru</h2>
        <button className="small text-teal bold" onClick={() => nav('/a/audit')}>Lihat semua</button>
      </div>
      <div className="card">
        <div className="timeline">
          {state.adminLog.slice(0, 4).map((l, i) => (
            <div key={l.id} className={`tl-item ${i === 0 ? 'now' : 'done'}`}>
              <div className="t">{l.action}</div>
              <div className="d">{l.target} · {tanggalJam(l.date)}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="stack-sm mt24">
        <button className="btn btn-soft block" onClick={() => { dispatch({ type: 'SWITCH_ROLE', role: 'player' }); nav('/p/beranda') }}>
          <Repeat size={16} /> Ganti peran (demo): Player
        </button>
        <button className="btn btn-soft-teal block" onClick={() => { dispatch({ type: 'SWITCH_ROLE', role: 'brand' }); nav('/b/beranda') }}>
          <Repeat size={16} /> Ganti peran (demo): Brand
        </button>
        <button className="btn btn-danger-soft block" onClick={() => { dispatch({ type: 'LOGOUT' }); nav('/peran') }}>
          <LogOut size={16} /> Keluar
        </button>
      </div>
    </div>
  )
}
