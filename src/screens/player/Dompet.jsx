import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Clock, ShieldAlert, TrendingUp, Trophy } from 'lucide-react'
import { RULES } from '../../data/mock'
import { useMe, usePlayerFinance, useStore } from '../../store/AppStore'
import { labelSisaJam, rupiah, rupiahSingkat, tanggal } from '../../utils/format'
import { Empty, ProgressBar, StatusBadge } from '../../components/ui'

export function TxRow({ tx }) {
  const isIn = tx.type === 'in' || tx.amount > 0
  return (
    <div className="list-item">
      <span className="list-ic" style={{ background: isIn ? 'var(--success-50)' : 'var(--danger-50)', color: isIn ? 'var(--success)' : 'var(--danger)' }}>
        {isIn ? <ArrowDownLeft size={19} /> : <ArrowUpRight size={19} />}
      </span>
      <div className="grow">
        <div className="bold small ellipsis">{tx.label}</div>
        <div className="xs muted mt4">
          {tx.sub ? tx.sub + ' · ' : ''}
          {tanggal(tx.date)}
        </div>
      </div>
      <span className={`bold small ${isIn ? 'text-success' : ''}`} style={{ whiteSpace: 'nowrap' }}>
        {isIn ? '+' : '−'}
        {rupiah(Math.abs(tx.amount))}
      </span>
    </div>
  )
}

export default function Dompet() {
  const nav = useNavigate()
  const { state } = useStore()
  const { player } = useMe()
  const fin = usePlayerFinance()
  const [tab, setTab] = useState('riwayat')
  const [filter, setFilter] = useState('semua')
  const done = state.participations.filter((p) => p.playerId === player.id && p.status === 'selesai').length
  const tx = fin.tx.filter((x) => filter === 'semua' || x.type === filter)
  const kycOk = player.kyc?.status === 'lolos'
  const t = fin.target

  return (
    <div className="pad pb-nav">
      <div style={{ padding: '14px 0 14px' }}>
        <h1 className="h1">Dompet</h1>
      </div>

      <div className="hero">
        <div className="small muted-w bold">Saldo tersedia</div>
        <div className="xbold mt4" style={{ fontSize: 30, letterSpacing: '-0.02em' }}>
          {rupiah(fin.balance)}
        </div>
        <div className="row mt16" style={{ gap: 8 }}>
          <button className="btn sm btn-primary grow" onClick={() => nav(kycOk ? '/p/tarik' : '/p/kyc')}>
            <ArrowUpRight size={16} /> Tarik ke e-wallet/bank
          </button>
          <button className="btn sm btn-ghost" onClick={() => nav('/p/target')}>
            🎯 Target
          </button>
        </div>
        <div className="xs muted-w mt12">
          Minimum tarik {rupiah(RULES.minWithdraw)} · batas harian {rupiahSingkat(RULES.dailyWithdrawLimit)}
        </div>
      </div>

      {!kycOk && (
        <button className="card tap row mt12 outline-primary" onClick={() => nav('/p/kyc')}>
          <ShieldAlert size={20} color="var(--primary)" />
          <span className="grow small">
            <b>Tarik dana butuh verifikasi identitas.</b> Rekening/e-wallet harus atas nama yang sama dengan KTP.
          </span>
          <ChevronRight size={18} color="var(--muted)" />
        </button>
      )}

      <div className="stat-grid mt12">
        <div className="stat">
          <div className="ic" style={{ background: 'var(--success-50)', color: 'var(--success)' }}>
            <TrendingUp size={16} />
          </div>
          <div className="v" style={{ fontSize: 15 }}>
            {rupiahSingkat(fin.totalIn)}
          </div>
          <div className="k">Total reward</div>
        </div>
        <div className="stat">
          <div className="ic" style={{ background: 'var(--warning-50)', color: 'var(--warning)' }}>
            <Clock size={16} />
          </div>
          <div className="v" style={{ fontSize: 15 }}>
            {rupiahSingkat(fin.pending)}
          </div>
          <div className="k">Pending</div>
        </div>
        <div className="stat">
          <div className="ic" style={{ background: 'var(--primary-50)', color: 'var(--primary)' }}>
            <Trophy size={16} />
          </div>
          <div className="v" style={{ fontSize: 15 }}>
            {done}
          </div>
          <div className="k">Quest selesai</div>
        </div>
      </div>

      {t && (
        <button className="card tap mt12" onClick={() => nav('/p/target')}>
          <div className="row">
            <span style={{ fontSize: 26 }}>{t.emoji}</span>
            <div className="grow">
              <div className="row between">
                <span className="bold small">{t.name}</span>
                <span className="xs bold text-primary">{Math.min(100, Math.round((fin.targetSaved / t.amount) * 100))}%</span>
              </div>
              <div className="mt8">
                <ProgressBar value={fin.targetSaved} max={t.amount} thin />
              </div>
            </div>
            <ChevronRight size={18} color="var(--muted)" />
          </div>
        </button>
      )}

      <div className="tabs mt20 mb12">
        <button className={`tab ${tab === 'riwayat' ? 'active' : ''}`} onClick={() => setTab('riwayat')}>
          Riwayat
        </button>
        <button className={`tab ${tab === 'pending' ? 'active' : ''}`} onClick={() => setTab('pending')}>
          Status Pending {fin.pendingList.length > 0 && <span className="count">{fin.pendingList.length}</span>}
        </button>
      </div>

      {tab === 'riwayat' ? (
        <>
          <div className="chips mb12">
            {[
              ['semua', 'Semua'],
              ['in', 'Reward masuk'],
              ['out', 'Penarikan'],
            ].map(([id, l]) => (
              <button key={id} className={`chip ${filter === id ? 'active' : ''}`} onClick={() => setFilter(id)}>
                {l}
              </button>
            ))}
          </div>
          <div className="menu-group">{tx.length === 0 ? <Empty emoji="🧾" title="Belum ada transaksi" /> : tx.map((x) => <TxRow key={x.id} tx={x} />)}</div>
        </>
      ) : fin.pendingList.length === 0 ? (
        <Empty emoji="✨" title="Tidak ada reward pending" />
      ) : (
        <div className="menu-group">
          {fin.pendingList.map(({ p, q }) => (
            <button key={p.id} className="list-item" onClick={() => nav(`/p/kerja/${p.id}`)}>
              <span className="list-ic" style={{ background: 'var(--warning-50)', color: 'var(--warning)' }}>
                <Clock size={18} />
              </span>
              <span className="grow">
                <span className="bold small ellipsis" style={{ display: 'block' }}>
                  {q.title}
                </span>
                <span className="xs muted">{p.status === 'ditinjau' ? `Auto-lolos ${labelSisaJam(p.autoApproveAt)}` : p.status === 'berjalan' ? 'Belum kirim bukti' : p.status === 'sengketa' ? 'Menunggu keputusan admin' : 'Perlu kirim ulang'}</span>
              </span>
              <span className="col" style={{ alignItems: 'flex-end' }}>
                <span className="bold small">{rupiah(q.reward)}</span>
                <StatusBadge status={p.status} />
              </span>
            </button>
          ))}
        </div>
      )}
      <p className="xs muted center mt16">💳 Dana reward dikelola mitra pembayaran berlisensi. Semua mutasi tercatat.</p>
    </div>
  )
}
