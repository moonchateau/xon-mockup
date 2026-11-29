import { useState } from 'react'
import { useStore } from '../../store/AppStore'
import { tanggalJam } from '../../utils/format'
import { Screen } from '../../components/Layout'
import { Empty, TopBar } from '../../components/ui'

const FILTERS = [
  ['semua', 'Semua', null],
  ['kyb', 'KYB', /kyb/i],
  ['kyc', 'KYC', /kyc/i],
  ['quest', 'Quest', /quest|laporan/i],
  ['sengketa', 'Sengketa', /sengketa/i],
  ['fraud', 'Anti-fraud', /akun diblokir|flag|banding/i],
]

export default function Audit() {
  const { state } = useStore()
  const [f, setF] = useState('semua')
  const re = FILTERS.find((x) => x[0] === f)[2]
  const list = state.adminLog.filter((l) => !re || re.test(l.action))

  return (
    <Screen className="pb-nav">
      <TopBar title="Audit Log" backTo="/a/beranda" />
      <div className="pad">
        <p className="small muted mb12">Setiap keputusan admin dicatat permanen: siapa, kapan, dan alasannya.</p>
        <div className="chips mb16">
          {FILTERS.map(([id, label]) => (
            <button key={id} className={`chip ${f === id ? 'active' : ''}`} onClick={() => setF(id)}>{label}</button>
          ))}
        </div>
        {list.length === 0 ? (
          <Empty emoji="📜" title="Tidak ada catatan" text="Belum ada keputusan pada kategori ini." />
        ) : (
          <div className="card">
            <div className="timeline">
              {list.map((l, i) => (
                <div key={l.id} className={`tl-item ${i === 0 ? 'now' : 'done'}`}>
                  <div className="t">{l.action}</div>
                  <div className="small">{l.target}</div>
                  {l.note && <div className="d" style={{ fontStyle: 'italic' }}>"{l.note}"</div>}
                  <div className="d">{l.by} · {tanggalJam(l.date)}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Screen>
  )
}
