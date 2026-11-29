import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Camera, Check, ChevronRight, Clock, Gavel, Link2, MapPin, Send, Siren, Trash2, Video } from 'lucide-react'
import { RULES } from '../../data/mock'
import { useMe, useQuestHelpers, useStore } from '../../store/AppStore'
import { labelSisaHari, labelSisaJam, rupiah, tanggal, tanggalJam, waktuLalu } from '../../utils/format'
import { Screen } from '../../components/Layout'
import { AutoChecks, Avatar, BrandName, Empty, MapView, ProgressBar, ProofThumbs, Sheet, Stars, StatusBadge, TopBar, XpTag } from '../../components/ui'
import { QuestCover } from '../../components/QuestCard'

const GPS_TEXT = '-6.1944, 106.8890'
const STEPS = ['Diambil', 'Bukti', 'Cek otomatis', 'Review', 'Reward']

/** Overlay saat cek otomatis berjalan */
function CheckingOverlay({ quest, onDone }) {
  const items = [quest.proof.gps ? 'Radius GPS' : null, 'Waktu pengambilan', 'Hash foto duplikat', 'Kelengkapan bukti (AI)'].filter(Boolean)
  const [n, setN] = useState(0)
  useEffect(() => {
    if (n < items.length) {
      const t = setTimeout(() => setN(n + 1), 550)
      return () => clearTimeout(t)
    }
    const t = setTimeout(onDone, 450)
    return () => clearTimeout(t)
  }, [n]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <div className="sheet-backdrop" />
      <div className="sheet" style={{ paddingTop: 24 }}>
        <h3 className="px" style={{ fontWeight: 700 }}>Cek otomatis…</h3>
        <p className="small muted mb12">Bukti diperiksa sebelum dikirim ke brand.</p>
        {items.map((it, i) => (
          <div key={it} className="check-row">
            {i < n ? (
              <span className="check-dot ok">
                <Check size={14} strokeWidth={3} />
              </span>
            ) : i === n ? (
              <span className="spinner" />
            ) : (
              <span className="check-dot wait" />
            )}
            <span className={`grow ${i > n ? 'muted' : ''}`}>{it}</span>
            {i < n && <span className="xs bold text-success">Lolos</span>}
          </div>
        ))}
      </div>
    </>
  )
}

