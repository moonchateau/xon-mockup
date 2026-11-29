import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Check, Minus, Plus, ShieldAlert, Sparkles, Trash2, X } from 'lucide-react'
import { CITIES, DIFFICULTY_LABEL, KATEGORI, LEVELS, PROOF_TYPES, RULES, TEMPLATES, XP_BY_DIFFICULTY, kategoriById, moderate, packageById } from '../../data/mock'
import { useBrandFinance, useMe, useQuestHelpers, useStore } from '../../store/AppStore'
import { angka, durasi, hariIni, rupiah, rupiahSingkat, tanggal, toInputDate, uid } from '../../utils/format'
import { Screen } from '../../components/Layout'
import { Avatar, BrandName, Empty, MapView, Sheet, Tier, TopBar, XpTag } from '../../components/ui'

const STEPS = ['Info', 'Tugas & Bukti', 'Lokasi & Kuota', 'Reward & Escrow', 'Tinjau']

const CONTOH = {
  title: 'Foto Estetik Interior Gerai Baru Kopi Senja',
  goal: 'Mengumpulkan konten UGC untuk pembukaan gerai baru',
  category: 'konten',
  description: 'Kami membuka gerai baru di Jatinegara! Kunjungi gerai, ambil foto interior dan menu yang estetik, lalu unggah ke Instagram dengan caption menarik.',
  online: false,
  location: 'Kopi Senja Jatinegara',
  radius: 150,
  objectives: ['Kunjungi gerai Kopi Senja Jatinegara', 'Ambil min. 5 foto interior & menu', 'Unggah 1 post carousel di Instagram', 'Tag @kopisenja.id dan lokasi gerai'],
  requirements: ['Akun Instagram publik (min. 500 pengikut)', 'Domisili Jakarta Timur atau sekitarnya'],
  proof: { photo: true, video: false, gps: true, text: false, link: true },
  proofExample: 'Foto interior di dalam gerai (GPS aktif) + tautan post carousel Instagram yang sudah tayang.',
  slots: 6,
  reward: 125000,
  difficulty: 'sedang',
  durationMin: 60,
}

function ListEditor({ items, onChange, placeholder, numbered }) {
  const [draft, setDraft] = useState('')
  const add = () => {
    if (!draft.trim()) return
    onChange([...items, draft.trim()])
    setDraft('')
  }
  return (
    <>
      {items.map((it, i) => (
        <div key={i} className="file-row mb8" style={{ alignItems: 'flex-start' }}>
          <span className="px" style={{ width: 22, height: 22, borderRadius: 6, display: 'grid', placeItems: 'center', flexShrink: 0, fontSize: 11, background: numbered ? 'var(--primary-50)' : 'var(--success-50)', color: numbered ? 'var(--primary)' : 'var(--success)' }}>
            {numbered ? i + 1 : <Check size={13} strokeWidth={3} />}
          </span>
          <span className="grow" style={{ fontWeight: 500, lineHeight: 1.45 }}>
            {it}
          </span>
          <button className="muted" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Hapus">
            <X size={16} />
          </button>
        </div>
      ))}
      <div className="row" style={{ gap: 8 }}>
        <input className="input grow" placeholder={placeholder} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button className="icon-btn" style={{ width: 50, height: 50, borderRadius: 12, background: 'var(--primary)', color: 'var(--primary-ink)' }} onClick={add} aria-label="Tambah">
          <Plus size={20} />
        </button>
      </div>
    </>
  )
}

