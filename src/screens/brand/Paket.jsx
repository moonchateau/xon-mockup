import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, X } from 'lucide-react'
import { KYB_TIERS, PACKAGES, kybScore, packageById } from '../../data/mock'
import { useBrandFinance, useMe, useStore } from '../../store/AppStore'
import { rupiah } from '../../utils/format'
import { Screen } from '../../components/Layout'
import { ProgressBar, Sheet, TopBar } from '../../components/ui'

export default function Paket() {
  const nav = useNavigate()
  const { brand, brandId } = useMe()
  const { dispatch, showToast } = useStore()
  const fin = useBrandFinance()
  const [target, setTarget] = useState(null)

  const cur = packageById(brand.package)
  const curIdx = PACKAGES.findIndex((p) => p.id === cur.id)
  const tier = [...KYB_TIERS].reverse().find((t) => kybScore(brand) >= t.min)
  const kybLimit = tier ? tier.limit : 0
  const enough = target ? fin.balance >= target.price : true

  const confirm = () => {
    dispatch({ type: 'SET_PACKAGE', brandId, package: target.id })
    showToast(`Paket ${target.name} aktif`)
    setTarget(null)
  }

  return (
    <Screen>
      <TopBar title="Paket Brand" />
      <div className="pad" style={{ paddingTop: 8, paddingBottom: 24 }}>
        <div className="hero">
          <div className="xs muted-w bold">Paket kamu saat ini</div>
          <h1 className="h1 mt4">{cur.name}</h1>
          <div className="row between mt16 xs bold">
            <span>Quest aktif terpakai</span>
            <span>{fin.activeCount}/{fin.quota}</span>
          </div>
          <div className="mt8"><ProgressBar value={fin.activeCount} max={fin.quota || 1} variant={fin.activeCount >= fin.quota ? 'danger' : 'teal'} /></div>
          <p className="xs muted-w mt12" style={{ lineHeight: 1.5 }}>
            Kuota efektif = yang terkecil antara kuota paket ({cur.activeQuota}) dan batas tingkat KYB ({kybLimit === Infinity ? 'tanpa batas' : kybLimit}).
          </p>
        </div>

        <div className="stack mt16">
          {PACKAGES.map((p, i) => {
            const isCur = p.id === cur.id
            return (
              <div key={p.id} className={`card ${isCur ? 'outline-primary' : ''}`}>
                <div className="row between">
                  <div className="row">
                    <span style={{ width: 10, height: 10, borderRadius: 3, background: p.color }} />
                    <span className="h3">{p.name}</span>
                    {isCur && <span className="badge primary">Paket aktif</span>}
                  </div>
                  <div className="right" style={{ textAlign: 'right' }}>
                    <div className="px" style={{ fontSize: 15 }}>{p.price ? rupiah(p.price) : 'Gratis'}</div>
                    {p.price > 0 && <div className="xs muted">/ bulan</div>}
                  </div>
                </div>
                <div className="divider" />
                <div className="kv"><span>Kuota quest aktif</span><span>{p.activeQuota} quest</span></div>
                <div className="kv"><span>Durasi posting</span><span>{p.durationDays} hari</span></div>
                <div className="kv"><span>Filter pemain</span><span>{p.filters.join(', ')}</span></div>
                <div className="kv">
                  <span>Undang player langsung</span>
                  <span>{p.invite ? <Check size={16} color="var(--success)" /> : <X size={16} color="var(--muted)" />}</span>
                </div>
                {!isCur && (
                  <button className={`btn block mt12 ${i > curIdx ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTarget(p)}>
                    {i > curIdx ? `Upgrade ke ${p.name}` : `Turun ke ${p.name}`}
                  </button>
                )}
              </div>
            )
          })}
        </div>
        <p className="xs muted center mt16" style={{ lineHeight: 1.5 }}>Biaya paket dipotong dari saldo dompet brand dan berlaku 1 bulan.</p>
      </div>

      <Sheet open={!!target} onClose={() => setTarget(null)} title={target ? `Ganti ke paket ${target.name}?` : ''}>
        {target && (
          <>
            <div className="card flat mb12">
              <div className="kv"><span>Biaya</span><span>{target.price ? rupiah(target.price) : 'Gratis'}</span></div>
              <div className="kv"><span>Saldo dompet</span><span>{rupiah(fin.balance)}</span></div>
              <div className="kv"><span>Kuota quest aktif</span><span>{target.activeQuota}</span></div>
            </div>
            {PACKAGES.findIndex((p) => p.id === target.id) < curIdx && fin.activeCount > Math.min(target.activeQuota, kybLimit) && (
              <div className="banner warning mb12"><span>Quest aktif kamu melebihi kuota baru. Quest berjalan tetap lanjut, tapi kamu tidak bisa memasang quest baru sampai di bawah kuota.</span></div>
            )}
            {!enough && <div className="banner danger mb12"><span>Saldo tidak cukup. Top up minimal {rupiah(target.price - fin.balance)} dulu.</span></div>}
            {enough ? (
              <button className="btn btn-primary block" onClick={confirm}>Konfirmasi</button>
            ) : (
              <button className="btn btn-primary block" onClick={() => nav('/b/topup')}>Top Up Saldo</button>
            )}
            <button className="btn btn-ghost block mt8" onClick={() => setTarget(null)}>Batal</button>
          </>
        )}
      </Sheet>
    </Screen>
  )
}
