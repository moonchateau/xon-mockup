import { Navigate, Route, Routes } from 'react-router-dom'
import { AdminTabs, BrandTabs, HOME_OF, PhoneFrame, PlayerTabs } from './components/Layout'
import { useStore } from './store/AppStore'

import Splash from './screens/auth/Splash'
import Onboarding from './screens/auth/Onboarding'
import PilihPeran from './screens/auth/PilihPeran'
import Masuk from './screens/auth/Masuk'
import DaftarBrand from './screens/auth/DaftarBrand'

import PBeranda from './screens/player/Beranda'
import PJelajah from './screens/player/Jelajah'
import PDetailQuest from './screens/player/DetailQuest'
import PQuestSaya from './screens/player/QuestSaya'
import PKerjakan from './screens/player/Kerjakan'
import PDompet from './screens/player/Dompet'
import PTarik from './screens/player/TarikSaldo'
import PTarget from './screens/player/Target'
import PProfil from './screens/player/Profil'
import PLevel from './screens/player/Level'
import PKyc from './screens/player/Kyc'
import PMinat from './screens/player/Minat'

import BBeranda from './screens/brand/Beranda'
import BQuestSaya from './screens/brand/QuestSaya'
import BBuatQuest from './screens/brand/BuatQuest'
import BKelola from './screens/brand/KelolaQuest'
import BTinjau from './screens/brand/TinjauBukti'
import BDompet from './screens/brand/Dompet'
import BTopUp from './screens/brand/TopUp'
import BProfil from './screens/brand/Profil'
import BKyb from './screens/brand/KybStatus'
import BLaporan from './screens/brand/Laporan'
import BPaket from './screens/brand/Paket'
import BCariPlayer from './screens/brand/CariPlayer'

import ABeranda from './screens/admin/Beranda'
import AVerifikasi from './screens/admin/Verifikasi'
import AModerasi from './screens/admin/Moderasi'
import ASengketa from './screens/admin/Sengketa'
import AKeuangan from './screens/admin/Keuangan'
import AKybDetail from './screens/admin/KybDetail'
import AKycDetail from './screens/admin/KycDetail'
import AQuestReview from './screens/admin/QuestReview'
import ASengketaDetail from './screens/admin/SengketaDetail'
import AFraudDetail from './screens/admin/FraudDetail'
import AAudit from './screens/admin/Audit'

import Notifikasi from './screens/shared/Notifikasi'
import Sukses from './screens/shared/Sukses'

function Guard({ role, children }) {
  const { state } = useStore()
  if (!state.auth.loggedIn) return <Navigate to="/peran" replace />
  if (state.auth.role !== role) return <Navigate to={HOME_OF[state.auth.role]} replace />
  return children
}

const P = (el) => <Guard role="player">{el}</Guard>
const B = (el) => <Guard role="brand">{el}</Guard>
const A = (el) => <Guard role="admin">{el}</Guard>

export default function App() {
  return (
    <PhoneFrame>
      <Routes>
        <Route path="/" element={<Splash />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/peran" element={<PilihPeran />} />
        <Route path="/masuk/:role" element={<Masuk />} />
        <Route path="/daftar/brand" element={<DaftarBrand />} />
        <Route path="/sukses" element={<Sukses />} />

        {/* ---------- Player ---------- */}
        <Route path="/p" element={P(<PlayerTabs />)}>
          <Route index element={<Navigate to="beranda" replace />} />
          <Route path="beranda" element={<PBeranda />} />
          <Route path="jelajah" element={<PJelajah />} />
          <Route path="quest" element={<PQuestSaya />} />
          <Route path="dompet" element={<PDompet />} />
          <Route path="profil" element={<PProfil />} />
        </Route>
        <Route path="/p/quest/:id" element={P(<PDetailQuest />)} />
        <Route path="/p/kerja/:pid" element={P(<PKerjakan />)} />
        <Route path="/p/tarik" element={P(<PTarik />)} />
        <Route path="/p/target" element={P(<PTarget />)} />
        <Route path="/p/level" element={P(<PLevel />)} />
        <Route path="/p/kyc" element={P(<PKyc />)} />
        <Route path="/p/minat" element={P(<PMinat />)} />
        <Route path="/p/notifikasi" element={P(<Notifikasi role="player" />)} />

        {/* ---------- Brand ---------- */}
        <Route path="/b" element={B(<BrandTabs />)}>
          <Route index element={<Navigate to="beranda" replace />} />
          <Route path="beranda" element={<BBeranda />} />
          <Route path="quest" element={<BQuestSaya />} />
          <Route path="dompet" element={<BDompet />} />
          <Route path="profil" element={<BProfil />} />
        </Route>
        <Route path="/b/buat" element={B(<BBuatQuest />)} />
        <Route path="/b/buat/:id" element={B(<BBuatQuest />)} />
        <Route path="/b/quest/:id" element={B(<BKelola />)} />
        <Route path="/b/tinjau/:pid" element={B(<BTinjau />)} />
        <Route path="/b/topup" element={B(<BTopUp />)} />
        <Route path="/b/kyb" element={B(<BKyb />)} />
        <Route path="/b/laporan" element={B(<BLaporan />)} />
        <Route path="/b/laporan/:id" element={B(<BLaporan />)} />
        <Route path="/b/paket" element={B(<BPaket />)} />
        <Route path="/b/player" element={B(<BCariPlayer />)} />
        <Route path="/b/notifikasi" element={B(<Notifikasi role="brand" />)} />

        {/* ---------- Admin XON ---------- */}
        <Route path="/a" element={A(<AdminTabs />)}>
          <Route index element={<Navigate to="beranda" replace />} />
          <Route path="beranda" element={<ABeranda />} />
          <Route path="verifikasi" element={<AVerifikasi />} />
          <Route path="moderasi" element={<AModerasi />} />
          <Route path="sengketa" element={<ASengketa />} />
          <Route path="keuangan" element={<AKeuangan />} />
        </Route>
        <Route path="/a/kyb/:id" element={A(<AKybDetail />)} />
        <Route path="/a/kyc/:id" element={A(<AKycDetail />)} />
        <Route path="/a/quest/:id" element={A(<AQuestReview />)} />
        <Route path="/a/sengketa/:id" element={A(<ASengketaDetail />)} />
        <Route path="/a/fraud/:id" element={A(<AFraudDetail />)} />
        <Route path="/a/audit" element={A(<AAudit />)} />
        <Route path="/a/notifikasi" element={A(<Notifikasi role="admin" />)} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </PhoneFrame>
  )
}
