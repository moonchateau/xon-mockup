import { useMemo, useState } from 'react'
import { Landmark } from 'lucide-react'
import { PACKAGES } from '../../data/mock'
import { useAdminStats, useStore } from '../../store/AppStore'
import { rupiah, rupiahSingkat, tanggalJam, waktuLalu } from '../../utils/format'
import { Avatar, Empty, StatusBadge } from '../../components/ui'

const TX_LABEL = { topup: 'Top up brand', escrow: 'Escrow quest', fee: 'Biaya layanan', paket: 'Paket brand', refund: 'Refund escrow' }

export default function Keuangan() {
  const { state } = useStore()
  const st = useAdminStats()
  const [tab, setTab] = useState('mutasi')

  const ledger = useMemo(() => {
    const brandRows = state.brandTx.map((t) => ({ id: t.id, who: state.brands[t.brandId]?.name || 'Brand', type: TX_LABEL[t.type] || t.type, label: t.label, amount: t.amount, date: t.date }))
    const payRows = st.payouts.map((p) => {
      const q = state.quests.find((x) => x.id === p.questId)
      return { id: 'pay-' + p.id, who: state.players[p.playerId]?.name || 'Player', type: 'Reward → player', label: q?.title || '', amount: -(q?.reward || 0), date: p.paidAt }
    })
    const wdRows = state.withdrawals.map((w) => ({ id: w.id, who: state.players[w.playerId]?.name || 'Player', type: 'Tarik dana player', label: w.bank, amount: -w.amount, date: w.date }))
    return [...brandRows, ...payRows, ...wdRows].sort((a, b) => new Date(b.date) - new Date(a.date))
  }, [state.brandTx, state.brands, state.players, state.quests, state.withdrawals, st.payouts])

  const tabs = [
    ['mutasi', 'Mutasi'],
    ['curiga', 'Mencurigakan', st.suspicious.length],
    ['paket', 'Paket brand'],
  ]

  return (
    <div className="pad pb-nav">
      <div style={{ padding: '14px 0 14px' }}>
        <h1 className="h1">Keuangan</h1>
        <p className="small muted mt4">Escrow, payout, dan pendapatan XON.</p>
      </div>

      <div className="stat-grid two">
        <div className="stat"><div className="v">{rupiahSingkat(st.escrowHeld)}</div><div className="k">Escrow ditahan</div></div>
        <div className="stat"><div className="v">{rupiahSingkat(st.payoutTotal)}</div><div className="k">Payout ke player</div></div>
        <div className="stat"><div className="v">{rupiahSingkat(st.feeRevenue)}</div><div className="k">Biaya layanan</div></div>
        <div className="stat"><div className="v">{rupiahSingkat(st.packageRevenue)}</div><div className="k">Pendapatan paket</div></div>
      </div>
      <div className="banner teal mt12">
        <Landmark size={18} style={{ flexShrink: 0 }} />
        <div>Dana ditahan di mitra pembayaran berlisensi. Setiap mutasi tercatat di ledger.</div>
      </div>

      <div className="tabs mt16 mb16">
        {tabs.map(([id, label, n]) => (
          <button key={id} className={`tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)} style={{ flex: 1 }}>
            {label} {n > 0 && <span className="count">{n}</span>}
          </button>
        ))}
      </div>

      {tab === 'mutasi' && (
        <div className="menu-group">
          {ledger.map((t) => (
            <div key={t.id} className="list-item">
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="bold small ellipsis">{t.who} · {t.type}</div>
                <div className="xs muted ellipsis">{t.label}</div>
                <div className="xs muted">{tanggalJam(t.date)}</div>
              </div>
              <span className={`bold small ${t.amount >= 0 ? 'text-success' : 'text-danger'}`}>{t.amount >= 0 ? '+' : '−'}{rupiah(Math.abs(t.amount))}</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'curiga' && (
        <div className="stack-sm">
          {st.suspicious.length === 0 && <Empty emoji="🛡️" title="Tidak ada transaksi mencurigakan" />}
          {st.suspicious.map((w) => {
            const pl = state.players[w.playerId]
            return (
              <div key={w.id} className="card">
                <div className="row">
                  <Avatar name={pl?.name} color={pl?.color} size={40} />
                  <div className="grow" style={{ minWidth: 0 }}>
                    <div className="bold small">{pl?.name}</div>
                    <div className="xs muted">{w.bank} · {waktuLalu(w.date)}</div>
                  </div>
                  <StatusBadge status={w.status} label={w.status === 'ditahan' ? 'Ditahan' : 'Berhasil'} />
                </div>
                <div className="row between mt8">
                  <span className="bold">{rupiah(w.amount)}</span>
                  <span className="badge warning">{w.suspicious}</span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {tab === 'paket' && (
        <div className="stack">
          {PACKAGES.map((pkg) => {
            const brands = Object.values(state.brands).filter((b) => (b.package || 'starter') === pkg.id)
            return (
              <div key={pkg.id} className="card">
                <div className="row between">
                  <span className="h3">{pkg.name}</span>
                  <span className="badge neutral">{brands.length} brand</span>
                </div>
                <div className="xs muted mt4">{pkg.price ? `${rupiah(pkg.price)}/bulan` : 'Gratis'} · maks. {pkg.activeQuota} quest aktif</div>
                <div className="divider" />
                {brands.length === 0 && <div className="small muted">Belum ada brand.</div>}
                {brands.map((b) => (
                  <div key={b.id} className="row" style={{ padding: '5px 0' }}>
                    <Avatar name={b.name} color={b.color} size={28} square />
                    <span className="small grow ellipsis">{b.name}</span>
                    <StatusBadge status={b.kyb?.status} />
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
