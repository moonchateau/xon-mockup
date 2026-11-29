import { useMemo, useRef, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BadgeCheck, Camera, Check, FileText, Globe, Lock, ShieldCheck, Sparkles, Upload } from 'lucide-react'
import { CITIES, KYB_TIERS } from '../../data/mock'
import { useStore } from '../../store/AppStore'
import { uid } from '../../utils/format'
import { Screen } from '../../components/Layout'
import { TopBar } from '../../components/ui'

const STEPS = ['Akun', 'Dokumen Usaha', 'Penanggung Jawab', 'Kepemilikan Merek', 'Keamanan', 'Tinjau & Kirim']
const COLORS = ['#B45309', '#7C3AED', '#059669', '#DB2777', '#2563EB', '#CA8A04', '#DC2626']
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

const EMPTY = {
  name: '',
  industry: '',
  city: '',
  phone: '',
  email: '',
  password: '',
  agency: false,
  nib: false,
  npwp: false,
  akta: false,
  picName: '',
  kyc: 0, // 0 belum · 1 KTP · 2 selfie (memproses) · 3 cocok
  letter: false,
  method: 'domain',
  handle: '',
  verified: false,
  skipped: false,
  otp: '',
  twoFA: false,
  consent: false,
}

const CONTOH = {
  name: 'Warung Kopi Nusa',
  industry: 'F&B · Kedai Kopi',
  city: 'Jakarta Selatan',
  phone: '0812 9988 7766',
  email: 'halo@kopinusa.id',
  password: 'rahasia123',
  agency: false,
}

function UploadTile({ label, desc, done, onUpload, filename }) {
  return done ? (
    <div className="file-row mb8" style={{ border: '1px solid rgba(61,220,151,0.35)' }}>
      <FileText size={18} color="var(--success)" />
      <span className="grow">
        {label}
        <span className="xs muted" style={{ display: 'block', fontWeight: 500 }}>{filename} · terenkripsi</span>
      </span>
      <span className="text-success bold small">{filename} ✓</span>
    </div>
  ) : (
    <button type="button" className="upload teal mb8" onClick={onUpload} style={{ padding: 14 }}>
      <Upload size={18} style={{ verticalAlign: -4, marginRight: 6 }} />
      Unggah {label}
      <span className="xs" style={{ display: 'block', fontWeight: 500, opacity: 0.8, marginTop: 2 }}>{desc}</span>
    </button>
  )
}

