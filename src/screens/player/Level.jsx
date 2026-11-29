import { useNavigate } from 'react-router-dom'
import { Check, Flame, Lock } from 'lucide-react'
import { BADGES, LEVELS, RULES, XP_BY_DIFFICULTY, levelIdx, levelOf, nextLevelOf } from '../../data/mock'
import { useMe, useQuestHelpers, useStore } from '../../store/AppStore'
import { Screen } from '../../components/Layout'
import { ProgressBar, Tier, TopBar, XpTag } from '../../components/ui'
import QuestCard from '../../components/QuestCard'

export default function Level() {
  const nav = useNavigate()
  const { state, dispatch, showToast } = useStore()
  const { player, playerId } = useMe()
  const { brandOf } = useQuestHelpers()
  const lvl = levelOf(player.xp)
  const next = nextLevelOf(player.xp)
  const myIdx = levelIdx(lvl.id)
  const streak = player.streak || { days: 0, total: 0, bonus: false }
  const mine = state.participations.filter((p) => p.playerId === playerId)
  const approved = mine.filter((p) => p.status === 'selesai').length
  const rejected = mine.filter((p) => p.status === 'ditolak').length
  const passRate = approved + rejected ? Math.round((approved / (approved + rejected)) * 100) : 100
  const ratings = mine.filter((p) => p.review).map((p) => p.review.rating)
  const avgRating = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : '–'
  const locked = state.quests.filter((q) => q.status === 'aktif' && !brandOf(q).blocked && levelIdx(q.minLevel) > myIdx).sort((a, b) => levelIdx(a.minLevel) - levelIdx(b.minLevel))
  const toNext = next ? next.min - player.xp : 0

  return (
    <Screen className="pb-nav">
      <TopBar title="Level & Reputasi" />
      <div className="pad">
        {/* Level saat ini */}
        <div className="hero teal center">
          <div style={{ fontSize: 52 }}>{lvl.emoji}</div>
          <div className="h1 mt8" style={{ fontSize: 26 }}>
            {lvl.name.toUpperCase()}
          </div>
          <div className="px text-teal mt4">{player.xp.toLocaleString('id-ID')} XP</div>
          {next ? (
            <>
              <div className="mt16">
                <ProgressBar value={player.xp - lvl.min} max={next.min - lvl.min} variant="pixel teal" />
              </div>
              <div className="row between xs bold mt8">
                <span className="muted-w">{lvl.min.toLocaleString('id-ID')}</span>
                <span>
                  {next.emoji} {next.name} di {next.min.toLocaleString('id-ID')} XP
                </span>
              </div>
            </>
          ) : (
            <p className="small mt12">Kamu sudah di level tertinggi. Pertahankan reputasimu!</p>
          )}
        </div>

        {next && (
          <div className="card mt12 outline-primary">
            <div className="bold small">Syarat naik ke {next.name}</div>
            <div className="check-row mt8">
              <span className="check-dot wait" />
              <span className="grow">
                Kumpulkan <b>{toNext.toLocaleString('id-ID')} XP</b> lagi
              </span>
              <span className="xs muted bold">≈ {Math.ceil(toNext / XP_BY_DIFFICULTY.sedang)} quest</span>
            </div>
            <div className="check-row">
              <span className="check-dot ok">
                <Check size={13} strokeWidth={3} />
              </span>
              <span className="grow">Akun terverifikasi & tidak sedang diblokir</span>
            </div>
            <p className="xs muted mt8">Membuka: {next.perk}.</p>
          </div>
        )}

        {/* Tangga level */}
        <div className="section-head">
          <h2>Tingkatan</h2>
        </div>
        <div className="menu-group">
          {LEVELS.map((l, i) => {
            const state_ = i < myIdx ? 'done' : i === myIdx ? 'now' : 'lock'
            return (
              <div key={l.id} className="list-item" style={{ opacity: state_ === 'lock' ? 0.7 : 1 }}>
                <span className="list-ic" style={{ background: 'var(--surface-2)', fontSize: 20 }}>
                  {l.emoji}
                </span>
                <span className="grow">
                  <span className="row gap6">
                    <Tier level={l.id} />
                    <span className="xs muted bold">{l.min.toLocaleString('id-ID')} XP</span>
                  </span>
                  <span className="xs ink2" style={{ display: 'block', marginTop: 4 }}>
                    {l.perk}
                  </span>
                </span>
                {state_ === 'done' ? <Check size={18} color="var(--success)" /> : state_ === 'now' ? <span className="badge primary">Saat ini</span> : <Lock size={16} color="var(--muted)" />}
              </div>
            )
          })}
        </div>

        {/* Aturan XP */}
        <div className="card mt12">
          <div className="bold small mb8">Cara dapat XP</div>
          {Object.entries(XP_BY_DIFFICULTY).map(([d, xp]) => (
            <div key={d} className="kv">
              <span>Quest lolos · {d}</span>
              <span>
                <XpTag xp={xp} />
              </span>
            </div>
          ))}
          <div className="kv">
            <span>Bonus streak (per quest sempurna)</span>
            <span>
              <XpTag xp={RULES.streakBonusXp} />
            </span>
          </div>
          <div className="kv">
            <span>Membatalkan quest</span>
            <span className="text-danger">−{RULES.cancelXpPenalty} XP</span>
          </div>
        </div>

        {/* Reputasi */}
        <div className="section-head">
          <h2>Reputasi</h2>
          <span className="px text-teal">{player.reputation}/100</span>
        </div>
        <div className="card">
          <ProgressBar value={player.reputation} max={100} variant={player.reputation < 60 ? 'danger' : 'teal'} />
          <div className="stat-grid mt12">
            <div className="stat">
              <div className="v">{avgRating}</div>
              <div className="k">Rating brand</div>
            </div>
            <div className="stat">
              <div className="v">{passRate}%</div>
              <div className="k">Tingkat lolos</div>
            </div>
            <div className="stat">
              <div className="v">{approved}</div>
              <div className="k">Quest lolos</div>
            </div>
          </div>
          <p className="xs muted mt12" style={{ lineHeight: 1.5 }}>
            Rating dari brand dan tingkat lolos memengaruhi skor. Pembatalan (−{RULES.cancelRepPenalty}) atau penolakan (−{RULES.rejectRepPenalty}) berulang menurunkan skor.
          </p>
        </div>

        {/* Streak */}
        <div className="section-head">
          <h2>Daily Quest & Streak</h2>
        </div>
        <div className="card">
          <div className="row">
            <span className="list-ic" style={{ background: 'var(--warning-50)', color: 'var(--warning)' }}>
              <Flame size={20} />
            </span>
            <div className="grow">
              <div className="bold">Streak {streak.days} hari</div>
              <div className="xs muted">
                {Math.min(streak.total, RULES.streakQuests)}/{RULES.streakQuests} quest dengan skor sempurna
              </div>
            </div>
            <span className={`badge ${streak.bonus ? 'success' : 'neutral'}`}>{streak.bonus ? 'Bonus aktif' : 'Belum aktif'}</span>
          </div>
          <div className="mt12">
            <ProgressBar value={streak.total} max={RULES.streakQuests} variant="pixel" />
          </div>
          <div className="banner primary mt12">
            <span>📜</span>
            <div>
              Beruntun {RULES.streakDays} hari dan total {RULES.streakQuests} quest dengan skor sempurna (bintang 5) → hari ke-4 dan seterusnya <b>+{RULES.streakBonusXp} XP</b> per quest. Jika ada skor tidak sempurna, kembali normal.
            </div>
          </div>
          <div className="xs muted bold mt12 mb8">MISI HARIAN</div>
          {state.dailies.map((d) => (
            <div key={d.id} className="check-row">
              <span className={`check-dot ${d.done ? 'ok' : 'wait'}`}>{d.done && <Check size={13} strokeWidth={3} />}</span>
              <span className={`grow ${d.done ? 'muted' : ''}`}>{d.title}</span>
              <XpTag xp={d.xp} />
            </div>
          ))}
        </div>

        {/* Badge */}
        <div className="section-head">
          <h2>Badge</h2>
          <span className="xs muted bold">Ketuk badge untuk jadikan title</span>
        </div>
        <div className="card">
          <div className="cat-grid" style={{ gap: '14px 6px' }}>
            {BADGES.map((b) => {
              const owned = (player.badges || []).includes(b.id)
              const isTitle = player.titleBadge === b.id
              return (
                <button
                  key={b.id}
                  className={`badge-tile ${owned ? '' : 'off'}`}
                  onClick={() => {
                    if (!owned) return showToast(`Terkunci: ${b.desc}`, 'info')
                    dispatch({ type: 'SET_TITLE_BADGE', playerId, badge: b.id })
                    showToast(`"${b.name}" jadi title di profilmu`)
                  }}
                >
                  <span className="ic" style={isTitle ? { borderColor: 'var(--teal)', boxShadow: '0 0 0 3px var(--teal-50)' } : undefined}>
                    {b.emoji}
                  </span>
                  {b.name}
                </button>
              )
            })}
          </div>
        </div>

        {/* Quest terkunci */}
        {locked.length > 0 && (
          <>
            <div className="section-head">
              <h2>🔒 Quest Terkunci (Target)</h2>
            </div>
            <div className="stack">
              {locked.map((q) => (
                <QuestCard key={q.id} quest={q} lockable showSlots={false} />
              ))}
            </div>
            <button className="btn btn-soft block mt12" onClick={() => nav('/p/jelajah?urut=reward')}>
              Cari quest untuk kumpulkan XP
            </button>
          </>
        )}
      </div>
    </Screen>
  )
}
