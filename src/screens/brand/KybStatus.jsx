import { useEffect, useRef, useState } from 'react'
import { BadgeCheck, Check, Clock, Globe, ShieldAlert, ShieldCheck, X } from 'lucide-react'
import { KYB_TIERS, brandQuota, kybScore } from '../../data/mock'
import { useMe, useStore } from '../../store/AppStore'
import { tanggal } from '../../utils/format'
import { Screen } from '../../components/Layout'
import { Sheet, TopBar } from '../../components/ui'

const STATUS = {
  belum: { emoji: '🔒', title: 'Belum Diverifikasi', text: 'Lengkapi data usaha agar bisa memasang quest.', cls: '' },
  diproses: { emoji: '⏳', title: 'Menunggu Review Admin', text: 'Pengajuanmu sedang ditinjau tim XON, biasanya selesai dalam 1x24 jam.', cls: '' },
  lolos: { emoji: '✅', title: 'Brand Terverifikasi', text: 'Badge Brand Terverifikasi sudah aktif di profil dan quest kamu.', cls: 'success' },
  ditolak: { emoji: '⚠️', title: 'Verifikasi Ditolak', text: 'Perbaiki data sesuai catatan admin lalu kirim ulang.', cls: '' },
}

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export default function KybStatus() {
  const { brand, brandId } = useMe()
  const { dispatch, showToast } = useStore()
  const [sheet, setSheet] = useState(null) // 'owner' | 'profil' | '2fa'
  const [busy, setBusy] = useState(false)
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])

  const k = brand.kyb || {}
  const st = STATUS[k.status] || STATUS.belum
  const score = kybScore(brand)
  const quota = brandQuota(brand)

  const [method, setMethod] = useState(k.ownership?.method || 'domain')
  const [handle, setHandle] = useState(k.ownership?.value || '')
  const [code] = useState(() => 'xon-verify-' + Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join(''))
  const [prof, setProf] = useState({ logo: false, website: brand.website || '', address: brand.address || '' })
  const [otp, setOtp] = useState('')

  const update = (data) => dispatch({ type: 'UPDATE_BRAND', brandId, data })
  const simulate = (fn) => {
    setBusy(true)
    timer.current = setTimeout(() => {
      setBusy(false)
      fn()
    }, 1200)
  }

  const items = [
    { ok: !!k.docs?.nib, label: 'NIB' },
    { ok: !!k.docs?.npwp, label: 'NPWP usaha' },
    { ok: !!k.docs?.akta, label: 'Akta pendirian' },
    { ok: !!k.pic?.kyc, label: `KYC penanggung jawab${k.pic?.name ? ` · ${k.pic.name}` : ''}` },
    ...(k.agency ? [{ ok: !!k.letterOfAuthority, label: 'Surat kuasa agensi' }] : []),
    { ok: !!k.ownership?.verified, label: 'Kepemilikan merek', sub: k.ownership?.value ? `${k.ownership.method} · ${k.ownership.value}` : null, action: () => setSheet('owner') },
    { ok: !!k.profileComplete, label: 'Profil lengkap (logo, website, alamat)', action: () => setSheet('profil') },
    { ok: !!brand.twoFA, label: 'Autentikasi dua langkah (2FA)', action: () => setSheet('2fa') },
  ]

  const resubmit = () => {
    update({ kyb: { status: 'diproses', note: '', submittedAt: new Date().toISOString() } })
    showToast('Pengajuan dikirim ulang ke admin')
  }

  const verifyOwner = () =>
    simulate(() => {
      update({ kyb: { ownership: { method, value: handle.trim(), verified: true } } })
      setSheet(null)
      showToast('Kepemilikan merek terverifikasi')
    })

  const saveProfile = () => {
    update({ website: prof.website, address: prof.address, kyb: { profileComplete: true } })
    setSheet(null)
    showToast('Profil brand dilengkapi')
  }

  const enable2fa = () =>
    simulate(() => {
      update({ twoFA: true })
      setOtp('')
      setSheet(null)
      showToast('2FA diaktifkan')
    })

  return (
    <Screen className="pb-cta" footer={k.status === 'ditolak' ? <div className="cta-bar"><button className="btn btn-primary grow" onClick={resubmit}>Perbaiki & kirim ulang</button></div> : null}>
      <TopBar title="Verifikasi Usaha" />
      <div className="pad" style={{ paddingTop: 8 }}>
        <div className={`hero ${st.cls}`} style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 44 }}>{st.emoji}</div>
          <h1 className="h1 mt8">{st.title}</h1>
          <p className="muted-w small mt8" style={{ lineHeight: 1.55 }}>{st.text}</p>
          {k.status === 'lolos' && k.verifiedAt && <p className="xs muted-w mt8"><BadgeCheck size={13} style={{ verticalAlign: -2 }} /> Terverifikasi sejak {tanggal(k.verifiedAt)}</p>}
          {k.status === 'diproses' && k.submittedAt && <p className="xs muted-w mt8"><Clock size={13} style={{ verticalAlign: -2 }} /> Dikirim {tanggal(k.submittedAt)}</p>}
        </div>

        {k.status === 'ditolak' && (
          <div className="banner danger mt12">
            <ShieldAlert size={18} style={{ flexShrink: 0 }} />
            <span><b>Catatan admin:</b> {k.note || 'Dokumen tidak dapat diverifikasi.'}</span>
          </div>
        )}

        <div className="section-head"><h2>Kelengkapan Data</h2><span className="xs muted bold">{items.filter((i) => i.ok).length}/{items.length}</span></div>
        <div className="menu-group">
          {items.map((it) => (
            <div key={it.label} className="list-item">
              <span className="list-ic" style={{ background: it.ok ? 'var(--success-50)' : 'var(--danger-50)', color: it.ok ? 'var(--success)' : 'var(--danger)' }}>
                {it.ok ? <Check size={20} strokeWidth={3} /> : <X size={20} strokeWidth={3} />}
              </span>
              <span className="grow">
                <span className="bold small" style={{ display: 'block' }}>{it.label}</span>
                {it.sub && <span className="xs muted">{it.sub}</span>}
              </span>
              {!it.ok && it.action && <button className="btn sm btn-soft" onClick={it.action}>Lengkapi</button>}
            </div>
          ))}
        </div>

        <div className="section-head"><h2>Kuota Quest</h2></div>
        <div className="card">
          <div className="row between">
            <div>
              <div className="xs muted bold">Kuota quest aktifmu</div>
              <div className="px" style={{ fontSize: 22, color: 'var(--primary)' }}>{quota}</div>
            </div>
            <span className="badge teal">Skor KYB {score}/3</span>
          </div>
          <p className="xs muted mt8 mb12">Semakin lengkap semakin banyak quest. Kuota akhir = yang terkecil antara paket dan tingkat KYB.</p>
          {KYB_TIERS.map((t, i) => {
            const reached = score >= t.min
            const current = reached && (i === KYB_TIERS.length - 1 || score < KYB_TIERS[i + 1].min)
            return (
              <div key={t.label} className="row" style={{ padding: '8px 0', borderTop: i ? '1px solid var(--line)' : 0, opacity: reached ? 1 : 0.55 }}>
                <span className={`check-dot ${reached ? 'ok' : 'na'}`}>{reached ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
                <span className="grow small bold">{t.label}</span>
                <span className={`xs bold ${current ? 'text-primary' : 'muted'}`}>{t.limit === Infinity ? 'Sesuai paket' : `${t.limit} quest`}{current ? ' · kamu' : ''}</span>
              </div>
            )
          })}
        </div>

        <div className="section-head"><h2>Keamanan & Tinjauan</h2></div>
        <div className="card">
          <div className="row">
            <ShieldCheck size={20} color={brand.twoFA ? 'var(--success)' : 'var(--warning)'} />
            <div className="grow">
              <div className="bold small">2FA {brand.twoFA ? 'aktif' : 'belum aktif'}</div>
              <div className="xs muted">Wajib untuk akun brand pengelola escrow.</div>
            </div>
          </div>
          <div className="divider" />
          <div className="row top">
            <Globe size={20} color={brand.firstQuestApproved ? 'var(--success)' : 'var(--teal)'} />
            <div className="grow">
              <div className="bold small">Quest pertama ditinjau admin sebelum tayang</div>
              <div className="xs muted mt4" style={{ lineHeight: 1.5 }}>
                {brand.firstQuestApproved ? 'Quest pertamamu sudah disetujui. Quest berikutnya tayang langsung.' : 'Quest pertamamu belum disetujui. Setelah disetujui, quest berikutnya tayang langsung.'}
              </div>
            </div>
            <span className={`badge ${brand.firstQuestApproved ? 'success' : 'warning'}`}>{brand.firstQuestApproved ? 'Disetujui' : 'Belum'}</span>
          </div>
        </div>
      </div>

      <Sheet open={sheet === 'owner'} onClose={() => !busy && setSheet(null)} title="Verifikasi Kepemilikan Merek" subtitle="Pasang kode verifikasi lalu kami cek otomatis.">
        <div className="select-grid three mb12">
          {[['domain', 'Domain'], ['instagram', 'Instagram'], ['tiktok', 'TikTok']].map(([id, l]) => (
            <button key={id} className={`select-tile ${method === id ? 'active' : ''}`} onClick={() => setMethod(id)} style={{ justifyContent: 'center' }}>{l}</button>
          ))}
        </div>
        <div className="card flat">
          <div className="px" style={{ color: 'var(--teal)', fontSize: 15, wordBreak: 'break-all' }}>{code}</div>
          <p className="xs ink2 mt8" style={{ lineHeight: 1.5 }}>{method === 'domain' ? 'Tambahkan sebagai DNS TXT record atau meta tag di website.' : 'Tempel di bio akun resmi kamu.'}</p>
        </div>
        <label className="field mt12">
          <span>{method === 'domain' ? 'Domain website' : 'Username'}</span>
          <input className="input" value={handle} onChange={(e) => setHandle(e.target.value)} placeholder={method === 'domain' ? 'namabrand.id' : '@namabrand'} />
        </label>
        <button className="btn btn-primary block" disabled={busy || handle.trim().length < 3} onClick={verifyOwner}>
          {busy ? <><span className="spinner" /> Memeriksa…</> : 'Cek verifikasi'}
        </button>
      </Sheet>

      <Sheet open={sheet === 'profil'} onClose={() => setSheet(null)} title="Lengkapi Profil Brand" subtitle="Profil lengkap membuka kuota quest tertinggi.">
        {prof.logo ? (
          <div className="file-row mb16"><Check size={16} color="var(--success)" /><span className="grow">logo-brand.png ✓</span></div>
        ) : (
          <button className="upload teal mb16" onClick={() => setProf((p) => ({ ...p, logo: true }))}>Unggah logo brand</button>
        )}
        <label className="field">
          <span>Website</span>
          <input className="input" placeholder="https://namabrand.id" value={prof.website} onChange={(e) => setProf((p) => ({ ...p, website: e.target.value }))} />
        </label>
        <label className="field">
          <span>Alamat usaha</span>
          <textarea className="input" placeholder="Alamat lengkap kantor / gerai utama" value={prof.address} onChange={(e) => setProf((p) => ({ ...p, address: e.target.value }))} style={{ minHeight: 76 }} />
        </label>
        <button className="btn btn-primary block" disabled={!prof.logo || !prof.website.trim() || !prof.address.trim()} onClick={saveProfile}>Simpan Profil</button>
      </Sheet>

      <Sheet open={sheet === '2fa'} onClose={() => !busy && setSheet(null)} title="Aktifkan 2FA" subtitle="Masukkan 6 digit kode dari aplikasi authenticator.">
        <input className="input center mb8" inputMode="numeric" maxLength={6} placeholder="••••••" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} style={{ fontSize: 24, letterSpacing: '0.4em', fontWeight: 800, height: 58 }} />
        <p className="xs muted mb16">Demo: masukkan 6 digit angka apa saja.</p>
        <button className="btn btn-primary block" disabled={otp.length < 6 || busy} onClick={enable2fa}>
          {busy ? <><span className="spinner" /> Memeriksa…</> : 'Aktifkan'}
        </button>
      </Sheet>
    </Screen>
  )
}
