import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Camera, Check, CreditCard, Eye, Lock, ScanFace, ShieldCheck, Smartphone, UserX } from 'lucide-react'
import { BANKS, RULES } from '../../data/mock'
import { useMe, useStore } from '../../store/AppStore'
import { tanggal, usia } from '../../utils/format'
import { Screen } from '../../components/Layout'
import { Confetti, StatusBadge, TopBar } from '../../components/ui'

const STEPS = ['Foto KTP', 'Data KTP', 'Selfie', 'Rekening']

function Wait({ ms = 1300, children, onDone }) {
  const [done, setDone] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => {
      setDone(true)
      onDone?.()
    }, ms)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return done ? children : (
    <div className="row" style={{ padding: '10px 0' }}>
      <span className="spinner" />
      <span className="small ink2">Memeriksa…</span>
    </div>
  )
}

/** Halaman status jika sudah pernah KYC */
function KycStatus({ player }) {
  const nav = useNavigate()
  const k = player.kyc
  return (
    <Screen className="pb-nav">
      <TopBar title="Verifikasi Identitas" />
      <div className="pad">
        <div className="card center" style={{ paddingTop: 24 }}>
          <div style={{ fontSize: 52 }}>{k.status === 'lolos' ? '✅' : k.status === 'diproses' ? '⏳' : '⛔'}</div>
          <h2 className="h2 mt8">{k.status === 'lolos' ? 'Identitas terverifikasi' : k.status === 'diproses' ? 'Sedang ditinjau admin' : 'Verifikasi ditolak'}</h2>
          <div className="mt8">
            <StatusBadge status={k.status} />
          </div>
          {k.note && <p className="small ink2 mt12">{k.note}</p>}
        </div>
        {k.status === 'lolos' && (
          <div className="card mt12">
            <div className="kv"><span>NIK</span><span>{k.nik}</span></div>
            <div className="kv"><span>Tanggal lahir</span><span>{k.dob ? `${tanggal(k.dob)} (${usia(k.dob)} th)` : '-'}</span></div>
            <div className="kv"><span>Liveness</span><span className="text-success">Cocok {k.liveness}%</span></div>
            {k.bank && <div className="kv"><span>Rekening/e-wallet</span><span>{k.bank.label} {k.bank.number} · {k.bank.name}</span></div>}
          </div>
        )}
        <div className="banner teal mt12">
          <Lock size={16} style={{ flexShrink: 0 }} />
          <div>Foto KTP & selfie disimpan terenkripsi, aksesnya terbatas dan tercatat di audit log, dengan retensi sesuai UU PDP.</div>
        </div>
        {k.status === 'lolos' && (
          <button className="btn btn-primary block mt20" onClick={() => nav('/p/jelajah')}>
            Cari Quest
          </button>
        )}
      </div>
    </Screen>
  )
}

