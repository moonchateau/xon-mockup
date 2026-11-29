import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { KeyRound, ShieldCheck, Smartphone } from 'lucide-react'
import { DEMO_BRAND, DEMO_PLAYER } from '../../data/mock'
import { useStore } from '../../store/AppStore'
import { HOME_OF } from '../../components/Layout'
import { TopBar } from '../../components/ui'
import { uid } from '../../utils/format'

const META = {
  player: { badge: '🎮 Player', cls: 'primary' },
  brand: { badge: '🏢 Brand', cls: 'teal' },
  admin: { badge: '🛡️ Admin XON', cls: 'danger' },
}

function CodeInput({ value, onChange, hint }) {
  return (
    <>
      <input
        className="input center"
        autoFocus
        maxLength={6}
        inputMode="numeric"
        placeholder="••••••"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
        style={{ fontSize: 26, letterSpacing: '0.5em', fontWeight: 800, height: 62 }}
      />
      <p className="xs muted center mt8">{hint || 'Demo: masukkan 6 digit angka apa saja'}</p>
    </>
  )
}

export default function Masuk() {
  const { role } = useParams()
  const [params] = useSearchParams()
  const nav = useNavigate()
  const { dispatch, showToast } = useStore()
  const isNew = params.get('baru') === '1'
  const [step, setStep] = useState('cred')
  const [phone, setPhone] = useState(isNew ? '' : '812 3456 7890')
  const [name, setName] = useState('')
  const [email, setEmail] = useState(role === 'admin' ? 'rina@xon.id' : 'ops@kopisenja.id')
  const [pass, setPass] = useState('rahasia123')
  const [code, setCode] = useState('')
  const meta = META[role] || META.player

  const finish = () => {
    if (role === 'player' && isNew) {
      const id = uid('w')
      dispatch({ type: 'REGISTER_PLAYER', id, name: name.trim(), phone: '0' + phone.replace(/\s/g, '') })
      nav('/p/minat', { replace: true })
      return
    }
    dispatch({ type: 'LOGIN', role, playerId: role === 'player' ? DEMO_PLAYER : undefined, brandId: role === 'brand' ? DEMO_BRAND : undefined })
    showToast(role === 'brand' ? 'Selamat datang, Kopi Senja!' : role === 'admin' ? 'Masuk ke Panel Admin' : 'Selamat datang kembali, Dimas!')
    nav(HOME_OF[role], { replace: true })
  }

  return (
    <div className="screen fill">
      <TopBar title="" onBack={step !== 'cred' ? () => setStep('cred') : undefined} backTo={step === 'cred' ? '/peran' : undefined} />
      <div className="pad" style={{ flex: 1, paddingTop: 4 }}>
        <span className={`badge ${meta.cls}`}>{meta.badge}</span>

        {/* ---------- Player: HP + OTP ---------- */}
        {role === 'player' && step === 'cred' && (
          <>
            <h1 className="h1 mt12">{isNew ? 'Daftar Player' : 'Masuk'}</h1>
            <p className="ink2 mt8 mb16" style={{ lineHeight: 1.55 }}>
              Satu akun untuk satu nomor HP. Kode OTP dikirim lewat SMS/WhatsApp.
            </p>
            {isNew && (
              <label className="field">
                <span>Nama panggilan</span>
                <input className="input" placeholder="Contoh: Ayu" value={name} onChange={(e) => setName(e.target.value)} />
              </label>
            )}
            <label className="field">
              <span>Nomor HP</span>
              <div className="input-wrap">
                <span className="prefix" style={{ color: 'var(--ink)' }}>
                  +62
                </span>
                <input className="input with-prefix" value={phone} placeholder="812 xxxx xxxx" onChange={(e) => setPhone(e.target.value)} inputMode="tel" style={{ paddingLeft: 52 }} />
              </div>
            </label>
            <button className="btn btn-primary block mt8" disabled={phone.replace(/\D/g, '').length < 9 || (isNew && !name.trim())} onClick={() => setStep('otp')}>
              Kirim Kode OTP
            </button>
            <p className="small center mt20 muted">
              {isNew ? (
                <>
                  Sudah punya akun?{' '}
                  <button className="bold text-teal" onClick={() => nav('/masuk/player', { replace: true })}>
                    Masuk
                  </button>
                </>
              ) : (
                <>
                  Belum punya akun?{' '}
                  <button className="bold text-teal" onClick={() => { setPhone(''); nav('/masuk/player?baru=1', { replace: true }) }}>
                    Daftar sebagai player baru
                  </button>
                </>
              )}
            </p>
            {isNew && (
              <div className="banner info mt16">
                <span>🪪</span>
                <div>Setelah daftar kamu akan diminta verifikasi identitas (KTP + selfie, usia 18+) sebelum bisa mengambil quest dan menarik reward.</div>
              </div>
            )}
          </>
        )}
        {role === 'player' && step === 'otp' && (
          <>
            <h1 className="h1 mt12">Kode OTP</h1>
            <p className="ink2 mt8 mb16">
              Dikirim ke <b>+62 {phone}</b>
            </p>
            <CodeInput value={code} onChange={setCode} />
            <button className="btn btn-primary block mt20" disabled={code.length < 6} onClick={finish}>
              Verifikasi & {isNew ? 'Daftar' : 'Masuk'}
            </button>
            <p className="small center mt16 muted">
              Belum terima kode? <b className="text-teal">Kirim ulang (0:42)</b>
            </p>
          </>
        )}

        {/* ---------- Brand / Admin: email + password + 2FA ---------- */}
        {role !== 'player' && step === 'cred' && (
          <>
            <h1 className="h1 mt12">{role === 'admin' ? 'Panel Admin' : 'Masuk Brand'}</h1>
            <p className="ink2 mt8 mb16" style={{ lineHeight: 1.55 }}>
              {role === 'admin' ? 'Akses terbatas untuk tim XON. Semua aktivitas tercatat di audit log.' : 'Gunakan email resmi brand kamu.'}
            </p>
            <label className="field">
              <span>Email</span>
              <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="field">
              <span>Kata sandi</span>
              <input className="input" type="password" value={pass} onChange={(e) => setPass(e.target.value)} />
            </label>
            <button className="btn btn-primary block mt8" disabled={!email.includes('@') || pass.length < 6} onClick={() => setStep('2fa')}>
              Lanjut
            </button>
            {role === 'brand' && (
              <p className="small center mt20 muted">
                Brand baru?{' '}
                <button className="bold text-teal" onClick={() => nav('/daftar/brand')}>
                  Daftar & verifikasi usaha (KYB)
                </button>
              </p>
            )}
          </>
        )}
        {role !== 'player' && step === '2fa' && (
          <>
            <div className="list-ic mt16" style={{ width: 56, height: 56, background: 'var(--teal-50)', color: 'var(--teal)' }}>
              <KeyRound size={26} />
            </div>
            <h1 className="h1 mt12">Verifikasi 2 Langkah</h1>
            <p className="ink2 mt8 mb16" style={{ lineHeight: 1.55 }}>
              Masukkan 6 digit kode dari aplikasi authenticator kamu.
            </p>
            <CodeInput value={code} onChange={setCode} />
            <button className="btn btn-primary block mt20" disabled={code.length < 6} onClick={finish}>
              Verifikasi & Masuk
            </button>
            <p className="small center mt16 muted row" style={{ justifyContent: 'center', gap: 6 }}>
              <Smartphone size={14} /> 2FA wajib untuk akun brand & admin
            </p>
          </>
        )}
      </div>
      <div className="pad row" style={{ paddingBottom: 24, justifyContent: 'center' }}>
        <ShieldCheck size={15} color="var(--success)" />
        <span className="xs muted">Data terenkripsi · sesuai UU PDP</span>
      </div>
    </div>
  )
}
