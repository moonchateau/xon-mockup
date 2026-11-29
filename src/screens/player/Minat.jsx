import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Check } from 'lucide-react'
import { CITIES, KATEGORI } from '../../data/mock'
import { useMe, useStore } from '../../store/AppStore'
import { Screen } from '../../components/Layout'
import { TopBar } from '../../components/ui'

export default function Minat() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const fromProfile = params.get('from') === 'profil'
  const { dispatch, showToast } = useStore()
  const { player, playerId } = useMe()
  const [city, setCity] = useState(player.city || '')
  const [interests, setInterests] = useState(player.interests || [])
  const toggle = (id) => setInterests(interests.includes(id) ? interests.filter((x) => x !== id) : [...interests, id])

  const save = () => {
    dispatch({ type: 'SET_PROFILE', playerId, data: { city, interests } })
    if (fromProfile) {
      showToast('Kota & minat disimpan')
      nav('/p/profil', { replace: true })
    } else nav('/p/kyc', { replace: true })
  }

  return (
    <Screen
      className="pb-cta"
      footer={
        <div className="cta-bar">
          <button className="btn btn-primary grow" disabled={!city || interests.length === 0} onClick={save}>
            {fromProfile ? 'Simpan' : 'Lanjut ke Verifikasi Identitas'}
          </button>
        </div>
      }
    >
      <TopBar title={fromProfile ? 'Kota & Minat' : ''} back={fromProfile} />
      <div className="pad">
        {!fromProfile && (
          <>
            <div className="steps mb16">
              <i className="on" />
              <i />
              <i />
            </div>
            <h1 className="h1">Atur feed kamu</h1>
            <p className="ink2 mt8" style={{ lineHeight: 1.55 }}>
              Pilih kota dan minat supaya XON menampilkan quest yang paling cocok di sekitarmu.
            </p>
          </>
        )}

        <div className="section-head">
          <h2>📍 Kota</h2>
        </div>
        <div className="row wrap" style={{ gap: 8 }}>
          {CITIES.map((c) => (
            <button key={c} className={`chip ${city === c ? 'active' : ''}`} onClick={() => setCity(c)}>
              {c}
            </button>
          ))}
        </div>

        <div className="section-head">
          <h2>🎯 Minat</h2>
          <span className="xs muted bold">{interests.length} dipilih</span>
        </div>
        <div className="select-grid">
          {KATEGORI.map((k) => {
            const on = interests.includes(k.id)
            return (
              <button key={k.id} className={`select-tile ${on ? 'active' : ''}`} onClick={() => toggle(k.id)}>
                <span style={{ fontSize: 22 }}>{k.emoji}</span>
                <span className="grow">{k.label}</span>
                {on && <Check size={16} strokeWidth={3} />}
              </button>
            )
          })}
        </div>
      </div>
    </Screen>
  )
}