export default function Kyc() {
  const nav = useNavigate()
  const { dispatch } = useStore()
  const { player, playerId } = useMe()
  const [step, setStep] = useState(-1) // -1 intro, 0..3 langkah, 4 hasil
  const [consent, setConsent] = useState(false)
  const [ktpShot, setKtpShot] = useState(false)
  const [nik, setNik] = useState('3175 0914 0500 0007')
  const [fullName, setFullName] = useState(player.isNew ? player.name : player.name)
  const [dob, setDob] = useState('2000-05-14')
  const [nikChecked, setNikChecked] = useState(false)
  const [live, setLive] = useState(0) // 0 belum, 1-3 instruksi, 4 cocok
  const [bank, setBank] = useState('BCA')
  const [acct, setAcct] = useState('')
  const [acctChecked, setAcctChecked] = useState(false)
  const [mismatch, setMismatch] = useState(false)
  const [result, setResult] = useState(null)

  // Liveness: instruksi berurutan
  useEffect(() => {
    if (live > 0 && live < 4) {
      const t = setTimeout(() => setLive(live + 1), 900)
      return () => clearTimeout(t)
    }
  }, [live])

  if (player.kyc?.status && player.kyc.status !== 'belum' && result === null) return <KycStatus player={player} />

  const age = usia(dob)
  const underage = age < RULES.minAge

  const finish = () => {
    const isEwallet = ['GoPay', 'OVO', 'DANA'].includes(bank)
    const kyc = {
      status: 'lolos',
      name: fullName,
      nik: nik.replace(/\s/g, '').slice(0, 4) + '••••••••' + nik.replace(/\s/g, '').slice(-4),
      dob,
      liveness: 97,
      bank: { type: isEwallet ? 'ewallet' : 'bank', label: bank, number: '•••• ' + acct.replace(/\D/g, '').slice(-4), name: fullName },
      verifiedAt: new Date().toISOString(),
    }
    dispatch({ type: 'SET_KYC', playerId, kyc })
    setResult('lolos')
    setStep(4)
  }
  const reject = () => {
    dispatch({ type: 'SET_KYC', playerId, kyc: { status: 'ditolak', name: fullName, dob, note: `Usia ${age} tahun. Usia minimal ${RULES.minAge} tahun.` } })
    setResult('ditolak')
    setStep(4)
  }

  /* ---------- Hasil ---------- */
  if (step === 4)
    return (
      <div className="screen fill">
        {result === 'lolos' && <Confetti />}
        <div className="success-screen">
          <div className="success-ic anim-pop" style={{ borderColor: result === 'lolos' ? 'rgba(61,220,151,.4)' : 'rgba(255,107,107,.4)' }}>
            {result === 'lolos' ? '🛡️' : <UserX size={46} color="var(--danger)" />}
          </div>
          <h1 className="h1" style={{ fontSize: 21 }}>
            {result === 'lolos' ? 'Verifikasi berhasil!' : 'Akun ditolak'}
          </h1>
          <p className="ink2 mt12" style={{ lineHeight: 1.6, maxWidth: 310 }}>
            {result === 'lolos'
              ? 'Identitasmu sudah terverifikasi. Sekarang kamu bisa mengambil quest dan menarik reward ke rekening/e-wallet atas namamu.'
              : `Berdasarkan data KTP, usiamu ${age} tahun. XON hanya untuk pengguna berusia minimal ${RULES.minAge} tahun.`}
          </p>
        </div>
        <div className="pad stack" style={{ paddingBottom: 28 }}>
          {result === 'lolos' ? (
            <button className="btn btn-primary block" onClick={() => nav('/p/jelajah', { replace: true })}>
              Mulai Ambil Quest
            </button>
          ) : (
            <button className="btn btn-ghost block" onClick={() => nav('/p/beranda', { replace: true })}>
              Kembali
            </button>
          )}
        </div>
      </div>
    )

  /* ---------- Intro ---------- */
  if (step === -1)
    return (
      <Screen
        className="pb-cta"
        footer={
          <div className="cta-bar" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
            <button className="btn btn-primary" disabled={!consent} onClick={() => setStep(0)}>
              Mulai Verifikasi
            </button>
            <button className="btn small muted" style={{ height: 36 }} onClick={() => nav('/p/beranda', { replace: true })}>
              Nanti saja, lihat quest dulu
            </button>
          </div>
        }
      >
        <TopBar title="" backTo="/p/beranda" />
        <div className="pad">
          {player.isNew && (
            <div className="steps mb16">
              <i className="on" />
              <i className="on" />
              <i />
            </div>
          )}
          <h1 className="h1">Verifikasi identitas</h1>
          <p className="ink2 mt8" style={{ lineHeight: 1.55 }}>
            Wajib untuk keamanan semua pengguna. Prosesnya ±2 menit.
          </p>
          <div className="card mt16">
            {[
              [Smartphone, 'Nomor HP + OTP', 'Satu akun per nomor & perangkat', true],
              [CreditCard, 'Foto KTP', 'NIK dicek ke sumber resmi lewat mitra'],
              [ScanFace, 'Selfie liveness', 'Dicocokkan dengan foto KTP'],
              [Eye, `Usia minimal ${RULES.minAge} tahun`, 'Di bawah itu, akun ditolak'],
              [ShieldCheck, 'Rekening / e-wallet', 'Harus atas nama yang sama dengan KTP'],
            ].map(([Icon, t, d, done], i) => (
              <div key={i} className="list-item">
                <span className="list-ic" style={{ background: done ? 'var(--success-50)' : 'var(--surface-2)', color: done ? 'var(--success)' : 'var(--teal)' }}>
                  {done ? <Check size={18} strokeWidth={3} /> : <Icon size={18} />}
                </span>
                <span className="grow">
                  <span className="bold small" style={{ display: 'block' }}>{t}</span>
                  <span className="xs muted">{d}</span>
                </span>
              </div>
            ))}
          </div>
          <div className="info-grid mt12">
            <div className="info-tile">
              <div className="k">Belum KYC</div>
              <div className="v small" style={{ fontWeight: 600 }}>👀 Hanya bisa melihat quest</div>
            </div>
            <div className="info-tile" style={{ borderColor: 'rgba(61,220,151,.35)' }}>
              <div className="k">Lolos KYC</div>
              <div className="v small" style={{ fontWeight: 600 }}>✅ Ambil quest & tarik dana</div>
            </div>
          </div>
          <button className="check-item mt12" style={{ border: 0 }} onClick={() => setConsent(!consent)}>
            <span className={`checkbox ${consent ? 'on' : ''}`}>{consent && <Check size={15} strokeWidth={3} />}</span>
            <span className="txt small" style={{ fontWeight: 500 }}>
              Saya setuju data KTP & selfie diproses untuk verifikasi, disimpan terenkripsi sesuai UU PDP, dan dapat saya minta hapus.
            </span>
          </button>
        </div>
      </Screen>
    )

  /* ---------- Langkah 0–3 ---------- */
  const canNext = [ktpShot, nikChecked && !underage && fullName.trim(), live === 4, acctChecked && !mismatch][step]

  return (
    <Screen
      className="pb-cta"
      footer={
        <div className="cta-bar">
          {step === 1 && nikChecked && underage ? (
            <button className="btn btn-danger grow" onClick={reject}>
              Lanjutkan
            </button>
          ) : (
            <button className="btn btn-primary grow" disabled={!canNext} onClick={() => (step === 3 ? finish() : setStep(step + 1))}>
              {step === 3 ? 'Selesaikan Verifikasi' : 'Lanjut'}
            </button>
          )}
        </div>
      }
    >
      <TopBar title="Verifikasi Identitas" onBack={() => setStep(step - 1)} />
      <div style={{ padding: '0 16px 14px' }}>
        <div className="steps">
          {STEPS.map((s, i) => (
            <i key={s} className={i <= step ? 'on' : ''} />
          ))}
        </div>
        <div className="row between mt8 xs bold">
          <span className="text-primary">Langkah {step + 1} dari 4</span>
          <span className="muted">{STEPS[step]}</span>
        </div>
      </div>

      <div className="pad anim-rise" key={step}>
        {step === 0 && (
          <>
            <h2 className="h2">Foto KTP</h2>
            <p className="small ink2 mt4 mb16">Pastikan seluruh KTP terlihat, tidak buram, dan tidak terkena pantulan cahaya.</p>
            <div className="camera">
              {ktpShot ? (
                <div className="anim-pop" style={{ width: '78%', aspectRatio: '1.6', borderRadius: 10, background: 'linear-gradient(135deg,#4c7bd9,#7fb0ff)', padding: 12, color: '#0b1a3a', textAlign: 'left', position: 'relative' }}>
                  <div className="xs bold">PROVINSI DKI JAKARTA</div>
                  <div className="xs" style={{ marginTop: 4 }}>NIK: {nik}</div>
                  <div className="xs bold" style={{ marginTop: 2 }}>{fullName.toUpperCase()}</div>
                  <div style={{ position: 'absolute', right: 12, top: 26, width: '26%', aspectRatio: '0.8', background: '#9cc0ff', borderRadius: 4 }} />
                </div>
              ) : (
                <>
                  <span className="frame" />
                  <span className="small">Arahkan kamera ke KTP</span>
                </>
              )}
            </div>
            <button className={`btn block mt12 ${ktpShot ? 'btn-ghost' : 'btn-teal'}`} onClick={() => setKtpShot(!ktpShot)}>
              <Camera size={18} /> {ktpShot ? 'Foto ulang' : 'Ambil Foto KTP'}
            </button>
          </>
        )}

        {step === 1 && (
          <>
            <h2 className="h2">Periksa data KTP</h2>
            <p className="small ink2 mt4 mb16">Data dibaca otomatis dari foto. Perbaiki jika ada yang keliru.</p>
            <label className="field">
              <span>NIK</span>
              <input className="input" value={nik} onChange={(e) => { setNik(e.target.value); setNikChecked(false) }} />
            </label>
            <label className="field">
              <span>Nama sesuai KTP</span>
              <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </label>
            <label className="field">
              <span>Tanggal lahir</span>
              <input className="input" type="date" value={dob} onChange={(e) => { setDob(e.target.value); setNikChecked(false) }} />
              <div className="hint">Demo: ubah tahun lahir ke 2010 untuk melihat penolakan usia di bawah 18.</div>
            </label>
            {!nikChecked ? (
              <button className="btn btn-soft-teal block" onClick={() => setNikChecked('checking')}>
                Cek NIK ke sumber resmi
              </button>
            ) : (
              <div className="card flat">
                <Wait onDone={() => setNikChecked(true)}>
                  <div className="check-row"><span className="check-dot ok"><Check size={14} strokeWidth={3} /></span><span className="grow">NIK valid & sesuai nama</span></div>
                  <div className="check-row">
                    <span className={`check-dot ${underage ? 'fail' : 'ok'}`}>{underage ? '✕' : <Check size={14} strokeWidth={3} />}</span>
                    <span className="grow">Usia {age} tahun {underage ? `— di bawah ${RULES.minAge} tahun` : ''}</span>
                  </div>
                </Wait>
              </div>
            )}
            {nikChecked === true && underage && (
              <div className="banner danger mt12">
                <span>⛔</span>
                <div>Usia minimal {RULES.minAge} tahun. Akun akan ditolak.</div>
              </div>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="h2">Selfie liveness</h2>
            <p className="small ink2 mt4 mb16">Ikuti instruksi di layar untuk memastikan kamu orang asli, lalu wajahmu dicocokkan dengan foto KTP.</p>
            <div className="camera">
              <span className="frame face" style={{ borderColor: live === 4 ? 'var(--success)' : undefined, borderStyle: live === 4 ? 'solid' : 'dashed' }} />
              <span style={{ fontSize: 64, opacity: live ? 1 : 0.35 }}>{live === 4 ? '😊' : live === 2 ? '😌' : live === 3 ? '🙂' : '🙂'}</span>
              {live > 0 && (
                <span className="stamp" style={{ left: '50%', transform: 'translateX(-50%)', bottom: 12, fontSize: 11 }}>
                  {live === 1 ? 'HADAP KAMERA' : live === 2 ? 'KEDIPKAN MATA' : live === 3 ? 'TENGOK KE KANAN' : 'COCOK 97%'}
                </span>
              )}
            </div>
            {live === 4 ? (
              <div className="banner success mt12">
                <Check size={16} strokeWidth={3} style={{ flexShrink: 0 }} />
                <div>Liveness lolos · wajah cocok dengan foto KTP (97%)</div>
              </div>
            ) : (
              <button className="btn btn-teal block mt12" disabled={live > 0} onClick={() => setLive(1)}>
                <ScanFace size={18} /> {live > 0 ? 'Merekam…' : 'Mulai Selfie'}
              </button>
            )}
          </>
        )}

        {step === 3 && (
          <>
            <h2 className="h2">Rekening untuk tarik reward</h2>
            <p className="small ink2 mt4 mb16">
              Rekening atau e-wallet <b>harus atas nama yang sama</b> dengan KTP ({fullName}).
            </p>
            <div className="chips mb12">
              {BANKS.map((b) => (
                <button key={b} className={`chip ${bank === b ? 'active' : ''}`} onClick={() => { setBank(b); setAcctChecked(false) }}>
                  {b}
                </button>
              ))}
            </div>
            <label className="field">
              <span>{['GoPay', 'OVO', 'DANA'].includes(bank) ? 'Nomor HP e-wallet' : 'Nomor rekening'}</span>
              <input className="input" inputMode="numeric" placeholder="Contoh: 1234567890" value={acct} onChange={(e) => { setAcct(e.target.value); setAcctChecked(false) }} />
            </label>
            {!acctChecked ? (
              <button className="btn btn-soft-teal block" disabled={acct.replace(/\D/g, '').length < 6} onClick={() => setAcctChecked('checking')}>
                Cek nama pemilik
              </button>
            ) : (
              <div className="card flat">
                <Wait onDone={() => setAcctChecked(true)}>
                  <div className="kv"><span>Nama pemilik</span><span>{mismatch ? 'BUDI HARTONO' : fullName.toUpperCase()}</span></div>
                  <div className="check-row">
                    <span className={`check-dot ${mismatch ? 'fail' : 'ok'}`}>{mismatch ? '✕' : <Check size={14} strokeWidth={3} />}</span>
                    <span className="grow">{mismatch ? 'Nama tidak sama dengan KTP — tidak dapat digunakan' : 'Nama sama dengan KTP'}</span>
                  </div>
                </Wait>
              </div>
            )}
            <button className="xs muted mt12" style={{ textDecoration: 'underline' }} onClick={() => { setMismatch(!mismatch); setAcctChecked(false) }}>
              Demo: {mismatch ? 'gunakan nama yang sama' : 'simulasikan nama berbeda'}
            </button>
          </>
        )}
      </div>
    </Screen>
  )
}
