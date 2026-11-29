# XON — Mobile Web Mockup

A clickable, mobile-only mockup of **XON**, a quest marketplace (fully in Bahasa Indonesia). It follows the brief in `XON - Dev information.pdf`. There is **no backend**: all data is mock data in a single store, saved in the browser's `localStorage`, so actions by one role show up for the others.

| Role | What they do in the mockup |
|---|---|
| **Player** | Log in with phone + OTP, KYC (KTP, NIK check, liveness selfie, 18+, same-name bank account), browse the quest feed as a list or map, take quests (slot locked until the deadline), submit camera photo/video with GPS and timestamp, get paid into the wallet, withdraw, earn XP/levels/badges/streaks, rate brands |
| **Brand** | Register + KYB (NIB/NPWP/akta, PIC KYC, power of attorney for agencies, brand-ownership code, 2FA), create quests (or use UMKM templates), fund escrow, review the proof queue (approve/reject + 1–5 rating, map, auto-checks), reports with PDF export, packages, find & invite players |
| **Admin XON** | KYB/KYC verification, first-quest review, reported quests & takedowns, anti-fraud flags & appeals, disputes (24-hour SLA), finance/ledger, audit log |

## Running it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static output in dist/
```

On desktop the app sits in a phone frame. On wide screens (≥960px) a **Panel Demo** appears with a role switcher (Player / Brand / Admin), the demo flow, and buttons to reset data or switch back to the demo accounts.

## Demo flow

1. **Brand** (Kopi Senja) → `+` → "Template UMKM" → publish → escrow is locked
2. **Player** (Dimas) → Jelajah → open the quest → *Ambil Quest*
3. **Player** → tick tasks → detect GPS → take a camera photo → link → *Kirim Bukti* → auto-checks
4. **Brand** → Quest → Review → *Setujui & Bayar* with a rating (or *Tolak* with a reason)
5. **Player** → reward arrives, XP + streak bonus, rate the brand
6. **Admin** → approve a KYB, take down a reported quest, decide a dispute, block a fraud account

Also try: **register a new player** (`Masuk → Daftar sebagai player baru` → city & interests → KYC; set a birth year of 2010 to see the under-18 rejection) and **register a new brand** (`Masuk Brand → Daftar & verifikasi usaha` → KYB → approve it as Admin).

## Business rules in the mockup

All rules live in [`src/data/mock.js`](src/data/mock.js) (`RULES`, `LEVELS`, `PACKAGES`, `KYB_TIERS`, `BANNED`).

| Rule | Value | Source |
|---|---|---|
| Auto-approve if not reviewed (and auto-checks are clean) | 48 hours | brief |
| Dispute SLA | 24 hours | brief |
| XP per quest | easy 5 / medium 7 / hard 10 | brief (5–10 XP) |
| Streak bonus | 3 days + 30 perfect quests → +2 XP/quest, resets on a non-perfect rating | brief |
| Levels | Bronze 0 · Silver 2.500 · Gold 5.000 · Platinum 10.000 XP | **assumption** (brief: "Ambang XP: 10000") |
| Minimum withdrawal | Rp50.000 | **assumption** (brief: `[Rp__]`) |
| Daily withdrawal limit / daily quest limit | Rp5 jt / 5 quests | **assumption** |
| Service fee | 5% of escrow | **assumption** |
| Minimum reward (BAD BRAND) | Rp25.000 (Rp50.000) | **assumption** |
| Package quotas (Starter/Pro/Bisnis) | 3 / 15 / 50 active quests | **assumption** |

## Structure (for backend work later)

```
src/
  data/mock.js         rules, constants & seed data (players, brands, quests, submissions, disputes, flags…)
  store/AppStore.jsx   reducer + every action (TAKE_QUEST, SUBMIT_PROOF, APPROVE_WORK, KYB_DECISION,
                       RESOLVE_DISPUTE, TAKEDOWN_QUEST, AUTO_APPROVE_DUE, …) — maps 1:1 to future API endpoints
  components/          Layout (phone frame, tab bars), QuestCard, ui (MapView, AutoChecks, Tier, …)
  screens/auth         splash, onboarding, role choice, login (OTP / email + 2FA), brand registration (KYB)
  screens/player       Beranda, Jelajah (list/map), Detail, Quest Saya, Kerjakan (proof), Dompet, Tarik,
                       Target, Level, Profil, KYC, Minat
  screens/brand        Beranda, Quest, Buat Quest, Kelola, Tinjau Bukti, Laporan, Paket, Cari Player,
                       KYB Status, Dompet, Top Up, Profil
  screens/admin        Beranda, Verifikasi, Moderasi, Sengketa, Keuangan + detail screens & Audit
```

Stack: Vite + React 18 + React Router (HashRouter) + lucide-react. Plain CSS ([`src/styles.css`](src/styles.css)); fonts Inter + Silkscreen (pixel).

## Deploying to GitHub Pages

The workflow in [.github/workflows/deploy.yml](.github/workflows/deploy.yml) builds and deploys on every push to `master` (or `main`). In the repo set **Settings → Pages → Source → GitHub Actions**. The build works under any repo name (relative `base: './'` + `#/` routing).
