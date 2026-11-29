import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Check, CheckCircle2, Clock, Flag, Lock, Share2, ShieldAlert, Star, Users, Wallet, Zap } from 'lucide-react'
import { DIFFICULTY_LABEL, PROOF_TYPES, REPORT_REASONS, RULES, kategoriById } from '../../data/mock'
import { useMe, useQuestHelpers, useStore } from '../../store/AppStore'
import { durasi, labelSisaHari, rupiah, tanggal, uid } from '../../utils/format'
import { Screen } from '../../components/Layout'
import { Avatar, BrandName, Empty, MapView, ProofThumbs, Sheet, Tier, TopBar, XpTag, useStatusBar } from '../../components/ui'
import { SlotInfo } from '../../components/QuestCard'

export default function DetailQuest() {
  const { id } = useParams()
  const nav = useNavigate()
  const { dispatch, showToast } = useStore()
  const { player, playerId } = useMe()
  const { quest: getQuest, participantsOf, myParticipation, canTake, takenToday, brandOf, playerOf, invitedTo } = useQuestHelpers()
  const [sheet, setSheet] = useState(false)
  const [report, setReport] = useState(false)
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [agree, setAgree] = useState([false, false])
  const quest = getQuest(id)
  const k = quest ? kategoriById(quest.category) : null
  useStatusBar(k ? '#1d2440' : undefined)

  if (!quest || quest.status === 'takedown')
    return (
      <Screen>
        <TopBar title="Quest" />
        <Empty emoji={quest ? '🚫' : '🤔'} title={quest ? 'Quest sudah diturunkan' : 'Quest tidak ditemukan'} text={quest ? 'Quest ini melanggar kebijakan dan sudah diturunkan oleh Admin XON.' : undefined} />
      </Screen>
    )

  const brand = brandOf(quest)
  const mine = myParticipation(quest.id)
  const check = canTake(quest)
  const invited = invitedTo(quest.id)
  const people = participantsOf(quest.id).map((p) => playerOf(p.playerId)).filter(Boolean)
  const streakBonus = player.streak?.bonus ? RULES.streakBonusXp : 0

  const take = () => {
    const pid = uid('p')
    dispatch({ type: 'TAKE_QUEST', questId: quest.id, playerId, pid })
    setSheet(false)
    nav('/sukses', {
      replace: true,
      state: {
        emoji: '🔒',
        title: 'Slot terkunci untukmu!',
        text: `Selesaikan "${quest.title}" sebelum ${tanggal(quest.endDate)}. Kirim bukti dari kamera dengan GPS aktif.`,
        extra: [`+${quest.xp} XP`, rupiah(quest.reward)],
        primary: { label: 'Mulai Kerjakan', to: `/p/kerja/${pid}` },
        secondary: { label: 'Kembali ke Beranda', to: '/p/beranda' },
        confetti: true,
      },
    })
  }

  const sendReport = () => {
    dispatch({ type: 'REPORT_QUEST', questId: quest.id, playerId, reason, note })
    setReport(false)
    setReason('')
    setNote('')
    showToast('Laporan terkirim ke Admin XON')
  }

  const timeline = [
    { t: 'Ambil quest — slot terkunci untukmu', d: `Sampai deadline ${tanggal(quest.endDate)}`, done: !!mine },
    { t: 'Kirim bukti', d: 'Foto/video kamera, GPS & waktu tercatat otomatis', now: mine?.status === 'berjalan' },
    { t: 'Cek otomatis', d: 'Radius GPS, waktu, hash foto duplikat' },
    { t: 'Review brand (maks. 48 jam)', d: 'Tidak direview 48 jam → otomatis lolos jika cek bersih' },
    { t: 'Reward cair ke dompet', d: `${rupiah(quest.reward)} + ${quest.xp} XP` },
  ]

  let cta
  if (mine)
    cta = (
      <button className="btn btn-primary grow" onClick={() => nav(`/p/kerja/${mine.id}`)}>
        Lihat Progres Saya
      </button>
    )
  else if (check.reason === 'kyc')
    cta = (
      <button className="btn btn-teal grow" onClick={() => nav('/p/kyc')}>
        <ShieldAlert size={17} /> Verifikasi untuk Ambil
      </button>
    )
  else if (check.reason === 'level')
    cta = (
      <button className="btn btn-ghost grow" onClick={() => nav('/p/level')}>
        <Lock size={16} /> Butuh level {quest.minLevel[0].toUpperCase() + quest.minLevel.slice(1)}
      </button>
    )
  else if (!check.ok)
    cta = (
      <button className="btn btn-ghost grow" disabled>
        {check.label}
      </button>
    )
  else
    cta = (
      <button className="btn btn-primary grow" onClick={() => setSheet(true)}>
        Ambil Quest
      </button>
    )

  return (
    <Screen
      className="pb-cta"
      footer={
        <div className="cta-bar">
          <div style={{ minWidth: 0 }}>
            <div className="xs muted bold">Reward</div>
            <div className="price" style={{ fontSize: 18 }}>
              {rupiah(quest.reward)}
            </div>
          </div>
          {cta}
        </div>
      }
    >
      <div style={{ background: `linear-gradient(180deg, ${k.color}30, transparent)`, paddingBottom: 52 }}>
        <TopBar
          title=""
          variant="clear"
          right={
            <>
              <button className="icon-btn solid" onClick={() => setReport(true)} aria-label="Laporkan quest">
                <Flag size={18} />
              </button>
              <button className="icon-btn solid" onClick={() => showToast('Tautan quest disalin', 'info')} aria-label="Bagikan">
                <Share2 size={18} />
              </button>
            </>
          }
        />
        <div className="center" style={{ fontSize: 64, paddingTop: 64 }}>
          <span className="anim-pop" style={{ display: 'inline-block' }}>
            {k.emoji}
          </span>
        </div>
      </div>

      <div className="pad" style={{ marginTop: -40 }}>
        <div className="card" style={{ boxShadow: 'var(--shadow)' }}>
          <div className="row">
            <Avatar name={brand.name} color={brand.color} size={38} square />
            <div className="grow">
              <BrandName brand={brand} />
              <div className="xs muted row gap4">
                <Star size={11} fill="var(--primary)" color="var(--primary)" /> {brand.rating || '–'} · Reputasi {brand.reputation}
              </div>
            </div>
          </div>
          <h1 className="h2 mt12" style={{ lineHeight: 1.3 }}>
            {quest.title}
          </h1>
          <div className="row wrap mt12" style={{ gap: 6 }}>
            <span className="badge primary">
              {k.emoji} {k.label}
            </span>
            <Tier level={quest.minLevel} />
            <span className="badge neutral">{DIFFICULTY_LABEL[quest.difficulty]}</span>
            {mine && <span className="badge success">✓ Sudah kamu ambil</span>}
          </div>
        </div>

        {invited && (
          <div className="banner teal mt12">
            <span>✉️</span>
            <div>
              <b>Kamu diundang khusus</b> oleh {brand.name} berdasarkan profil reputasimu.
            </div>
          </div>
        )}
        {brand.badBrand && (
          <div className="banner danger mt12">
            <span>⚠️</span>
            <div>
              <b>BAD BRAND:</b> reputasi brand ini 0 karena rating buruk dari player. Reward minimal untuk brand ini dinaikkan menjadi {rupiah(RULES.badBrandMinReward)}.
            </div>
          </div>
        )}
        {check.reason === 'level' && !mine && (
          <div className="banner primary mt12">
            <Lock size={16} style={{ flexShrink: 0 }} />
            <div>
              Quest ini terkunci untuk level <b>{quest.minLevel}</b>. Jadikan target: lihat syarat naik level di halaman Level.
            </div>
          </div>
        )}
        {check.reason === 'kyc' && (
          <div className="banner info mt12">
            <span>🪪</span>
            <div>Akun belum terverifikasi: kamu hanya bisa melihat quest. Verifikasi KTP + selfie untuk mengambilnya.</div>
          </div>
        )}

        <div className="info-grid mt12">
          <div className="info-tile">
            <div className="k">
              <Wallet size={13} /> Reward
            </div>
            <div className="v text-primary">{rupiah(quest.reward)}</div>
          </div>
          <div className="info-tile">
            <div className="k">
              <Zap size={13} /> XP
            </div>
            <div className="v">
              <XpTag xp={quest.xp + streakBonus} /> {streakBonus ? <span className="xs muted">(incl. streak)</span> : null}
            </div>
          </div>
          <div className="info-tile">
            <div className="k">
              <Clock size={13} /> Deadline
            </div>
            <div className="v" style={{ fontSize: 13.5 }}>
              {tanggal(quest.endDate)}
            </div>
            <div className="xs muted">{labelSisaHari(quest.endDate)}</div>
          </div>
          <div className="info-tile">
            <div className="k">
              <Users size={13} /> Estimasi durasi
            </div>
            <div className="v" style={{ fontSize: 13.5 }}>
              ±{durasi(quest.durationMin)}
            </div>
          </div>
        </div>

        <div className="card mt12">
          <SlotInfo quest={quest} compact />
          {people.length > 0 && (
            <div className="row mt12">
              <div className="avatars">
                {people.slice(0, 5).map((w) => (
                  <Avatar key={w.id} name={w.name} color={w.color} size={26} />
                ))}
              </div>
              <span className="xs muted bold">{people.length} player sudah bergabung</span>
            </div>
          )}
        </div>

        <div className="section-head">
          <h2>Lokasi</h2>
          {!quest.online && <span className="xs muted bold">Radius {quest.radius} m</span>}
        </div>
        {quest.online ? (
          <div className="card row">
            <span style={{ fontSize: 24 }}>🌐</span>
            <span className="small ink2">{quest.location}. Tidak perlu datang ke lokasi.</span>
          </div>
        ) : (
          <div className="card" style={{ padding: 10 }}>
            {quest.mapPos ? (
              <MapView height={170} pins={[{ id: quest.id, x: quest.mapPos.x, y: quest.mapPos.y, label: '📍' }]} radius={{ x: quest.mapPos.x, y: quest.mapPos.y + 2, size: 70 }} />
            ) : (
              <div className="map" style={{ height: 120, display: 'grid', placeItems: 'center' }}>
                <span className="badge neutral">Di luar area peta · {quest.distanceKm} km</span>
              </div>
            )}
            <div className="row mt12" style={{ padding: '0 4px 4px' }}>
              <div className="grow">
                <div className="bold small">{quest.location}</div>
                <div className="xs muted">{quest.distanceKm != null ? `${String(quest.distanceKm).replace('.', ',')} km dari lokasimu` : ''}</div>
              </div>
            </div>
            <div className="banner info" style={{ margin: 4, marginTop: 8 }}>
              <span>🛡️</span>
              <div>Quest offline hanya di tempat umum. Bukti hanya diterima jika GPS berada di dalam radius {quest.radius} m.</div>
            </div>
          </div>
        )}

        {quest.goal && (
          <>
            <div className="section-head">
              <h2>Tujuan</h2>
            </div>
            <p className="ink2" style={{ fontSize: 14, lineHeight: 1.6 }}>
              🎯 {quest.goal}
            </p>
          </>
        )}

        <div className="section-head">
          <h2>Deskripsi</h2>
        </div>
        <p className="ink2" style={{ fontSize: 14, lineHeight: 1.65 }}>
          {quest.description}
        </p>

        <div className="section-head">
          <h2>Rincian Tugas</h2>
        </div>
        <div className="card">
          {quest.objectives.map((o, i) => (
            <div key={i} className="bullet">
              <span className="b px" style={{ background: 'var(--primary-50)', color: 'var(--primary)', fontSize: 11 }}>
                {i + 1}
              </span>
              {o}
            </div>
          ))}
        </div>

        <div className="section-head">
          <h2>Syarat</h2>
        </div>
        <div className="card">
          {quest.requirements.map((r, i) => (
            <div key={i} className="bullet">
              <span className="b" style={{ background: 'var(--success-50)', color: 'var(--success)' }}>
                <Check size={13} strokeWidth={3} />
              </span>
              {r}
            </div>
          ))}
        </div>

        <div className="section-head">
          <h2>Kriteria & Contoh Bukti</h2>
        </div>
        <div className="card">
          <div className="row wrap" style={{ gap: 6 }}>
            {PROOF_TYPES.filter((t) => quest.proof[t.id]).map((t) => (
              <span key={t.id} className="badge teal" style={{ height: 28 }}>
                {t.emoji} {t.label}
              </span>
            ))}
          </div>
          {quest.proofExample && (
            <div className="row top mt12" style={{ gap: 12 }}>
              <div style={{ width: 84, flexShrink: 0 }}>
                <ProofThumbs photos={[{ name: 'contoh.jpg', ts: quest.startDate, gps: 'contoh' }]} />
              </div>
              <div className="grow">
                <div className="xs muted bold">CONTOH BUKTI</div>
                <p className="small ink2 mt4" style={{ lineHeight: 1.5 }}>
                  {quest.proofExample}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="section-head">
          <h2>Alur Quest</h2>
        </div>
        <div className="card">
          <div className="timeline">
            {timeline.map((s, i) => (
              <div key={i} className={`tl-item ${s.done ? 'done' : ''} ${s.now ? 'now' : ''}`}>
                <div className="t">{s.t}</div>
                <div className="d">{s.d}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="section-head">
          <h2>Tentang Brand</h2>
        </div>
        <div className="card">
          <div className="row">
            <Avatar name={brand.name} color={brand.color} size={44} square />
            <div className="grow">
              <BrandName brand={brand} />
              <div className="xs muted">
                {brand.city} · {brand.totalQuests} quest dibuka
              </div>
            </div>
            {brand.kyb?.status === 'lolos' && <span className="badge teal">Terverifikasi</span>}
          </div>
          <p className="small ink2 mt12" style={{ lineHeight: 1.55 }}>
            {brand.bio}
          </p>
        </div>

        <button className="btn block small mt16 text-danger" style={{ height: 44 }} onClick={() => setReport(true)}>
          <Flag size={15} /> Laporkan quest ini
        </button>
      </div>

      {/* Ambil quest */}
      <Sheet open={sheet} onClose={() => setSheet(false)} title="Ambil quest ini?" subtitle="Slot akan terkunci untukmu sampai deadline.">
        <div className="card flat">
          <div className="kv">
            <span>Reward</span>
            <span className="text-primary">{rupiah(quest.reward)}</span>
          </div>
          <div className="kv">
            <span>XP</span>
            <span className="text-teal">+{quest.xp + streakBonus} XP</span>
          </div>
          <div className="kv">
            <span>Slot terkunci sampai</span>
            <span>{tanggal(quest.endDate)}</span>
          </div>
          <div className="kv">
            <span>Kuota quest hari ini</span>
            <span>
              {takenToday + 1}/{RULES.dailyQuestLimit}
            </span>
          </div>
        </div>
        <div className="banner warning mt12">
          <span>⚠️</span>
          <div>
            Membatalkan quest akan menurunkan reputasi (−{RULES.cancelRepPenalty}) dan XP (−{RULES.cancelXpPenalty}).
          </div>
        </div>
        {['Saya memenuhi semua syarat quest ini', 'Saya setuju S&K XON dan memberi hak pakai konten kepada brand'].map((t, i) => (
          <button key={i} className="check-item" style={{ padding: '10px 0', border: 0 }} onClick={() => setAgree(agree.map((v, j) => (j === i ? !v : v)))}>
            <span className={`checkbox ${agree[i] ? 'on' : ''}`}>{agree[i] && <Check size={15} strokeWidth={3} />}</span>
            <span className="txt" style={{ fontSize: 13.5 }}>
              {t}
            </span>
          </button>
        ))}
        <button className="btn btn-primary block mt12" disabled={!agree.every(Boolean)} onClick={take}>
          <CheckCircle2 size={18} /> Ya, Ambil & Kunci Slot
        </button>
      </Sheet>

      {/* Laporkan */}
      <Sheet open={report} onClose={() => setReport(false)} title="Laporkan quest" subtitle="Laporan diteruskan ke Admin XON. Quest yang terbukti melanggar akan diturunkan dengan cepat.">
        <div className="row wrap" style={{ gap: 8 }}>
          {REPORT_REASONS.map((r) => (
            <button key={r} className={`chip ${reason === r ? 'active' : ''}`} onClick={() => setReason(r)}>
              {r}
            </button>
          ))}
        </div>
        <label className="field mt16">
          <span>Keterangan (opsional)</span>
          <textarea className="input" style={{ minHeight: 80 }} placeholder="Contoh: admin meminta transfer biaya aktivasi…" value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <button className="btn btn-danger block" disabled={!reason} onClick={sendReport}>
          Kirim Laporan
        </button>
      </Sheet>
    </Screen>
  )
}
