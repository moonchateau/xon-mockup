import { useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, BadgeCheck, Check, CheckCircle2, Info, Minus, Star, X } from 'lucide-react'
import { useStore } from '../store/AppStore'
import { levelOf, LEVELS } from '../data/mock'

export function TopBar({ title, back = true, right, variant, onBack, backTo }) {
  const nav = useNavigate()
  const goBack = () => {
    if (onBack) return onBack()
    if (backTo) return nav(backTo)
    if (window.history.state?.idx > 0) nav(-1)
    else nav('/')
  }
  return (
    <header className={`topbar ${variant || ''}`}>
      {back && (
        <button className={`icon-btn ${variant === 'clear' ? 'solid' : ''}`} onClick={goBack} aria-label="Kembali">
          <ArrowLeft size={21} />
        </button>
      )}
      <h1 style={{ paddingLeft: back ? 0 : 6 }}>{title}</h1>
      {right}
    </header>
  )
}

export function Logo({ size = 28, style }) {
  return (
    <span className="logo" style={{ fontSize: size, ...style }}>
      XON
    </span>
  )
}

export function Avatar({ name = '?', color = '#7C5CFF', size = 40, square }) {
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
    .toUpperCase()
  return (
    <div className={`avatar ${square ? 'sq' : ''}`} style={{ width: size, height: size, background: color, fontSize: size * 0.38, borderRadius: square ? size * 0.28 : undefined }}>
      {initials}
    </div>
  )
}

export function Stars({ value = 0, size = 14, onChange, large }) {
  return (
    <span className={`stars ${large ? 'lg' : ''}`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const on = i <= Math.round(value)
        const icon = <Star size={size} fill={on ? 'currentColor' : 'none'} strokeWidth={on ? 0 : 1.8} color={on ? undefined : '#46527a'} />
        return onChange ? (
          <button key={i} type="button" onClick={() => onChange(i)} aria-label={`${i} bintang`}>
            {icon}
          </button>
        ) : (
          <span key={i}>{icon}</span>
        )
      })}
    </span>
  )
}

export function ProgressBar({ value, max = 100, variant = '', thin }) {
  const pct = Math.max(0, Math.min(100, (value / (max || 1)) * 100))
  return (
    <div className={`bar ${variant} ${thin ? 'thin' : ''}`}>
      <i style={{ width: pct + '%' }} />
    </div>
  )
}

export function Ring({ value, max = 100, size = 120, stroke = 12, color = 'var(--primary)', track = 'var(--surface-3)', children }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(1, value / (max || 1)))
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="butt" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: 'stroke-dashoffset 0.8s ease' }} />
      </svg>
      <div className="label">{children}</div>
    </div>
  )
}

export function Sheet({ open, onClose, title, subtitle, children }) {
  if (!open) return null
  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog">
        <div className="grabber" />
        {title && <h3>{title}</h3>}
        {subtitle && <p className="small muted mb16" style={{ lineHeight: 1.5 }}>{subtitle}</p>}
        {children}
      </div>
    </>
  )
}

export function Empty({ emoji = '📭', title, text, action }) {
  return (
    <div className="empty">
      <div className="em">{emoji}</div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action && <div className="mt16">{action}</div>}
    </div>
  )
}

export function Toast() {
  const { toast } = useStore()
  if (!toast) return null
  return (
    <div className="toast" key={toast.key}>
      {toast.kind === 'info' ? <Info size={18} color="var(--info)" /> : toast.kind === 'error' ? <X size={18} color="var(--danger)" /> : <CheckCircle2 size={18} color="var(--success)" />}
      {toast.msg}
    </div>
  )
}

export function Confetti({ count = 40 }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.6,
        dur: 1.8 + Math.random() * 1.6,
        color: ['#FFC531', '#2EE6C5', '#3DDC97', '#FF6B6B', '#5AA9FF'][i % 5],
      })),
    [count],
  )
  return (
    <div className="confetti">
      {pieces.map((p, i) => (
        <i key={i} style={{ left: p.left + '%', background: p.color, animationDelay: p.delay + 's', animationDuration: p.dur + 's' }} />
      ))}
    </div>
  )
}

const STATUS = {
  berjalan: { label: 'Dikerjakan', cls: 'info' },
  ditinjau: { label: 'Ditinjau', cls: 'warning' },
  ditolak: { label: 'Ditolak', cls: 'danger' },
  sengketa: { label: 'Sengketa', cls: 'danger' },
  selesai: { label: 'Selesai', cls: 'success' },
  aktif: { label: 'Tayang', cls: 'success' },
  draf: { label: 'Draf', cls: 'neutral' },
  ditinjau_admin: { label: 'Ditinjau Admin', cls: 'warning' },
  takedown: { label: 'Diturunkan', cls: 'danger' },
  lolos: { label: 'Terverifikasi', cls: 'success' },
  diproses: { label: 'Diproses', cls: 'warning' },
  belum: { label: 'Belum verifikasi', cls: 'neutral' },
  terbuka: { label: 'Terbuka', cls: 'warning' },
  diblokir: { label: 'Diblokir', cls: 'danger' },
  aman: { label: 'Aman', cls: 'success' },
}
export function StatusBadge({ status, label }) {
  const s = STATUS[status] || { label: status, cls: 'neutral' }
  return <span className={`badge ${s.cls}`}>{label || s.label}</span>
}