export default function Kerjakan() {
  const { pid } = useParams()
  const nav = useNavigate()
  const { dispatch, showToast } = useStore()
  const { playerId } = useMe()
  const { participation, quest: getQuest, brandOf } = useQuestHelpers()
  const p = participation(pid)
  const [photos, setPhotos] = useState([])
  const [video, setVideo] = useState(null)
  const [text, setText] = useState(p?.proof?.text || '')
  const [link, setLink] = useState(p?.proof?.link || '')
  const [gps, setGps] = useState(null) // null | 'cari' | 'ok'
  const [consent, setConsent] = useState(false)
  const [camera, setCamera] = useState(null) // 'photo' | 'video'
  const [checking, setChecking] = useState(false)
  const [cancelSheet, setCancelSheet] = useState(false)
  const [disputeSheet, setDisputeSheet] = useState(false)
  const [disputeText, setDisputeText] = useState('')
  const [sos, setSos] = useState(false)
  const [rate, setRate] = useState(5)
  const [rateText, setRateText] = useState('')

  useEffect(() => {
    if (gps === 'cari') {
      const t = setTimeout(() => setGps('ok'), 1100)
      return () => clearTimeout(t)
    }
  }, [gps])

  if (!p || p.playerId !== playerId)
    return (
      <Screen>
        <TopBar title="Progres Quest" backTo="/p/quest" />
        <Empty emoji="🤔" title="Quest tidak ditemukan" text="Mungkin sudah dibatalkan." />
      </Screen>
    )

  const q = getQuest(p.questId)
  const brand = brandOf(q)
  const done = p.progress.filter(Boolean).length
  const allDone = done === p.progress.length
  const editable = p.status === 'berjalan' || (p.status === 'ditolak' && !p.final)
  const need = q.proof
  const proofOk = (!need.photo || photos.length > 0) && (!need.video || video) && (!need.gps || gps === 'ok') && (!need.text || text.trim().length >= 5) && (!need.link || link.trim().length >= 5)
  const canSubmit = allDone && proofOk && consent
  const stepIdx = { berjalan: 1, ditolak: 1, ditinjau: 3, sengketa: 3, selesai: 4 }[p.status]

  const snap = () => {
    const ts = new Date().toISOString()
    if (camera === 'video') setVideo(`video-${photos.length + 1}.mp4`)
    else setPhotos([...photos, { name: `foto-${photos.length + 1}.jpg`, ts, gps: GPS_TEXT }])
    setCamera(null)
    showToast(camera === 'video' ? 'Video direkam' : 'Foto tersimpan dengan cap waktu & GPS')
  }

  const submit = () => setChecking(true)
  const afterChecks = () => {
    const proof = { photos, video, text, link, gps: need.gps ? { ok: true, distM: 38 } : null, ts: new Date().toISOString() }
    const checks = { gps: need.gps ? 'lolos' : 'n/a', waktu: 'lolos', duplikat: 'lolos' }
    const ai = { score: 92, notes: ['Foto unik (tidak ada duplikat)', `Bukti lengkap: ${[need.photo && 'foto', need.video && 'video', need.gps && 'GPS', need.text && 'teks', need.link && 'tautan'].filter(Boolean).join(', ')}`, 'Sesuai contoh bukti'] }
    dispatch({ type: 'SUBMIT_PROOF', pid: p.id, proof, checks, ai })
    setChecking(false)
    nav('/sukses', {
      replace: true,
      state: {
        emoji: '📨',
        title: 'Bukti terkirim!',
        text: `Semua cek otomatis lolos. ${brand.name} punya waktu ${RULES.autoApproveHours} jam untuk meninjau — jika tidak direview, bukti otomatis lolos.`,
        primary: { label: 'Lihat Status', to: `/p/kerja/${p.id}` },
        secondary: { label: 'Cari Quest Lain', to: '/p/jelajah' },
      },
    })
  }

  return (
    <Screen
      className={editable || (p.status === 'selesai' && !p.brandRating) ? 'pb-cta' : 'pb-nav'}
      footer={
        editable ? (
          <div className="cta-bar">
            <button className="btn btn-primary grow" disabled={!canSubmit} onClick={submit}>
              <Send size={17} /> {p.status === 'ditolak' ? 'Kirim Ulang Bukti' : 'Kirim Bukti'}
            </button>
          </div>
        ) : p.status === 'selesai' && !p.brandRating ? (
          <div className="cta-bar">
            <button
              className="btn btn-primary grow"
              onClick={() => {
                dispatch({ type: 'RATE_BRAND', pid: p.id, rating: rate, comment: rateText })
                showToast('Terima kasih! Rating membantu player lain')
              }}
            >
              Kirim Rating untuk Brand
            </button>
          </div>
        ) : null
      }
    >
      <TopBar
        title="Progres Quest"
        backTo="/p/quest"
        right={
          !q.online && ['berjalan', 'ditolak'].includes(p.status) ? (
            <button className="btn sm sos" onClick={() => setSos(true)} aria-label="Darurat">
              <Siren size={15} /> SOS
            </button>
          ) : null
        }
      />
      <div className="pad">
        {/* Ringkasan */}
        <button className="card tap" onClick={() => nav(`/p/quest/${q.id}`)}>
          <div className="row top">
            <QuestCover quest={q} size={48} />
            <div className="grow">
              <div className="row between gap6">
                <span className="xs muted" style={{ minWidth: 0 }}>
                  <BrandName brand={brand} size="xs" />
                </span>
                <StatusBadge status={p.status} label={p.final ? 'Ditolak final' : undefined} />
              </div>
              <div className="bold clamp2 mt4" style={{ fontSize: 15, lineHeight: 1.35 }}>
                {q.title}
              </div>
            </div>
          </div>
          <div className="divider" style={{ margin: '12px 0' }} />
          <div className="row between xs bold">
            <span className="muted row gap4">
              <Clock size={13} /> Slot terkunci sampai {tanggal(q.endDate)} · {labelSisaHari(q.endDate)}
            </span>
            <ChevronRight size={14} color="var(--teal)" />
          </div>
        </button>

        {/* Langkah */}
        <div className="card mt12" style={{ padding: '14px 8px' }}>
          <div className="row" style={{ gap: 0 }}>
            {STEPS.map((s, i) => {
              const fail = (p.status === 'ditolak' || p.status === 'sengketa') && i === 3
              const passed = i < stepIdx || p.status === 'selesai'
              return (
                <div key={s} className="col grow" style={{ alignItems: 'center', position: 'relative' }}>
                  {i > 0 && <span style={{ position: 'absolute', top: 13, right: '50%', width: '100%', height: 3, background: i <= stepIdx ? 'var(--success)' : 'var(--surface-3)' }} />}
                  <span
                    className="px"
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 7,
                      display: 'grid',
                      placeItems: 'center',
                      zIndex: 1,
                      fontSize: 11,
                      background: fail ? 'var(--danger)' : passed ? 'var(--success)' : i === stepIdx ? 'var(--primary)' : 'var(--surface-3)',
                      color: passed || i === stepIdx || fail ? '#111' : 'var(--muted)',
                    }}
                  >
                    {fail ? '!' : passed ? <Check size={15} strokeWidth={3} /> : i + 1}
                  </span>
                  <span className={`xs bold mt4 center ${i === stepIdx ? 'text-primary' : 'muted'}`} style={{ fontSize: 10 }}>
                    {s}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Banner status */}
        {p.status === 'ditolak' && (
          <div className="card mt12 outline-danger">
            <div className="bold small text-danger">✕ Bukti ditolak {p.final ? '(keputusan final)' : ''}</div>
            <p className="small ink2 mt4" style={{ lineHeight: 1.5 }}>
              Alasan: "{p.rejectReason}"
            </p>
            {!p.final && (
              <div className="row mt12" style={{ gap: 8 }}>
                <span className="xs muted grow">Perbaiki lalu kirim ulang di bawah, atau ajukan sengketa jika menurutmu penolakan tidak adil.</span>
                <button className="btn sm btn-soft" onClick={() => setDisputeSheet(true)}>
                  <Gavel size={14} /> Sengketa
                </button>
              </div>
            )}
          </div>
        )}
        {p.status === 'ditinjau' && (
          <div className="banner info mt12">
            <span>⏳</span>
            <div>
              <b>Menunggu review {brand.name}</b>
              <div className="mt4">
                Dikirim {waktuLalu(p.submittedAt)}. Jika tidak direview, bukti <b>otomatis lolos {labelSisaJam(p.autoApproveAt)}</b> karena cek otomatis bersih.
              </div>
            </div>
          </div>
        )}
        {p.status === 'sengketa' && (
          <div className="banner warning mt12">
            <span>⚖️</span>
            <div>
              <b>Sengketa sedang ditinjau Admin XON</b>
              <div className="mt4">Keputusan maksimal 24 jam sejak diajukan dan akan tercatat. Alasan penolakan brand: "{p.rejectReason}"</div>
            </div>
          </div>
        )}

        {/* Selesai */}
        {p.status === 'selesai' && (
          <>
            <div className="hero success mt12">
              <div className="small muted-w bold">{p.autoApproved ? 'Lolos otomatis (48 jam tanpa review) 🎉' : p.adminApproved ? 'Disetujui admin via sengketa 🎉' : 'Reward diterima 🎉'}</div>
              <div className="xbold mt4" style={{ fontSize: 28 }}>
                +{rupiah(q.reward)}
              </div>
              <div className="row mt8 gap6">
                <XpTag xp={p.xpEarned} />
                {p.xpEarned > q.xp && <span className="badge warning">🔥 bonus streak</span>}
                <span className="xs muted-w">· Masuk dompet {tanggal(p.paidAt)}</span>
              </div>
            </div>
            {p.review && (
              <div className="card mt12">
                <div className="row">
                  <Avatar name={brand.name} color={brand.color} size={40} square />
                  <div className="grow">
                    <div className="bold small">Rating dari {brand.name}</div>
                    <Stars value={p.review.rating} size={15} />
                  </div>
                  <span className="h2 px">{p.review.rating}.0</span>
                </div>
                {p.review.comment && (
                  <p className="ink2 mt12" style={{ fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                    "{p.review.comment}"
                  </p>
                )}
              </div>
            )}
            <div className="card mt12">
              <div className="bold small">Rating kamu untuk {brand.name}</div>
              <p className="xs muted mt4">Rating dua arah: brand dengan rating buruk turun peringkat. Jika reputasi brand mencapai 0, brand mendapat label BAD BRAND.</p>
              {p.brandRating ? (
                <div className="row mt12">
                  <Stars value={p.brandRating.rating} size={18} />
                  <span className="xs muted">{p.brandRating.comment}</span>
                </div>
              ) : (
                <>
                  <div className="center mt12">
                    <Stars value={rate} onChange={setRate} size={30} large />
                  </div>
                  <textarea className="input mt12" style={{ minHeight: 70 }} placeholder="Bagaimana pengalamanmu dengan brand ini? (opsional)" value={rateText} onChange={(e) => setRateText(e.target.value)} />
                </>
              )}
            </div>
          </>
        )}

        {/* Hasil cek otomatis untuk bukti terkirim */}
        {p.checks && ['ditinjau', 'sengketa', 'ditolak', 'selesai'].includes(p.status) && (
          <>
            <div className="section-head">
              <h2>Bukti Terkirim</h2>
              <span className="xs muted bold">{p.submittedAt ? tanggalJam(p.submittedAt) : ''}</span>
            </div>
            <div className="card">
              {p.proof && <ProofThumbs photos={p.proof.photos} video={p.proof.video} />}
              {p.proof?.text && <p className="small ink2 mt12">📝 {p.proof.text}</p>}
              {p.proof?.link && (
                <p className="small text-teal mt8 row gap4">
                  <Link2 size={13} /> {p.proof.link}
                </p>
              )}
              <div className="divider" />
              <AutoChecks checks={p.checks} ai={p.ai} compact />
            </div>
          </>
        )}

        {/* Checklist */}
        <div className="section-head">
          <h2>Rincian Tugas</h2>
          <span className="small bold text-success">
            {done}/{p.progress.length}
          </span>
        </div>
        <div className="card" style={{ paddingTop: 6, paddingBottom: 6 }}>
          <div style={{ padding: '6px 0 4px' }}>
            <ProgressBar value={done} max={p.progress.length} variant="success" />
          </div>
          {q.objectives.map((o, i) => (
            <button key={i} className="check-item" disabled={!editable} onClick={() => dispatch({ type: 'TOGGLE_OBJECTIVE', pid: p.id, index: i })}>
              <span className={`checkbox ${p.progress[i] ? 'on' : ''}`}>{p.progress[i] && <Check size={15} strokeWidth={3} />}</span>
              <span className={`txt ${p.progress[i] ? 'done' : ''}`}>{o}</span>
            </button>
          ))}
        </div>

        {/* Form bukti */}
        {editable && (
          <>
            <div className="section-head">
              <h2>{p.status === 'ditolak' ? 'Kirim Ulang Bukti' : 'Kirim Bukti'}</h2>
            </div>
            {!allDone && (
              <div className="banner info mb12">
                <span>🔒</span> Centang semua tugas dulu sebelum mengirim bukti.
              </div>
            )}
            <div style={{ opacity: allDone ? 1 : 0.45, pointerEvents: allDone ? 'auto' : 'none' }}>
              {q.proofExample && (
                <div className="banner primary mb12">
                  <span>💡</span>
                  <div>
                    <b>Contoh bukti:</b> {q.proofExample}
                  </div>
                </div>
              )}

              {need.gps && (
                <div className="card mb12" style={{ padding: 12 }}>
                  <div className="row between mb8">
                    <span className="bold small row gap6">
                      <MapPin size={16} color="var(--teal)" /> Lokasi GPS
                    </span>
                    {gps === 'ok' ? <span className="badge success">✓ Dalam radius · 38 m</span> : gps === 'cari' ? <span className="badge neutral">Mencari sinyal…</span> : <span className="badge warning">Belum dicek</span>}
                  </div>
                  {q.mapPos && (
                    <MapView
                      height={130}
                      pins={[{ id: q.id, x: q.mapPos.x, y: q.mapPos.y, label: '📍' }]}
                      radius={{ x: q.mapPos.x, y: q.mapPos.y + 2, size: 70 }}
                      me={gps === 'ok' ? { x: q.mapPos.x + 3, y: q.mapPos.y + 5 } : null}
                    />
                  )}
                  {gps !== 'ok' && (
                    <button className="btn btn-soft-teal block sm mt8" disabled={gps === 'cari'} onClick={() => setGps('cari')}>
                      {gps === 'cari' ? 'Mendeteksi lokasi…' : 'Deteksi lokasi saya'}
                    </button>
                  )}
                  <p className="xs muted mt8">Lokasi palsu (mock location) terdeteksi otomatis dan dapat menyebabkan akun diblokir.</p>
                </div>
              )}

              {need.photo && (
                <div className="mb12">
                  <button className="upload" onClick={() => setCamera('photo')}>
                    <Camera size={26} style={{ marginBottom: 4 }} />
                    <div>Ambil foto dari kamera</div>
                    <div className="xs" style={{ fontWeight: 500, opacity: 0.8 }}>
                      Galeri dinonaktifkan · waktu & GPS tercap otomatis
                    </div>
                  </button>
                  {photos.length > 0 && (
                    <div className="mt8">
                      <ProofThumbs photos={photos} />
                      <button className="xs muted mt8 row gap4" onClick={() => setPhotos(photos.slice(0, -1))}>
                        <Trash2 size={12} /> Hapus foto terakhir
                      </button>
                    </div>
                  )}
                </div>
              )}
              {need.video && (
                <div className="mb12">
                  {video ? (
                    <div className="file-row">
                      <Video size={18} color="var(--teal)" />
                      <span className="grow">{video}</span>
                      <button onClick={() => setVideo(null)} className="muted" aria-label="Hapus video">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ) : (
                    <button className="upload teal" onClick={() => setCamera('video')}>
                      <Video size={24} style={{ marginBottom: 4 }} />
                      <div>Rekam video dari kamera</div>
                    </button>
                  )}
                </div>
              )}
              {need.text && (
                <label className="field">
                  <span>Keterangan</span>
                  <textarea className="input" placeholder="Tuliskan hasil pengerjaanmu…" value={text} onChange={(e) => setText(e.target.value)} />
                </label>
              )}
              {need.link && (
                <label className="field">
                  <span>Tautan</span>
                  <input className="input" placeholder="https://…" value={link} onChange={(e) => setLink(e.target.value)} />
                </label>
              )}
              <div className="card flat small">
                <div className="kv">
                  <span>Waktu (otomatis)</span>
                  <span>{tanggalJam(new Date().toISOString())}</span>
                </div>
              </div>
              <button className="check-item mt8" style={{ border: 0 }} onClick={() => setConsent(!consent)}>
                <span className={`checkbox ${consent ? 'on' : ''}`}>{consent && <Check size={15} strokeWidth={3} />}</span>
                <span className="txt small" style={{ fontWeight: 500 }}>
                  Saya memberi hak pakai konten ini kepada brand dan tidak merekam orang lain tanpa izin.
                </span>
              </button>
            </div>
            {p.status === 'berjalan' && (
              <button className="btn block small text-danger mt8" style={{ height: 44 }} onClick={() => setCancelSheet(true)}>
                Batalkan quest
              </button>
            )}
          </>
        )}
      </div>

      {/* Kamera */}
      <Sheet open={!!camera} onClose={() => setCamera(null)} title={camera === 'video' ? 'Rekam video' : 'Ambil foto'}>
        <div className="camera">
          <span className="frame" />
          <span style={{ fontSize: 46 }}>{camera === 'video' ? '🎥' : '📷'}</span>
          <span className="stamp">
            {tanggalJam(new Date().toISOString())} · 📍 {GPS_TEXT}
          </span>
        </div>
        <button className="btn btn-primary block mt16" onClick={snap}>
          {camera === 'video' ? '● Rekam 30 detik' : '📸 Jepret'}
        </button>
      </Sheet>

      {checking && <CheckingOverlay quest={q} onDone={afterChecks} />}

      {/* Batal */}
      <Sheet open={cancelSheet} onClose={() => setCancelSheet(false)} title="Batalkan quest?" subtitle={`Slot dibuka kembali untuk player lain. Penalti: reputasi −${RULES.cancelRepPenalty} dan XP −${RULES.cancelXpPenalty}.`}>
        <div className="row mt8">
          <button className="btn btn-ghost grow" onClick={() => setCancelSheet(false)}>
            Tidak jadi
          </button>
          <button
            className="btn btn-danger-soft grow"
            onClick={() => {
              dispatch({ type: 'CANCEL_PARTICIPATION', pid: p.id })
              showToast(`Quest dibatalkan · reputasi −${RULES.cancelRepPenalty}, XP −${RULES.cancelXpPenalty}`, 'info')
              nav('/p/quest', { replace: true })
            }}
          >
            Ya, batalkan
          </button>
        </div>
      </Sheet>

      {/* Sengketa */}
      <Sheet open={disputeSheet} onClose={() => setDisputeSheet(false)} title="Ajukan sengketa" subtitle="Admin XON akan meninjau bukti, alasan brand, dan penjelasanmu. Keputusan maksimal 24 jam dan bersifat final.">
        <textarea className="input" placeholder="Jelaskan mengapa penolakan tidak tepat…" value={disputeText} onChange={(e) => setDisputeText(e.target.value)} />
        <button
          className="btn btn-primary block mt16"
          disabled={disputeText.trim().length < 10}
          onClick={() => {
            dispatch({ type: 'OPEN_DISPUTE', pid: p.id, reason: disputeText.trim() })
            setDisputeSheet(false)
            showToast('Sengketa diajukan ke Admin XON')
          }}
        >
          Kirim ke Admin
        </button>
      </Sheet>

      {/* Darurat */}
      <Sheet open={sos} onClose={() => setSos(false)} title="Bantuan darurat" subtitle="Keselamatanmu nomor satu. Quest offline hanya boleh di tempat umum.">
        <div className="stack">
          <button className="btn btn-danger block" onClick={() => showToast('Menghubungi 112… (simulasi)', 'info')}>
            📞 Telepon 112
          </button>
          <button className="btn btn-ghost block" onClick={() => showToast('Lokasi dibagikan ke kontak darurat (simulasi)', 'info')}>
            📍 Bagikan lokasi ke kontak darurat
          </button>
          <button
            className="btn btn-ghost block"
            onClick={() => {
              setSos(false)
              showToast('Laporan keamanan dikirim ke Admin XON')
            }}
          >
            🚩 Laporkan masalah keamanan di lokasi
          </button>
        </div>
      </Sheet>
    </Screen>
  )
}
