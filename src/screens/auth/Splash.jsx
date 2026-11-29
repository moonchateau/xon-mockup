import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../../store/AppStore'
import { HOME_OF } from '../../components/Layout'
import { Logo } from '../../components/ui'

export default function Splash() {
  const { state } = useStore()
  const nav = useNavigate()

  useEffect(() => {
    const t = setTimeout(() => {
      const { loggedIn, role, onboarded } = state.auth
      if (loggedIn) nav(HOME_OF[role], { replace: true })
      else nav(onboarded ? '/peran' : '/onboarding', { replace: true })
    }, 1500)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="splash">
      <div className="anim-pop">
        <Logo size={64} />
      </div>
      <p className="px mt20 anim-rise" style={{ color: 'var(--teal)', fontSize: 13, animationDelay: '.2s' }}>
        AMBIL QUEST · NAIK LEVEL · DAPAT REWARD
      </p>
      <div className="row mt24 anim-rise" style={{ gap: 6, animationDelay: '.35s' }}>
        {[0, 1, 2].map((i) => (
          <span key={i} style={{ width: 8, height: 8, background: i === 1 ? 'var(--teal)' : 'var(--primary)', animation: `blink 1s ${i * 0.2}s step-end infinite` }} />
        ))}
      </div>
    </div>
  )
}
