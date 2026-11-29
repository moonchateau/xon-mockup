import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { Logo } from '../../components/ui'

const SLIDES = [
  {
    emoji: '🗺️',
    title: 'Temukan quest di sekitarmu',
    text: 'Lihat quest dari brand terverifikasi lewat daftar atau peta. Filter berdasarkan jarak, reward, durasi, dan level.',
    floaters: [
      { t: '📍 0,8 km · Rp50.000', s: { top: 40, left: 20 } },
      { t: 'Sisa 2 slot!', s: { bottom: 48, right: 20, color: 'var(--danger)' } },
    ],
  },
  {
    emoji: '📸',
    title: 'Selesaikan & kirim bukti',
    text: 'Foto/video langsung dari kamera, lokasi GPS dan waktu tercatat otomatis. Reward dari escrow cair ke dompet setelah disetujui.',
    floaters: [
      { t: '✓ Radius GPS lolos', s: { top: 44, right: 20, color: 'var(--success)' } },
      { t: '+Rp150.000', s: { bottom: 46, left: 20, color: 'var(--primary)' } },
    ],
  },
  {
    emoji: '🏆',
    title: 'Naik level, buka quest besar',
    text: 'Kumpulkan XP dari Bronze ke Platinum, jaga streak, koleksi badge, dan buka quest dengan reward lebih besar.',
    floaters: [
      { t: '🥈 Silver → 🥇 Gold', s: { top: 42, left: 20 } },
      { t: '🔥 Streak +2 XP', s: { bottom: 50, right: 22, color: 'var(--teal)' } },
    ],
  },
]

export default function Onboarding() {
  const [i, setI] = useState(0)
  const nav = useNavigate()
  const { dispatch } = useStore()
  const s = SLIDES[i]
  const finish = () => {
    dispatch({ type: 'ONBOARDED' })
    nav('/peran')
  }

  return (
    <div className="screen fill">
      <div className="row between pad" style={{ height: 52 }}>
        <Logo size={20} />
        {i < SLIDES.length - 1 && (
          <button className="small bold muted" onClick={finish}>
            Lewati
          </button>
        )}
      </div>
      <div className="onb-art" key={i}>
        <span className="big anim-pop">{s.emoji}</span>
        {s.floaters.map((f, k) => (
          <span key={k} className="floater anim-rise" style={{ ...f.s, animationDelay: 0.15 + k * 0.15 + 's' }}>
            {f.t}
          </span>
        ))}
      </div>
      <div className="pad center" style={{ flex: 1, paddingTop: 28 }}>
        <div className="dots mb16">
          {SLIDES.map((_, k) => (
            <i key={k} className={k === i ? 'on' : ''} />
          ))}
        </div>
        <h1 className="h1 anim-rise" key={'t' + i} style={{ fontSize: 22, lineHeight: 1.3 }}>
          {s.title}
        </h1>
        <p className="ink2 mt12 anim-rise" key={'p' + i} style={{ lineHeight: 1.6, fontSize: 14.5 }}>
          {s.text}
        </p>
      </div>
      <div className="pad" style={{ paddingBottom: 28 }}>
        <button className="btn btn-primary block" onClick={() => (i < SLIDES.length - 1 ? setI(i + 1) : finish())}>
          {i < SLIDES.length - 1 ? 'Lanjut' : 'Mulai Sekarang'} <ArrowRight size={18} />
        </button>
      </div>
    </div>
  )
}