export default function DaftarBrand() {
  const nav = useNavigate()
  const { dispatch, showToast } = useStore()
  const [step, setStep] = useState(0)
  const [f, setF] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const timer = useRef()
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }))
  useEffect(() => () => clearTimeout(timer.current), [])

  const code = useMemo(() => 'xon-verify-' + Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join(''), [])

  const later = (fn, ms = 1200) => {
    setBusy(true)
    timer.current = setTimeout(() => {
      setBusy(false)
      fn()
    }, ms)
  }

  const kycNext = () => {
    if (f.kyc === 0) set('kyc', 1)
    else if (f.kyc === 1) {
      set('kyc', 2)
      later(() => set('kyc', 3), 1400)
    }
  }

  const checkOwnership = () => later(() => setF((s) => ({ ...s, verified: true, skipped: false })))
  const checkOtp = () => later(() => setF((s) => ({ ...s, twoFA: true })), 900)

  const valid = [
    f.name.trim().length >= 3 && f.industry.trim() && f.city && f.phone.replace(/\D/g, '').length >= 9 && /\S+@\S+\.\S+/.test(f.email) && f.password.length >= 6,
    f.nib && f.npwp && f.akta,
    f.picName.trim().length >= 3 && f.kyc === 3 && (!f.agency || f.letter),
    f.verified,
    f.twoFA,
    f.consent,
  ]

  const back = () => {
    if (step > 0) return setStep(step - 1)
    if (window.history.state?.idx > 0) nav(-1)
    else nav('/peran')
  }

  const submit = () => {
    const brand = {
      id: uid('b'),
      name: f.name.trim(),
      industry: f.industry.trim(),
      city: f.city,
      email: f.email.trim(),
      phone: f.phone,
      color: COLORS[f.name.length % COLORS.length],
      bio: '',
      kyb: {
        status: 'diproses',
        docs: { nib: f.nib, npwp: f.npwp, akta: f.akta },
        pic: { name: f.picName.trim(), kyc: f.kyc === 3 },
        agency: f.agency,
        letterOfAuthority: f.agency ? f.letter : false,
        ownership: { method: f.method === 'domain' ? 'domain' : f.method, value: f.verified ? f.handle.trim() : '', verified: f.verified },
        profileComplete: false,
        submittedAt: new Date().toISOString(),
      },
      twoFA: true,
    }
    dispatch({ type: 'REGISTER_BRAND', brand })
    nav('/sukses', {
      replace: true,
      state: {
        emoji: '🛡️',
        title: 'Pengajuan Terkirim!',
        text: 'Admin XON sedang meninjau pengajuan usaha kamu. Setelah lolos kamu mendapat badge Brand Terverifikasi dan bisa memasang quest. Quest pertama juga akan ditinjau admin sebelum tayang.',
        primary: { label: 'Masuk ke Beranda Brand', to: '/b/beranda' },
        confetti: true,
      },
    })
  }

  const isSocial = f.method !== 'domain'

  return (
    <Screen
      className="pb-cta"
      footer={
        <div className="cta-bar">
          {step === 3 && !f.verified && (
            <button className="btn btn-ghost" disabled={busy} onClick={() => { set('skipped', true); setStep(4) }}>
              Lewati
            </button>
          )}
          {step === 5 ? (
            <button className="btn btn-primary grow" disabled={!valid[5]} onClick={submit}>
              Kirim Pengajuan
            </button>
          ) : (
            <button className="btn btn-primary grow" disabled={!valid[step] || busy} onClick={() => setStep(step + 1)}>
              Lanjut · {STEPS[step + 1]}
            </button>
          )}
        </div>
      }
    >
      <TopBar
        title="Daftar Brand"
        variant="surface"
        onBack={back}
        right={
          step === 0 ? (
            <button
              className="btn sm btn-soft"
              onClick={() => {
                setF((s) => ({ ...s, ...CONTOH }))
                showToast('Formulir diisi dengan contoh', 'info')
              }}
            >
              <Sparkles size={14} /> Isi contoh
            </button>
          ) : null
        }
      />
      <div style={{ background: 'var(--surface)', padding: '4px 16px 14px', borderBottom: '1px solid var(--line)' }}>
        <div className="steps">
          {STEPS.map((s, i) => (
            <i key={s} className={i <= step ? 'on' : ''} />
          ))}
        </div>
        <div className="row between mt8 xs bold">
          <span className="text-primary">
            Langkah {step + 1} dari {STEPS.length}
          </span>
          <span className="muted">{STEPS[step]}</span>
        </div>
      </div>

      <div className="pad" style={{ paddingTop: 18 }} key={step}>
        <div className="anim-rise">
          {step === 0 && (
            <>
              <h1 className="h1 mb8">Akun Brand</h1>
              <p className="small muted mb16" style={{ lineHeight: 1.5 }}>Gunakan kontak resmi usaha kamu. Kami hanya menerima brand yang bisa diverifikasi.</p>
              <label className="field">
                <span>Nama brand</span>
                <input className="input" placeholder="Contoh: Warung Kopi Nusa" value={f.name} onChange={(e) => set('name', e.target.value)} />
              </label>
              <label className="field">
                <span>Industri</span>
                <input className="input" placeholder="Contoh: F&B · Kedai Kopi" value={f.industry} onChange={(e) => set('industry', e.target.value)} />
              </label>
              <label className="field">
                <span>Kota</span>
                <select className="input" value={f.city} onChange={(e) => set('city', e.target.value)}>
                  <option value="">Pilih kota…</option>
                  {CITIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>No. HP resmi</span>
                <input className="input" inputMode="tel" placeholder="08xx xxxx xxxx" value={f.phone} onChange={(e) => set('phone', e.target.value)} />
              </label>
              <label className="field">
                <span>Email resmi</span>
                <input className="input" type="email" placeholder="halo@brandkamu.id" value={f.email} onChange={(e) => set('email', e.target.value)} />
                <div className="hint">Hindari email gratis jika punya domain sendiri.</div>
              </label>
              <label className="field">
                <span>Kata sandi</span>
                <input className="input" type="password" placeholder="Minimal 6 karakter" value={f.password} onChange={(e) => set('password', e.target.value)} />
              </label>
              <div className="field">
                <span>Saya mewakili</span>
                <div className="select-grid">
                  <button type="button" className={`select-tile ${!f.agency ? 'active' : ''}`} onClick={() => set('agency', false)}>
                    🏢 Brand sendiri
                  </button>
                  <button type="button" className={`select-tile ${f.agency ? 'active' : ''}`} onClick={() => set('agency', true)}>
                    🤝 Agensi
                  </button>
                </div>
                {f.agency && <div className="hint">Agensi wajib melampirkan surat kuasa dari pemilik brand.</div>}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h1 className="h1 mb8">Dokumen Usaha</h1>
              <p className="small muted mb16" style={{ lineHeight: 1.5 }}>Unggah dokumen legalitas usaha untuk verifikasi (KYB).</p>
              <UploadTile label="NIB" desc="Nomor Induk Berusaha (PDF/JPG)" done={f.nib} filename="nib.pdf" onUpload={() => set('nib', true)} />
              <UploadTile label="NPWP Usaha" desc="NPWP badan usaha / pemilik (PDF/JPG)" done={f.npwp} filename="npwp.pdf" onUpload={() => set('npwp', true)} />
              <UploadTile label="Akta Pendirian" desc="Akta pendirian / SK Kemenkumham (PDF)" done={f.akta} filename="akta.pdf" onUpload={() => set('akta', true)} />
              <div className="banner teal mt12">
                <Lock size={18} style={{ flexShrink: 0 }} />
                <span>Dokumen dienkripsi dan hanya bisa dilihat tim verifikasi XON. Tidak pernah ditampilkan ke player.</span>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h1 className="h1 mb8">Penanggung Jawab</h1>
              <p className="small muted mb16" style={{ lineHeight: 1.5 }}>Satu orang yang bertanggung jawab atas akun brand ini (PIC) dan harus lolos verifikasi identitas.</p>
              <label className="field">
                <span>Nama PIC (sesuai KTP)</span>
                <input className="input" placeholder="Nama lengkap penanggung jawab" value={f.picName} onChange={(e) => set('picName', e.target.value)} />
              </label>
              <div className="card">
                <div className="bold small mb12">Verifikasi identitas PIC (KYC)</div>
                <div className="check-row">
                  <span className={`check-dot ${f.kyc >= 1 ? 'ok' : 'na'}`}>{f.kyc >= 1 ? <Check size={14} strokeWidth={3} /> : '1'}</span>
                  <span className="grow">Foto KTP</span>
                </div>
                <div className="check-row">
                  <span className={`check-dot ${f.kyc >= 3 ? 'ok' : 'na'}`}>{f.kyc >= 3 ? <Check size={14} strokeWidth={3} /> : '2'}</span>
                  <span className="grow">Selfie liveness</span>
                  {f.kyc === 2 && <span className="spinner" />}
                </div>
                <div className="check-row">
                  <span className={`check-dot ${f.kyc >= 3 ? 'ok' : 'na'}`}>{f.kyc >= 3 ? <Check size={14} strokeWidth={3} /> : '3'}</span>
                  <span className="grow">Kecocokan wajah</span>
                  {f.kyc >= 3 && <span className="text-success bold small">Cocok 97%</span>}
                </div>
                {f.kyc < 2 && (
                  <button className="btn btn-soft-teal block mt12" onClick={kycNext}>
                    <Camera size={16} /> {f.kyc === 0 ? 'Ambil Foto KTP' : 'Mulai Selfie Liveness'}
                  </button>
                )}
              </div>
              {f.agency && (
                <div className="mt16">
                  <div className="bold small mb8">Surat kuasa (wajib untuk agensi)</div>
                  <UploadTile label="Surat Kuasa" desc="Surat kuasa bermaterai dari pemilik brand (PDF)" done={f.letter} filename="surat-kuasa.pdf" onUpload={() => set('letter', true)} />
                </div>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <h1 className="h1 mb8">Kepemilikan Merek</h1>
              <p className="small muted mb16" style={{ lineHeight: 1.5 }}>Buktikan kamu pemilik asli merek ini agar tidak ditiru pihak lain.</p>
              <div className="select-grid mb16">
                <button type="button" className={`select-tile ${f.method === 'domain' ? 'active' : ''}`} disabled={f.verified} onClick={() => setF((s) => ({ ...s, method: 'domain', handle: '' }))}>
                  <Globe size={18} /> Domain website
                </button>
                <button type="button" className={`select-tile ${isSocial ? 'active' : ''}`} disabled={f.verified} onClick={() => setF((s) => ({ ...s, method: 'instagram', handle: '' }))}>
                  📱 Akun sosial resmi
                </button>
              </div>
              {isSocial && (
                <div className="chips mb16" style={{ margin: '0 -16px 16px' }}>
                  {[['instagram', 'Instagram'], ['tiktok', 'TikTok']].map(([id, l]) => (
                    <button key={id} className={`chip ${f.method === id ? 'active' : ''}`} disabled={f.verified} onClick={() => set('method', id)}>
                      {l}
                    </button>
                  ))}
                </div>
              )}
              <div className="card flat">
                <div className="xs muted bold">Kode verifikasi kamu</div>
                <div className="px mt4" style={{ fontSize: 16, color: 'var(--teal)', wordBreak: 'break-all' }}>{code}</div>
                <p className="xs ink2 mt8" style={{ lineHeight: 1.55 }}>
                  {isSocial
                    ? `Tempel kode ini di bio akun ${f.method === 'tiktok' ? 'TikTok' : 'Instagram'} resmi kamu, lalu masukkan username di bawah.`
                    : 'Tambahkan kode ini sebagai DNS TXT record atau meta tag di halaman utama website kamu, lalu masukkan domain di bawah.'}
                </p>
              </div>
              <label className="field mt16">
                <span>{isSocial ? 'Username akun' : 'Domain website'}</span>
                <input className="input" disabled={f.verified} placeholder={isSocial ? '@namabrand' : 'namabrand.id'} value={f.handle} onChange={(e) => set('handle', e.target.value)} />
              </label>
              {f.verified ? (
                <div className="banner success">
                  <BadgeCheck size={18} style={{ flexShrink: 0 }} />
                  <span><b>Terverifikasi ✓</b> Kode ditemukan di {f.handle}.</span>
                </div>
              ) : (
                <button className="btn btn-teal block" disabled={busy || f.handle.trim().length < 3} onClick={checkOwnership}>
                  {busy ? <><span className="spinner" /> Memeriksa…</> : 'Cek verifikasi'}
                </button>
              )}
              {!f.verified && (
                <div className="card mt20">
                  <div className="bold small">Boleh dilewati, tapi…</div>
                  <p className="xs muted mt4 mb12" style={{ lineHeight: 1.5 }}>
                    Tanpa verifikasi merek, kamu hanya bisa memasang sedikit quest. Semakin lengkap semakin banyak quest.
                  </p>
                  {KYB_TIERS.map((t, i) => (
                    <div key={t.label} className="kv">
                      <span>{i + 1}. {t.label}</span>
                      <span>{t.limit === Infinity ? 'Sesuai paket' : `Maks. ${t.limit} quest aktif`}</span>
                    </div>
                  ))}
                  <p className="xs muted mt8">Kamu bisa menyelesaikannya nanti di menu Verifikasi Usaha.</p>
                </div>
              )}
            </>
          )}

          {step === 4 && (
            <>
              <h1 className="h1 mb8">Keamanan Akun</h1>
              <p className="small muted mb16" style={{ lineHeight: 1.5 }}>Autentikasi dua langkah (2FA) wajib untuk akun brand karena akun ini mengelola dana escrow.</p>
              <div className="card">
                <div className="row">
                  <ShieldCheck size={20} color="var(--teal)" />
                  <div className="bold">Aplikasi authenticator</div>
                </div>
                <div className="row mt12" style={{ gap: 14 }}>
                  <div style={{ width: 92, height: 92, borderRadius: 10, background: '#fff', display: 'grid', placeItems: 'center', fontSize: 11, color: '#0b1020', fontWeight: 800, flexShrink: 0 }}>
                    QR
                  </div>
                  <p className="xs ink2" style={{ lineHeight: 1.55 }}>
                    Pindai kode QR dengan Google Authenticator / Authy, lalu masukkan 6 digit kode yang muncul.
                    <span className="muted" style={{ display: 'block' }}>Kunci manual: <b className="px">XON4 7K2Q</b></span>
                  </p>
                </div>
              </div>
              {f.twoFA ? (
                <div className="banner success mt16">
                  <Check size={18} style={{ flexShrink: 0 }} />
                  <span><b>2FA aktif.</b> Setiap login dan penarikan dana akan meminta kode.</span>
                </div>
              ) : (
                <>
                  <label className="field mt16">
                    <span>Kode 6 digit</span>
                    <input className="input center" inputMode="numeric" maxLength={6} placeholder="••••••" value={f.otp} onChange={(e) => set('otp', e.target.value.replace(/\D/g, ''))} style={{ fontSize: 24, letterSpacing: '0.4em', fontWeight: 800, height: 58 }} />
                    <div className="hint">Demo: masukkan 6 digit angka apa saja.</div>
                  </label>
                  <button className="btn btn-teal block" disabled={f.otp.length < 6 || busy} onClick={checkOtp}>
                    {busy ? <><span className="spinner" /> Memeriksa…</> : 'Aktifkan 2FA'}
                  </button>
                </>
              )}
            </>
          )}

          {step === 5 && (
            <>
              <h1 className="h1 mb8">Tinjau & Kirim</h1>
              <p className="small muted mb16" style={{ lineHeight: 1.5 }}>Pastikan data sudah benar. Admin XON akan meninjau pengajuanmu.</p>
              <div className="card">
                <div className="kv"><span>Brand</span><span>{f.name}</span></div>
                <div className="kv"><span>Industri</span><span>{f.industry}</span></div>
                <div className="kv"><span>Kota</span><span>{f.city}</span></div>
                <div className="kv"><span>Email</span><span>{f.email}</span></div>
                <div className="kv"><span>No. HP</span><span>{f.phone}</span></div>
                <div className="kv"><span>Mewakili</span><span>{f.agency ? 'Agensi' : 'Brand sendiri'}</span></div>
                <div className="divider" />
                <div className="kv"><span>Dokumen</span><span className="text-success">NIB · NPWP · Akta ✓</span></div>
                <div className="kv"><span>PIC</span><span>{f.picName} · KYC ✓</span></div>
                {f.agency && <div className="kv"><span>Surat kuasa</span><span className="text-success">Terlampir ✓</span></div>}
                <div className="kv"><span>Kepemilikan merek</span><span className={f.verified ? 'text-success' : 'text-warning'}>{f.verified ? `${f.handle} ✓` : 'Belum diverifikasi'}</span></div>
                <div className="kv"><span>2FA</span><span className="text-success">Aktif ✓</span></div>
              </div>
              {!f.verified && (
                <div className="banner warning mt12">
                  <span>Kepemilikan merek dilewati, jadi kuota awalmu hanya {KYB_TIERS[0].limit} quest aktif. Lengkapi nanti di menu Verifikasi Usaha.</span>
                </div>
              )}
              <button type="button" className="row mt16" style={{ alignItems: 'flex-start', textAlign: 'left', gap: 12 }} onClick={() => set('consent', !f.consent)}>
                <span className={`check-dot ${f.consent ? 'ok' : 'na'}`} style={{ flexShrink: 0, marginTop: 2 }}>{f.consent && <Check size={14} strokeWidth={3} />}</span>
                <span className="small ink2" style={{ lineHeight: 1.55 }}>
                  Saya menyetujui pemrosesan data pribadi dan dokumen usaha saya oleh XON sesuai UU Pelindungan Data Pribadi (UU PDP), serta menyatakan data yang diberikan benar.
                </span>
              </button>
            </>
          )}
        </div>
      </div>
    </Screen>
  )
}
