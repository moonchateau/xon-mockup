import { useNavigate } from 'react-router-dom'
import { CalendarDays, Clock, Globe, Lock, MapPin, Users } from 'lucide-react'
import { kategoriById, levelIdx, levelOf } from '../data/mock'
import { useMe, useQuestHelpers } from '../store/AppStore'
import { durasi, labelSisaHari, rupiah } from '../utils/format'
import { BrandName, ProgressBar, StatusBadge, Tier, XpTag } from './ui'

export function QuestCover({ quest, size = 52 }) {
  const k = kategoriById(quest.category)
  return (
    <div className="qcover" style={{ background: k.color + '22', border: `1px solid ${k.color}44`, width: size, height: size, fontSize: size * 0.5 }}>
      {k.emoji}
    </div>
  )
}

export function SlotInfo({ quest, compact }) {
  const { filled } = useQuestHelpers()
  const f = Math.min(filled(quest), quest.slots)
  const left = quest.slots - f
  return (
    <div className={compact ? '' : 'mt12'}>
      <div className="row between xs" style={{ marginBottom: 6 }}>
        <span className="muted bold row gap4">
          <Users size={13} /> {f}/{quest.slots} slot terisi
        </span>
        <span className={`bold ${left === 0 ? 'muted' : left <= 2 ? 'text-danger' : 'text-teal'}`}>
          {left === 0 ? 'Penuh' : left <= 2 ? `Sisa ${left} slot!` : `${left} slot tersisa`}
        </span>
      </div>
      <ProgressBar value={f} max={quest.slots} variant={left <= 2 ? 'danger' : 'pixel'} thin />
    </div>
  )
}

export function LocationTag({ quest }) {
  return quest.online ? (
    <span className="tag">
      <Globe size={13} /> Online
    </span>
  ) : (
    <span className="tag">
      <MapPin size={13} /> {quest.distanceKm != null ? `${String(quest.distanceKm).replace('.', ',')} km · ` : ''}
      {quest.location}
    </span>
  )
}

/**
 * Kartu quest.
 * lockable: tampilkan gembok jika level player belum cukup (sisi player).
 */
export default function QuestCard({ quest, to, status, showSlots = true, right, lockable }) {
  const nav = useNavigate()
  const { brandOf } = useQuestHelpers()
  const { player } = useMe()
  const brand = brandOf(quest)
  const locked = lockable && player && levelIdx(levelOf(player.xp).id) < levelIdx(quest.minLevel)

  return (
    <button className={`card tap qcard ${locked ? 'locked' : ''}`} onClick={() => nav(to || `/p/quest/${quest.id}`)}>
      <div className="row top">
        <QuestCover quest={quest} />
        <div className="grow">
          <div className="row between gap6">
            <span className="xs muted" style={{ minWidth: 0 }}>
              <BrandName brand={brand} size="xs" />
            </span>
            {status ? <StatusBadge status={status} /> : right}
          </div>
          <div className="title clamp2 mt4">{quest.title}</div>
        </div>
      </div>
      <div className="qmeta">
        <LocationTag quest={quest} />
        <span className="tag">
          <CalendarDays size={13} /> {labelSisaHari(quest.endDate)}
        </span>
        <span className="tag">
          <Clock size={13} /> ±{durasi(quest.durationMin)}
        </span>
      </div>
      <div className="row between mt12">
        <span className="price">
          {rupiah(quest.reward)} <small>reward</small>
        </span>
        <span className="row gap6">
          {quest.minLevel !== 'bronze' && <Tier level={quest.minLevel} />}
          <XpTag xp={quest.xp} />
        </span>
      </div>
      {showSlots && <SlotInfo quest={quest} />}
      {locked && (
        <div className="lock-veil">
          <span className="badge neutral" style={{ height: 30, fontSize: 12, gap: 6 }}>
            <Lock size={13} /> Terkunci · butuh level <Tier level={quest.minLevel} />
          </span>
        </div>
      )}
    </button>
  )
}
