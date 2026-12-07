# Polya.top — web panel

Polya.top platformasining web paneli. Hozir: **admin monitoringi** (frontend TZ — [docs/TZ.md](docs/TZ.md)).
Keyingi bosqichlar: Owner paneli (`/owner`), o'yinchilar uchun web (`/app`).

Stek: Angular 22 (standalone, zoneless, signals, `httpResource`), Angular Material 22 (M3),
ECharts 6 (`ngx-echarts`, lazy), Vitest, ESLint (`angular-eslint`), Prettier.
Backend — `polya_top` (NestJS) REST API `/api/v1`.

## Ishga tushirish

```bash
npm install
# backend: polya_top/apps/api — http://localhost:3000 (proxy.conf.json /api → shu manzil)
npm start                 # http://localhost:4200
```

Kirish: Telegram botda `/web` (yoki admin menyusidagi **🖥 Web panel**) → bir martalik kod (5 daqiqa) →
`/login` sahifasiga. Backend'da `WEB_APP_URL` berilsa, bot to'g'ridan-to'g'ri havola ham yuboradi
(`/auth/callback?code=…`). Panel faqat `ADMIN_TELEGRAM_IDS`dagi adminlar uchun.

## Buyruqlar

| Buyruq | Nima qiladi |
| --- | --- |
| `npm start` | Dev server (proxy bilan) |
| `npm run build` | Produksiya build → `dist/polya-web/browser` |
| `npm test` | Unit testlar (Vitest) |
| `npm run lint` | ESLint, shu jumladan arxitektura chegaralari |
| `npm run api:sync` | Backend'dan OpenAPI olib, `src/app/core/api/schema.d.ts` tiplarini qayta generatsiya qiladi (`API_URL` bilan boshqa manzil) |

API tiplari qo'lda yozilmaydi: backend kontrakti o'zgarsa — `npm run api:sync`, keyin `npm run build`
mos kelmaydigan joylarni ko'rsatadi.

## Tuzilma

```
src/app/
├── core/       # bitta nusxa: auth (token, interceptor, guard), config, i18n, layout (shell, menyu, mavzu)
├── shared/     # holatsiz: ui/ (kpi-card, chart-card, load-state, …), format/ (pipe'lar), utils/
└── features/   # rol bo'yicha lazy bo'limlar: auth, admin, owner, player
```

Qoidalar (ESLint `no-restricted-imports` tekshiradi): `features → core, shared`; `shared → core`;
`core` hech kimga bog'lanmaydi; bir rol paneli boshqasini import qilmaydi.

**Yangi rol paneli qo'shish:** `features/<rol>/<rol>.routes.ts` → `app.routes.ts`da bitta lazy route
(+ `roleGuard`) → `core/layout/navigation.ts`ga menyu bo'limi → `core/auth/guards.ts` `homeFor()`.

**Yangi admin sahifasi:** `features/admin/<bo'lim>/…-page.ts` → `admin.routes.ts` → menyu. Ma'lumot —
`AdminApi` (`httpResource`), filtrlar URL'da (`tableState()` / `periodFilter()`), holatlar — `app-load-state`.

## Qarorlar

- **Sessiya:** access token faqat xotirada, refresh token `localStorage`da; 401 bo'lsa bitta (single-flight)
  refresh va bitta qayta urinish — backend refresh token'ni qayta ishlatishni o'g'irlik deb biladi.
- **Filtrlar = URL:** har bir holat havola bilan ulashiladi va "orqaga" bilan qaytadi.
- **Hisob-kitob backend'da:** foizlar va median/p90 backend'dan keladi (`null` — "ma'lumot yo'q", `—`),
  frontend formulani takrorlamaydi (ADR-0007).
- **Grafiklar:** ranglar validatsiyadan o'tgan palitradan (`shared/ui/chart/tokens.ts`, yorug' va qorong'i
  uchun alohida), entitet rangi doimiy (masalan, "Javobsiz qoldi" har doim bir xil), dual-axis yo'q,
  har bir grafikda "Jadval" ko'rinishi.
- **Vaqt:** API vaqtlari UTC; ekranda shahar zonasida (`Asia/Tashkent`).

## Deploy

Statik fayllar (`dist/polya-web/browser`) — istalgan statik hosting yoki API bilan bitta reverse proxy ortida
(SPA fallback: noma'lum yo'llar → `index.html`). Boshqa domenda bo'lsa: `src/environments/environment.ts`da
to'liq `apiUrl` va backend'da `WEB_ORIGINS` (CORS). Bot havolasi uchun backend'da `WEB_APP_URL`.

**Vercel:** `vercel.json` `/api/*` ni Render'dagi API'ga yo'naltiradi (bitta domen — CORS kerak emas,
`apiUrl` nisbiy `/api/v1` qoladi) va SPA fallback beradi. API manzili o'zgarsa — `vercel.json`dagi `destination`.
