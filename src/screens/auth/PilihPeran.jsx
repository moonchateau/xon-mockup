import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Shield } from 'lucide-react'
import { Logo } from '../../components/ui'

const ROLES = [
  { id: 'player', emoji: '🎮', title: 'Saya Player', text: 'Ambil quest dari brand, kirim bukti, kumpulkan XP, dan tarik reward ke e-wallet/bank.' },
  { id: 'brand', emoji: '🏢', title: 'Saya Brand', text: 'Buat quest, danai escrow, dan tinjau bukti dari player terverifikasi.' },
]

export default function PilihPeran() {
  const [role, setRole] = useState('player')
  const nav = useNavigate()
  return (
    <div className="screen fill">
      <div className="pad" style={{ paddingTop: 32, flex: 1 }}>
        <Logo size={36} />
        <h1 className="h1 mt24">Halo! 👋</h1>
        <p className="ink2 mt8" style={{ lineHeight: 1.55 }}>
          Kamu mau bergabung di XON sebagai apa?
        </p>
        <div className="stack mt24">
          {ROLES.map((r) => (
            <button key={r.id} className={`role-card ${role === r.id ? 'active' : ''}`} onClick={() => setRole(r.id)}>
              <span className="em">{r.emoji}</span>
              <span className="grow">
                <span className="h3" style={{ display: 'block' }}>
                  {r.title}
                </span>
                <span className="small ink2" style={{ display: 'block', marginTop: 4, lineHeight: 1.45 }}>
                  {r.text}
                </span>
              </span>
              <span className={`radio ${role === r.id ? 'on' : ''}`} />
            </button>
          ))}
        </div>
      </div>
      <div className="pad" style={{ paddingBottom: 20 }}>
        <button className="btn btn-primary block" onClick={() => nav(`/masuk/${role}`)}>
          Lanjutkan <ArrowRight size={18} />
        </button>
        <button className="btn block small muted mt8" style={{ height: 40 }} onClick={() => nav('/masuk/admin')}>
          <Shield size={15} /> Masuk sebagai Admin XON
        </button>
      </div>
    </div>
  )
}