/** Pill tingkatan level (Bronze/Silver/Gold/Platinum) */
export function Tier({ xp, level, short }) {
  const l = level ? LEVELS.find((x) => x.id === level) : levelOf(xp)
  return (
    <span className={`tier ${l.id}`}>
      {short ? l.emoji : `${l.emoji} ${l.name}`}
    </span>
  )
}

export function XpTag({ xp }) {
  return <span className="xp">+{xp} XP</span>
}

export function Toggle({ on, onChange, label }) {
  return <button type="button" className={`toggle ${on ? 'on' : ''}`} onClick={onChange} aria-label={label} aria-pressed={on} />
}

/** Nama brand + badge terverifikasi + label BAD BRAND */
export function BrandName({ brand, size = 'small', showBad = true }) {
  if (!brand) return null
  return (
    <span className={`row gap4 ${size} bold`} style={{ display: 'inline-flex', minWidth: 0 }}>
      <span className="ellipsis">{brand.name}</span>
      {brand.kyb?.status === 'lolos' && !brand.badBrand && <BadgeCheck size={14} color="var(--teal)" style={{ flexShrink: 0 }} />}
      {showBad && brand.badBrand && <span className="badge solid-danger" style={{ height: 18, fontSize: 9, padding: '0 5px' }}>BAD BRAND</span>}
    </span>
  )
}

/** Peta simulasi: pin quest, posisi player, radius */
export function MapView({ pins = [], me = { x: 50, y: 55 }, selected, onSelect, radius, tall, height, legend }) {
  return (
    <div className={`map ${tall ? 'tall' : ''}`} style={height ? { height } : undefined}>
      {radius && <span className="radius" style={{ left: radius.x + '%', top: radius.y + '%', width: radius.size, height: radius.size }} />}
      {pins.map((p) => (
        <button
          key={p.id}
          className={`pin ${p.dim ? 'dim' : ''} ${selected === p.id ? 'sel' : ''}`}
          style={{ left: p.x + '%', top: p.y + '%' }}
          onClick={() => onSelect?.(p.id)}
          aria-label={p.label}
        >
          <span className="bubble">{p.label}</span>
        </button>
      ))}
      {me && <span className="me" style={{ left: me.x + '%', top: me.y + '%' }} title="Lokasi kamu" />}
      {legend && <span className="legend">{legend}</span>}
    </div>
  )
}

const CHECK_LABEL = {
  gps: ['Radius GPS', 'Lokasi berada di dalam radius quest'],
  waktu: ['Waktu', 'Diambil dalam periode quest'],
  duplikat: ['Hash foto duplikat', 'Foto tidak pernah dipakai sebelumnya'],
}
/** Hasil verifikasi otomatis */
export function AutoChecks({ checks, ai, compact }) {
  if (!checks) return null
  return (
    <div>
      {Object.entries(CHECK_LABEL).map(([k, [label, desc]]) => {
        const v = checks[k] || 'n/a'
        return (
          <div key={k} className="check-row">
            <span className={`check-dot ${v === 'lolos' ? 'ok' : v === 'gagal' ? 'fail' : 'na'}`}>
              {v === 'lolos' ? <Check size={14} strokeWidth={3} /> : v === 'gagal' ? <X size={14} strokeWidth={3} /> : <Minus size={14} />}
            </span>
            <span className="grow">
              {label}
              {!compact && <span className="xs muted" style={{ display: 'block', fontWeight: 500 }}>{v === 'n/a' ? 'Tidak diperlukan untuk quest ini' : desc}</span>}
            </span>
            <span className={`xs bold ${v === 'lolos' ? 'text-success' : v === 'gagal' ? 'text-danger' : 'muted'}`}>{v === 'lolos' ? 'Lolos' : v === 'gagal' ? 'Gagal' : '—'}</span>
          </div>
        )
      })}
      {ai && (
        <div className="banner teal mt8" style={{ flexDirection: 'column', gap: 4 }}>
          <span className="bold row between" style={{ width: '100%' }}>
            <span>🤖 Bantuan verifikasi AI</span>
            <span className="px">{ai.score}/100</span>
          </span>
          {ai.notes.map((n, i) => (
            <span key={i} className="xs">
              • {n}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

const THUMB_BG = ['linear-gradient(135deg,#3b2f63,#22305a)', 'linear-gradient(135deg,#1f4a46,#1d2f4f)', 'linear-gradient(135deg,#5a3a24,#2a2f4f)', 'linear-gradient(135deg,#4a2342,#23305a)']
/** Thumbnail foto bukti dengan cap waktu & GPS */
export function ProofThumbs({ photos = [], video }) {
  const items = [...photos.map((p) => ({ ...p, kind: 'photo' })), ...(video ? [{ name: video, kind: 'video' }] : [])]
  if (!items.length) return null
  return (
    <div className="thumb-grid">
      {items.map((p, i) => (
        <div key={i} className="thumb" style={{ background: THUMB_BG[i % THUMB_BG.length] }}>
          {p.kind === 'video' ? '🎥' : '🖼️'}
          <span className="stamp">
            {p.kind === 'video' ? 'VIDEO' : p.ts ? new Date(p.ts).toLocaleString('id-ID', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''}
            {p.gps ? <><br />📍 {p.gps}</> : null}
          </span>
        </div>
      ))}
    </div>
  )
}

/** Atur warna status bar pada bingkai ponsel desktop */
export function useStatusBar(bg) {
  useEffect(() => {
    const el = document.querySelector('.phone')
    if (!el) return
    el.style.setProperty('--sb-bg', bg || 'var(--bg)')
    return () => el.style.removeProperty('--sb-bg')
  }, [bg])
}