export default function BuatQuest() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const nav = useNavigate()
  const { dispatch, showToast } = useStore()
  const { brand, brandId } = useMe()
  const { quest: getQuest } = useQuestHelpers()
  const fin = useBrandFinance()
  const existing = id ? getQuest(id) : null
  const pkg = packageById(brand.package)

  const [step, setStep] = useState(existing ? 0 : -1)
  const [fromTemplate, setFromTemplate] = useState(false)
  const [showTemplates, setShowTemplates] = useState(params.get('template') === '1')
  const [exitSheet, setExitSheet] = useState(false)
  const [f, setF] = useState(
    () =>
      existing || {
        title: '',
        goal: '',
        category: '',
        description: '',
        online: false,
        location: '',
        radius: 150,
        objectives: [],
        requirements: [],
        proof: { photo: true, video: false, gps: true, text: false, link: false },
        proofExample: '',
        startDate: hariIni(0),
        endDate: hariIni(14),
        durationMin: 30,
        slots: 5,
        minLevel: 'bronze',
        difficulty: 'mudah',
        reward: 0,
        playerFilter: { city: '', minRating: 0 },
      },
  )
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }))

  /* ---------- Gate: wajib lolos KYB ---------- */
  if (brand.kyb?.status !== 'lolos')
    return (
      <Screen>
        <TopBar title="Buat Quest" />
        <Empty
          emoji="🛡️"
          title="Verifikasi usaha dulu"
          text={brand.kyb?.status === 'diproses' ? 'Pengajuan KYB kamu sedang ditinjau Admin XON. Setelah lolos, kamu mendapat badge Brand Terverifikasi dan bisa memasang quest.' : 'Brand wajib lolos verifikasi usaha (NIB, NPWP, akta) dan kepemilikan merek sebelum memasang quest.'}
          action={
            <button className="btn btn-primary" onClick={() => nav('/b/kyb')}>
              Lihat Status KYB
            </button>
          }
        />
      </Screen>
    )

  const minReward = brand.badBrand ? RULES.badBrandMinReward : RULES.minReward
  const total = f.slots * f.reward
  const fee = Math.round(total * RULES.feeRate)
  const grand = total + fee
  const enough = fin.balance >= grand
  const quotaFull = fin.activeCount >= fin.quota && (!existing || !['aktif', 'ditinjau_admin'].includes(existing.status))
  const violations = moderate([f.title, f.goal, f.description, ...f.objectives, ...f.requirements].join(' '))
  const proofCount = Object.values(f.proof).filter(Boolean).length
  const k = f.category ? kategoriById(f.category) : null

  const valid = [
    f.title.trim().length >= 5 && f.goal.trim().length >= 5 && f.category && f.description.trim().length >= 10,
    f.objectives.length > 0 && f.requirements.length > 0 && proofCount > 0 && f.proofExample.trim().length >= 5,
    (f.online || (f.location.trim() && f.radius)) && f.slots > 0 && new Date(f.endDate) >= new Date(f.startDate),
    f.reward >= minReward,
    enough && violations.length === 0 && !quotaFull,
  ]

  const applyTemplate = (t) => {
    setF((s) => ({
      ...s,
      title: `${t.title} — ${brand.name}`,
      goal: t.goal,
      category: t.category,
      description: t.description,
      online: t.online,
      location: t.online ? 'Online' : brand.city,
      objectives: t.objectives,
      requirements: t.requirements,
      proof: t.proof,
      proofExample: t.proofExample,
      reward: Math.max(t.reward, minReward),
      difficulty: t.difficulty,
      durationMin: t.durationMin,
      slots: t.slots,
      template: t.id,
    }))
    setFromTemplate(true)
    setStep(2)
  }

  const save = (status) => {
    const quest = {
      baseFilled: 0,
      createdAt: new Date().toISOString(),
      mapPos: f.online ? null : f.mapPos || { x: 38 + Math.round(Math.random() * 24), y: 28 + Math.round(Math.random() * 20) },
      distanceKm: f.online ? null : f.distanceKm ?? Math.round((1 + Math.random() * 3) * 10) / 10,
      funded: false,
      ...f,
      location: f.online ? 'Online' : f.location,
      xp: XP_BY_DIFFICULTY[f.difficulty],
      id: existing?.id || uid('q'),
      brandId,
      status,
    }
    dispatch({ type: 'SAVE_QUEST', quest })
    if (status === 'draf') {
      showToast('Quest disimpan sebagai draf')
      nav('/b/quest?tab=draf', { replace: true })
      return
    }
    const first = !brand.firstQuestApproved
    nav('/sukses', {
      replace: true,
      state: {
        emoji: first ? '🕵️' : '📢',
        title: first ? 'Dikirim untuk ditinjau admin' : 'Quest tayang!',
        text: first
          ? `Ini quest pertamamu, jadi Admin XON meninjaunya dulu sebelum tayang. Escrow ${rupiah(total)} sudah terkunci dan dikembalikan jika quest ditolak.`
          : `"${quest.title}" sudah tayang. Escrow ${rupiah(total)} terkunci dan reward otomatis dibayarkan ke player saat bukti disetujui.`,
        primary: { label: 'Kelola Quest', to: `/b/quest/${quest.id}` },
        secondary: { label: 'Kembali ke Beranda', to: '/b/beranda' },
        confetti: !first,
      },
    })
  }

  const back = () => {
    if (step > 0 && !(fromTemplate && step === 2)) setStep(step - 1)
    else if (fromTemplate && step === 2) {
      setFromTemplate(false)
      setStep(-1)
      setShowTemplates(true)
    } else if (step === 0 && !existing) setStep(-1)
    else setExitSheet(true)
  }

  /* ---------- Pilih cara mulai ---------- */
  if (step === -1)
    return (
      <Screen className="pb-nav">
        <TopBar title="Buat Quest Baru" onBack={() => nav(-1)} />
        <div className="pad">
          {!showTemplates ? (
            <>
              <p className="ink2 mb16" style={{ lineHeight: 1.55 }}>
                Mau mulai dari mana?
              </p>
              <button className="role-card mb12" onClick={() => setShowTemplates(true)}>
                <span className="em" style={{ background: 'var(--teal-50)' }}>
                  ⚡
                </span>
                <span className="grow">
                  <span className="h3" style={{ display: 'block' }}>
                    Template UMKM
                  </span>
                  <span className="small ink2">Siap pakai, selesai dalam 3 langkah. Cocok untuk usaha kecil.</span>
                </span>
              </button>
              <button className="role-card" onClick={() => setStep(0)}>
                <span className="em">✏️</span>
                <span className="grow">
                  <span className="h3" style={{ display: 'block' }}>
                    Buat dari awal
                  </span>
                  <span className="small ink2">Atur semua detail: tujuan, tugas, radius, level, kriteria bukti.</span>
                </span>
              </button>
            </>
          ) : (
            <>
              <div className="row between mb12">
                <span className="bold">Pilih template</span>
                <button className="link" onClick={() => setStep(0)}>
                  Buat dari awal
                </button>
              </div>
              <div className="stack">
                {TEMPLATES.map((t) => (
                  <button key={t.id} className="card tap" onClick={() => applyTemplate(t)}>
                    <div className="row">
                      <span className="qcover" style={{ background: 'var(--surface-2)', width: 46, height: 46, fontSize: 22 }}>
                        {t.emoji}
                      </span>
                      <div className="grow">
                        <div className="bold">{t.name}</div>
                        <div className="xs muted">{t.goal}</div>
                      </div>
                    </div>
                    <div className="row between mt12 xs bold">
                      <span className="muted">
                        {t.online ? '🌐 Online' : '📍 Di lokasi'} · ±{durasi(t.durationMin)} · {t.slots} slot
                      </span>
                      <span className="text-primary">mulai {rupiahSingkat(t.reward)}</span>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="banner info mt16">
            <span>ℹ️</span>
            <div>
              Quest aktif: <b>{fin.activeCount}</b> dari kuota <b>{fin.quota === Infinity ? '∞' : fin.quota}</b> (paket {pkg.name} & kelengkapan KYB).
            </div>
          </div>
        </div>
      </Screen>
    )

  const visibleSteps = fromTemplate ? [2, 3, 4] : [0, 1, 2, 3, 4]
  const pos = visibleSteps.indexOf(step)

  return (
    <Screen
      className="pb-cta"
      footer={
        <div className="cta-bar">
          {step === 4 ? (
            <>
              <button className="btn btn-ghost" onClick={() => save('draf')}>
                Draf
              </button>
              <button className="btn btn-primary grow" disabled={!valid[4]} onClick={() => save('aktif')}>
                {brand.firstQuestApproved ? 'Danai Escrow & Tayangkan' : 'Danai & Kirim ke Admin'}
              </button>
            </>
          ) : (
            <button className="btn btn-primary grow" disabled={!valid[step]} onClick={() => setStep(step + 1)}>
              Lanjut · {STEPS[step + 1]}
            </button>
          )}
        </div>
      }
    >
      <TopBar
        title={existing ? 'Edit Draf Quest' : fromTemplate ? 'Template UMKM' : 'Buat Quest Baru'}
        variant="surface"
        onBack={back}
        right={
          step === 0 && !existing ? (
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
          {visibleSteps.map((s, i) => (
            <i key={s} className={i <= pos ? 'on' : ''} />
          ))}
        </div>
        <div className="row between mt8 xs bold">
          <span className="text-primary">
            Langkah {pos + 1} dari {visibleSteps.length}
          </span>
          <span className="muted">{STEPS[step]}</span>
        </div>
      </div>

      <div className="pad" style={{ paddingTop: 18 }} key={step}>
        <div className="anim-rise">
          {step === 0 && (
            <>
              <label className="field">
                <span>Judul quest</span>
                <input className="input" placeholder="Contoh: Review menu baru di gerai kami" value={f.title} onChange={(e) => set('title', e.target.value)} />
              </label>
              <label className="field">
                <span>Tujuan</span>
                <input className="input" placeholder="Contoh: Meningkatkan awareness menu baru" value={f.goal} onChange={(e) => set('goal', e.target.value)} />
              </label>
              <div className="field">
                <span>Kategori</span>
                <div className="select-grid">
                  {KATEGORI.map((c) => (
                    <button key={c.id} className={`select-tile ${f.category === c.id ? 'active' : ''}`} onClick={() => set('category', c.id)}>
                      <span style={{ fontSize: 20 }}>{c.emoji}</span> {c.label}
                    </button>
                  ))}
                </div>
              </div>
              <label className="field">
                <span>Deskripsi</span>
                <textarea className="input" placeholder="Jelaskan apa yang harus dilakukan player dan hasil yang kamu harapkan…" value={f.description} onChange={(e) => set('description', e.target.value)} />
              </label>
              <div className="banner warning">
                <ShieldAlert size={16} style={{ flexShrink: 0 }} />
                <div>Dilarang: judi, pinjol ilegal, MLM, konten dewasa, dan meminta player membayar di muka. Quest seperti ini otomatis terblokir.</div>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div className="field">
                <span>Rincian tugas</span>
                <p className="xs muted mb12" style={{ marginTop: -2 }}>
                  Player mencentang setiap tugas sebagai progres.
                </p>
                <ListEditor items={f.objectives} onChange={(v) => set('objectives', v)} placeholder="Tambah tugas…" numbered />
              </div>
              <div className="field mt20">
                <span>Syarat player</span>
                <ListEditor items={f.requirements} onChange={(v) => set('requirements', v)} placeholder="Tambah syarat…" />
              </div>
              <div className="field mt20">
                <span>Kriteria bukti</span>
                <div className="select-grid">
                  {PROOF_TYPES.map((t) => (
                    <button key={t.id} className={`select-tile ${f.proof[t.id] ? 'active' : ''}`} disabled={t.id === 'gps' && f.online} onClick={() => set('proof', { ...f.proof, [t.id]: !f.proof[t.id] })}>
                      <span>{t.emoji}</span> {t.label}
                    </button>
                  ))}
                </div>
                <div className="hint">Foto & video hanya bisa diambil langsung dari kamera. Waktu tercatat otomatis.</div>
              </div>
              <label className="field">
                <span>Contoh bukti yang diharapkan</span>
                <textarea className="input" style={{ minHeight: 80 }} placeholder="Contoh: Foto produk di dalam toko + tautan ulasan yang sudah tayang" value={f.proofExample} onChange={(e) => set('proofExample', e.target.value)} />
              </label>
            </>
          )}

          {step === 2 && (
            <>
              <div className="field">
                <span>Lokasi</span>
                <div className="select-grid mb8">
                  <button className={`select-tile ${!f.online ? 'active' : ''}`} onClick={() => setF((s) => ({ ...s, online: false, proof: { ...s.proof, gps: true }, location: s.location === 'Online' ? '' : s.location }))}>
                    📍 Di lokasi
                  </button>
                  <button className={`select-tile ${f.online ? 'active' : ''}`} onClick={() => setF((s) => ({ ...s, online: true, proof: { ...s.proof, gps: false } }))}>
                    🌐 Online
                  </button>
                </div>
                {!f.online && (
                  <>
                    <input className="input" placeholder="Nama tempat / alamat (tempat umum)" value={f.location === 'Online' ? '' : f.location} onChange={(e) => set('location', e.target.value)} />
                    <div className="small bold mt12 mb8">Radius bukti GPS</div>
                    <div className="row wrap" style={{ gap: 8 }}>
                      {[50, 100, 150, 300, 500].map((r) => (
                        <button key={r} className={`chip ${f.radius === r ? 'active' : ''}`} onClick={() => set('radius', r)}>
                          {r} m
                        </button>
                      ))}
                    </div>
                    <div className="mt12">
                      <MapView height={150} me={null} pins={[{ id: 'x', x: 50, y: 48, label: '📍' }]} radius={{ x: 50, y: 50, size: Math.min(180, 30 + f.radius / 3) }} legend={`Radius ${f.radius} m`} />
                    </div>
                    <p className="xs muted mt8">Quest offline hanya boleh di tempat umum demi keselamatan player.</p>
                  </>
                )}
              </div>
              <div className="row" style={{ gap: 10 }}>
                <label className="field grow">
                  <span>Mulai</span>
                  <input className="input" type="date" value={toInputDate(f.startDate)} onChange={(e) => set('startDate', new Date(e.target.value).toISOString())} />
                </label>
                <label className="field grow">
                  <span>Deadline</span>
                  <input className="input" type="date" value={toInputDate(f.endDate)} onChange={(e) => set('endDate', new Date(e.target.value).toISOString())} />
                </label>
              </div>
              {new Date(f.endDate) < new Date(f.startDate) && <p className="xs text-danger" style={{ marginTop: -8, marginBottom: 12 }}>Deadline harus setelah tanggal mulai.</p>}
              <div className="field">
                <span>Estimasi durasi pengerjaan</span>
                <div className="row wrap" style={{ gap: 8 }}>
                  {[15, 30, 60, 120, 240, 480].map((m) => (
                    <button key={m} className={`chip ${f.durationMin === m ? 'active' : ''}`} onClick={() => set('durationMin', m)}>
                      {durasi(m)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span>Kuota (slot player)</span>
                <div className="stepper">
                  <button onClick={() => set('slots', Math.max(1, f.slots - 1))} aria-label="Kurangi">
                    <Minus size={20} />
                  </button>
                  <span className="val">{f.slots} player</span>
                  <button onClick={() => set('slots', Math.min(100, f.slots + 1))} aria-label="Tambah">
                    <Plus size={20} />
                  </button>
                </div>
                <div className="hint">Slot terkunci untuk player yang mengambil sampai deadline.</div>
              </div>
              <div className="field">
                <span>Level minimum player</span>
                <div className="select-grid">
                  {LEVELS.map((l) => (
                    <button key={l.id} className={`select-tile ${f.minLevel === l.id ? 'active' : ''}`} onClick={() => set('minLevel', l.id)}>
                      {l.emoji} {l.name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span>Filter player (paket {pkg.name})</span>
                <select className="input" value={f.playerFilter?.city || ''} onChange={(e) => set('playerFilter', { ...f.playerFilter, city: e.target.value })}>
                  <option value="">Semua kota</option>
                  {CITIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                {pkg.filters.includes('Rating minimum') ? (
                  <div className="row wrap mt8" style={{ gap: 8 }}>
                    {[0, 4, 4.5, 4.8].map((r) => (
                      <button key={r} className={`chip ${(f.playerFilter?.minRating || 0) === r ? 'active' : ''}`} onClick={() => set('playerFilter', { ...f.playerFilter, minRating: r })}>
                        {r ? `Rating ≥ ${String(r).replace('.', ',')}` : 'Semua rating'}
                      </button>
                    ))}
                  </div>
                ) : (
                  <button className="hint text-teal" onClick={() => nav('/b/paket')}>
                    Filter rating & badge tersedia di paket Pro/Bisnis →
                  </button>
                )}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="field">
                <span>Tingkat kesulitan (menentukan XP)</span>
                <div className="select-grid three">
                  {Object.keys(XP_BY_DIFFICULTY).map((d) => (
                    <button key={d} className={`select-tile ${f.difficulty === d ? 'active' : ''}`} style={{ flexDirection: 'column', gap: 4 }} onClick={() => set('difficulty', d)}>
                      {DIFFICULTY_LABEL[d]}
                      <XpTag xp={XP_BY_DIFFICULTY[d]} />
                    </button>
                  ))}
                </div>
              </div>
              <label className="field">
                <span>Reward per player</span>
                <div className="input-wrap">
                  <span className="prefix">Rp</span>
                  <input
                    className={`input with-prefix ${f.reward && f.reward < minReward ? 'error' : ''}`}
                    style={{ fontSize: 20, fontWeight: 800, height: 58 }}
                    inputMode="numeric"
                    placeholder="0"
                    value={f.reward ? f.reward.toLocaleString('id-ID') : ''}
                    onChange={(e) => set('reward', angka(e.target.value))}
                  />
                </div>
                <div className={`hint ${f.reward && f.reward < minReward ? 'text-danger' : ''}`}>
                  Minimal {rupiah(minReward)}
                  {brand.badBrand ? ' (dinaikkan karena label BAD BRAND)' : ''}
                </div>
              </label>
              <div className="chips" style={{ marginTop: -6 }}>
                {[30000, 50000, 100000, 150000, 250000].map((v) => (
                  <button key={v} className={`chip ${f.reward === v ? 'active' : ''}`} onClick={() => set('reward', v)}>
                    {rupiahSingkat(v)}
                  </button>
                ))}
              </div>
              <div className="card mt20">
                <div className="bold small mb8">Rincian dana</div>
                <div className="kv">
                  <span>Reward × kuota</span>
                  <span>
                    {rupiah(f.reward)} × {f.slots}
                  </span>
                </div>
                <div className="kv">
                  <span>🔒 Escrow terkunci</span>
                  <span>{rupiah(total)}</span>
                </div>
                <div className="kv">
                  <span>Biaya layanan ({Math.round(RULES.feeRate * 100)}%)</span>
                  <span>{rupiah(fee)}</span>
                </div>
                <div className="divider" style={{ margin: '10px 0' }} />
                <div className="row between">
                  <span className="bold">Total dibayar</span>
                  <span className="h2 text-primary">{rupiah(grand)}</span>
                </div>
                <div className="row between xs mt8">
                  <span className="muted bold">Saldo brand</span>
                  <span className={`bold ${enough ? 'text-success' : 'text-danger'}`}>{rupiah(fin.balance)}</span>
                </div>
              </div>
              {!enough && (
                <div className="banner warning mt12">
                  <span>⚠️</span>
                  <div>
                    Saldo kurang {rupiah(grand - fin.balance)}.{' '}
                    <button className="bold" style={{ textDecoration: 'underline' }} onClick={() => nav('/b/topup')}>
                      Top up via transfer/VA/e-wallet
                    </button>
                  </div>
                </div>
              )}
              <div className="banner teal mt12">
                <span>🔒</span>
                <div>Dana dikunci per quest di mitra pembayaran berlisensi sampai quest selesai. Saat bukti disetujui, reward otomatis dibayarkan ke player. Sisa slot dikembalikan saat quest ditutup.</div>
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ background: `linear-gradient(135deg, ${k?.color}33, ${k?.color}0d)`, padding: '16px', fontSize: 38 }}>{k?.emoji}</div>
                <div style={{ padding: 16 }}>
                  <div className="row">
                    <Avatar name={brand.name} color={brand.color} size={26} square />
                    <BrandName brand={brand} size="xs" />
                    <span className="badge primary" style={{ marginLeft: 'auto' }}>
                      {k?.label}
                    </span>
                  </div>
                  <h2 className="h3 mt12">{f.title}</h2>
                  <p className="small ink2 mt4">🎯 {f.goal}</p>
                  <div className="info-grid mt12">
                    {[
                      ['Reward', rupiah(f.reward)],
                      ['XP', `+${XP_BY_DIFFICULTY[f.difficulty]} XP`],
                      ['Kuota', `${f.slots} player`],
                      ['Deadline', tanggal(f.endDate)],
                      ['Lokasi', f.online ? 'Online' : `${f.location} · ${f.radius} m`],
                      ['Durasi', `±${durasi(f.durationMin)}`],
                    ].map(([a, b]) => (
                      <div key={a} className="info-tile" style={{ background: 'var(--surface-2)', border: 0 }}>
                        <div className="k">{a}</div>
                        <div className="v ellipsis" style={{ fontSize: 13.5 }}>
                          {b}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="row wrap mt12" style={{ gap: 6 }}>
                    <Tier level={f.minLevel} />
                    {PROOF_TYPES.filter((t) => f.proof[t.id]).map((t) => (
                      <span key={t.id} className="badge teal">
                        {t.emoji} {t.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="card mt12">
                <div className="bold small mb8">Moderasi otomatis</div>
                {violations.length === 0 ? (
                  <div className="check-row">
                    <span className="check-dot ok">
                      <Check size={14} strokeWidth={3} />
                    </span>
                    <span className="grow">Tidak ada konten terlarang terdeteksi</span>
                  </div>
                ) : (
                  <div className="banner danger">
                    <span>⛔</span>
                    <div>
                      <b>Quest diblokir otomatis:</b> terdeteksi {violations.join(', ')}. Ubah judul/deskripsi/tugas.{' '}
                      <button className="bold" style={{ textDecoration: 'underline' }} onClick={() => setStep(fromTemplate ? 2 : 0)}>
                        Perbaiki
                      </button>
                    </div>
                  </div>
                )}
                {quotaFull && (
                  <div className="banner warning mt8">
                    <span>📦</span>
                    <div>
                      Kuota quest aktif penuh ({fin.activeCount}/{fin.quota}).{' '}
                      <button className="bold" style={{ textDecoration: 'underline' }} onClick={() => nav('/b/paket')}>
                        Upgrade paket
                      </button>{' '}
                      atau lengkapi KYB.
                    </div>
                  </div>
                )}
              </div>

              {[
                ['Tugas', f.objectives, fromTemplate ? null : 1],
                ['Syarat', f.requirements, fromTemplate ? null : 1],
              ].map(([label, items, s]) => (
                <div key={label} className="card mt12">
                  <div className="row between mb8">
                    <span className="bold small">
                      {label} ({items.length})
                    </span>
                    {s !== null && (
                      <button className="link" onClick={() => setStep(s)}>
                        Ubah
                      </button>
                    )}
                  </div>
                  {items.map((o, i) => (
                    <div key={i} className="bullet small">
                      • {o}
                    </div>
                  ))}
                </div>
              ))}

              <div className="card mt12">
                <div className="kv">
                  <span>Total dibayar (escrow + biaya)</span>
                  <span className="text-primary">{rupiah(grand)}</span>
                </div>
                <div className="kv">
                  <span>Saldo setelahnya</span>
                  <span className={enough ? '' : 'text-danger'}>{rupiah(fin.balance - grand)}</span>
                </div>
              </div>
              {!brand.firstQuestApproved && (
                <div className="banner info mt12">
                  <span>🕵️</span>
                  <div>Ini quest pertamamu. Admin XON meninjaunya dulu sebelum tayang (biasanya &lt; 24 jam).</div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <Sheet open={exitSheet} onClose={() => setExitSheet(false)} title="Keluar dari pembuatan quest?" subtitle="Perubahan yang belum disimpan akan hilang.">
        <div className="stack mt8">
          <button
            className="btn btn-soft block"
            disabled={!f.title.trim() || !f.category}
            onClick={() => {
              setExitSheet(false)
              save('draf')
            }}
          >
            Simpan sebagai Draf
          </button>
          <button className="btn btn-danger-soft block" onClick={() => nav(-1)}>
            <Trash2 size={16} /> Buang & Keluar
          </button>
        </div>
      </Sheet>
    </Screen>
  )
}
