import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Plus } from 'lucide-react'
import { RULES } from '../../data/mock'
import { useMe, usePlayerFinance, useStore } from '../../store/AppStore'
import { angka, rupiah } from '../../utils/format'
import { Screen } from '../../components/Layout'
import { Empty, Sheet, TopBar } from '../../components/ui'

export default function TarikSaldo() {
  const nav = useNavigate()
  const { dispatch, showToast } = useStore()
  const { player, playerId } = useMe()
  const { balance, withdrawnToday } = usePlayerFinance()
  const wallets = player.wallets || []
  const remainingToday = Math.max(0, RULES.dailyWithdrawLimit - withdrawnToday)
  const maxAmount = Math.min(balance, remainingToday)
  const [amount, setAmount] = useState(Math.min(maxAmount, 500000))
  const [method, setMethod] = useState(wallets[0]?.id)
  const [confirm, setConfirm] = useState(false)
  const m = wallets.find((x) => x.id === method)

  if (player.kyc?.status !== 'lolos')
    return (
      <Screen>
        <TopBar title="Tarik Saldo" />
        <Empty
          emoji="🪪"
          title="Verifikasi identitas dulu"
          text="Penarikan hanya untuk akun yang lolos KYC, ke rekening/e-wallet atas nama yang sama dengan KTP."
          action={
            <button className="btn btn-primary" onClick={() => nav('/p/kyc')}>
              Verifikasi Sekarang
            </button>
          }
        />
      </Screen>
    )

  const error =
    amount < RULES.minWithdraw ? `Minimal penarikan ${rupiah(RULES.minWithdraw)}` : amount > balance ? 'Jumlah melebihi saldo' : amount > remainingToday ? `Melebihi sisa batas harian (${rupiah(remainingToday)})` : ''

  const submit = () => {
    dispatch({ type: 'WITHDRAW', playerId, amount, bank: `${m.label} ${m.sub}` })
    nav('/sukses', {
      replace: true,
      state: {
        emoji: '💸',
        title: 'Penarikan diproses!',
        text: `${rupiah(amount)} dikirim ke ${m.label} ${m.sub} a.n. ${m.name}. Biasanya masuk dalam hitungan menit.`,
        primary: { label: 'Kembali ke Dompet', to: '/p/dompet' },
      },
    })
  }

  return (
    <Screen
      className="pb-cta"
      footer={
        <div className="cta-bar">
          <button className="btn btn-primary grow" disabled={!!error || !m} onClick={() => setConfirm(true)}>
            Tarik {rupiah(amount)}
          </button>
        </div>
      }
    >
      <TopBar title="Tarik Saldo" />
      <div className="pad">
        <div className="card">
          <div className="kv">
            <span>Saldo tersedia</span>
            <span>{rupiah(balance)}</span>
          </div>
          <div className="kv">
            <span>Sisa batas tarik hari ini</span>
            <span className="text-teal">{rupiah(remainingToday)}</span>
          </div>
        </div>

        <label className="field mt20">
          <span>Jumlah penarikan</span>
          <div className="input-wrap">
            <span className="prefix">Rp</span>
            <input className={`input with-prefix ${error ? 'error' : ''}`} style={{ fontSize: 22, fontWeight: 800, height: 60 }} inputMode="numeric" value={amount ? amount.toLocaleString('id-ID') : ''} onChange={(e) => setAmount(angka(e.target.value))} />
          </div>
          <div className={`hint ${error ? 'text-danger' : ''}`}>{error || 'Gratis biaya admin'}</div>
        </label>
        <div className="chips" style={{ marginTop: -4 }}>
          {[100000, 250000, 500000].map((v) => (
            <button key={v} className={`chip ${amount === v ? 'active' : ''}`} onClick={() => setAmount(v)}>
              {rupiah(v)}
            </button>
          ))}
          <button className={`chip ${amount === maxAmount ? 'active' : ''}`} onClick={() => setAmount(maxAmount)}>
            Maksimal
          </button>
        </div>

        <div className="small bold mt24 mb8">Tarik ke</div>
        <div className="stack">
          {wallets.map((x) => (
            <button key={x.id} className={`role-card ${method === x.id ? 'active' : ''}`} style={{ padding: 14 }} onClick={() => setMethod(x.id)}>
              <span style={{ fontSize: 24 }}>{x.em}</span>
              <span className="grow">
                <span className="bold" style={{ display: 'block' }}>
                  {x.label} <span className="muted small">{x.sub}</span>
                </span>
                <span className="xs text-success row gap4">
                  <Check size={12} strokeWidth={3} /> a.n. {x.name} · sesuai KTP
                </span>
              </span>
              <span className={`radio ${method === x.id ? 'on' : ''}`} />
            </button>
          ))}
          <button className="btn btn-soft block" onClick={() => showToast('Tambah rekening: nama pemilik akan dicek harus sama dengan KTP', 'info')}>
            <Plus size={17} /> Tambah rekening / e-wallet
          </button>
        </div>
      </div>

      <Sheet open={confirm} onClose={() => setConfirm(false)} title="Konfirmasi penarikan">
        {m && (
          <div className="card flat mt12">
            <div className="kv">
              <span>Jumlah</span>
              <span>{rupiah(amount)}</span>
            </div>
            <div className="kv">
              <span>Biaya admin</span>
              <span>Gratis</span>
            </div>
            <div className="kv">
              <span>Tujuan</span>
              <span>
                {m.label} {m.sub}
              </span>
            </div>
            <div className="kv">
              <span>Atas nama</span>
              <span>{m.name}</span>
            </div>
            <div className="divider" style={{ margin: '8px 0' }} />
            <div className="row between">
              <span className="bold">Diterima</span>
              <span className="h3 text-success">{rupiah(amount)}</span>
            </div>
          </div>
        )}
        <button className="btn btn-primary block mt16" onClick={submit}>
          Konfirmasi & Tarik
        </button>
      </Sheet>
    </Screen>
  )
}
