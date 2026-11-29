import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, Plus } from 'lucide-react'
import { useBrandFinance, useBrandSubmissions, useQuestHelpers, useStore } from '../../store/AppStore'
import { rupiah, rupiahSingkat, tanggal } from '../../utils/format'
import { Avatar, Empty } from '../../components/ui'
import { TxRow } from '../player/Dompet'

const TYPE_LABEL = { topup: 'Top up', escrow: 'Escrow terkunci', fee: 'Biaya layanan', refund: 'Pengembalian escrow', paket: 'Paket' }

export default function BrandDompet() {
  const nav = useNavigate()
  const { state, showToast } = useStore()
  const fin = useBrandFinance()
  const subs = useBrandSubmissions()
  const { playerOf } = useQuestHelpers()
  const [tab, setTab] = useState('mutasi')
  const payouts = subs
    .filter((p) => p.status === 'selesai')
    .map((p) => ({ ...p, quest: state.quests.find((q) => q.id === p.questId), player: playerOf(p.playerId) }))
    .sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt))

  return (
    <div className="pad pb-nav">
      <div className="row between" style={{ padding: '14px 0 14px' }}>
        <h1 className="h1">Dompet Brand</h1>
        <button className="icon-btn solid" onClick={() => showToast('Laporan keuangan PDF diunduh (simulasi)', 'info')} aria-label="Unduh laporan">
          <FileText size={19} />
        </button>
      </div>

      <div className="hero">
        <div className="small muted-w bold">Saldo tersedia</div>
        <div className="xbold mt4" style={{ fontSize: 30, letterSpacing: '-0.02em' }}>
          {rupiah(fin.balance)}
        </div>
        <button className="btn sm btn-primary mt16" onClick={() => nav('/b/topup')}>
          <Plus size={16} /> Top Up (Transfer / VA / E-wallet)
        </button>
      </div>

      <div className="info-grid mt12">
        <div className="info-tile">
          <div className="k">🔒 Escrow terkunci</div>
          <div className="v">{rupiahSingkat(fin.held)}</div>
          <div className="xs muted mt4">Untuk slot quest yang tayang</div>
        </div>
        <div className="info-tile">
          <div className="k">✅ Reward dibayarkan</div>
          <div className="v">{rupiahSingkat(fin.paidOut)}</div>
          <div className="xs muted mt4">{payouts.length} pembayaran otomatis</div>
        </div>
      </div>
      <div className="banner teal mt12">
        <span>🏦</span>
        <div>Dana dikelola mitra pembayaran berlisensi. Escrow dikunci per quest; reward otomatis dibayar saat bukti disetujui. Semua mutasi tercatat di ledger.</div>
      </div>

      <div className="tabs mt20 mb12">
        <button className={`tab ${tab === 'mutasi' ? 'active' : ''}`} onClick={() => setTab('mutasi')}>
          Mutasi Saldo
        </button>
        <button className={`tab ${tab === 'bayar' ? 'active' : ''}`} onClick={() => setTab('bayar')}>
          Reward ke Player
        </button>
      </div>

      {tab === 'mutasi' ? (
        fin.tx.length === 0 ? (
          <Empty emoji="🧾" title="Belum ada mutasi" text="Top up saldo untuk mulai mendanai quest." />
        ) : (
          <div className="menu-group">
            {fin.tx.map((t) => (
              <TxRow key={t.id} tx={{ ...t, type: t.amount > 0 ? 'in' : 'out', sub: TYPE_LABEL[t.type] }} />
            ))}
          </div>
        )
      ) : payouts.length === 0 ? (
        <Empty emoji="💸" title="Belum ada pembayaran" />
      ) : (
        <div className="menu-group">
          {payouts.map((p) => (
            <button key={p.id} className="list-item" onClick={() => nav(`/b/tinjau/${p.id}`)}>
              <Avatar name={p.player.name} color={p.player.color} size={40} />
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="bold small">{p.player.name}</div>
                <div className="xs muted ellipsis">
                  {p.quest.title} · {tanggal(p.paidAt)}
                  {p.autoApproved ? ' · otomatis' : ''}
                </div>
              </div>
              <span className="bold small">{rupiah(p.quest.reward)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
