import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Confetti } from '../../components/ui'

export default function Sukses() {
  const { state: s } = useLocation()
  const nav = useNavigate()
  if (!s) return <Navigate to="/" replace />

  return (
    <div className="screen fill">
      {s.confetti && <Confetti />}
      <div className="success-screen">
        <div className="success-ic anim-pop">{s.emoji || '✅'}</div>
        <h1 className="h1 anim-rise" style={{ animationDelay: '.1s', fontSize: 21, lineHeight: 1.3 }}>
          {s.title}
        </h1>
        <p className="ink2 mt12 anim-rise" style={{ lineHeight: 1.6, animationDelay: '.2s', maxWidth: 320 }}>
          {s.text}
        </p>
        {s.extra && (
          <div className="row mt20 anim-rise" style={{ gap: 8, animationDelay: '.3s' }}>
            {s.extra.map((x) => (
              <span key={x} className="badge teal" style={{ height: 30, fontSize: 12.5 }}>
                {x}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="pad stack" style={{ paddingBottom: 28 }}>
        {s.primary && (
          <button className="btn btn-primary block" onClick={() => nav(s.primary.to, { replace: true })}>
            {s.primary.label}
          </button>
        )}
        {s.secondary && (
          <button className="btn btn-ghost block" onClick={() => nav(s.secondary.to, { replace: true })}>
            {s.secondary.label}
          </button>
        )}
      </div>
    </div>
  )
}
