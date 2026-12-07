# Polya.top Web — Texnik Topshiriq (TZ)

|                 |                                                                    |
| --------------- | ------------------------------------------------------------------ |
| **Versiya**     | 1.0                                                                |
| **Sana**        | 2026-12-06                                                         |
| **Asos**        | `polya_top/docs/TZ.md` v1.0 (backend TZ), 16-bo'lim holati bo'yicha |
| **Birinchi bosqich** | Admin paneli: to'liq statistika va nazorat (backend TZ AD-5) |

> Belgilar: **[F1]** — birinchi bosqich (shu ishda qilinadi), **[F2]**, **[F3]** — keyingi bosqichlar.
> Backend TZ'dagi atamalar (Venue, Pitch, Booking, StandingBooking, Lineup…) o'zgarmasdan ishlatiladi.

---

## 1. Maqsad

Polya.top hozir to'liq Telegram bot orqali ishlaydi. Admin platformani faqat `/stats`, `/pending`,
`/blockuser` kabi buyruqlar bilan boshqaradi: ular **jamlangan raqamlar** beradi, lekin
**kim, qayerda, qachon, nima qilyapti** — degan savolga javob bermaydi.

Web ilovaning birinchi vazifasi — Admin uchun **to'liq nazorat paneli**:

1. Platformaning umumiy holati bir qarashda (KPI, trend, voronka).
2. **Har bir stadion va har bir egasi bo'yicha**: nechta so'rov keldi, nechtasini tasdiqladi,
   nechtasini rad etdi, nechtasiga **javob bermadi** (muddati o'tdi), hozir nechta so'rov **kutib turibdi**,
   o'rtacha qancha vaqtda javob beradi.
3. Har bir bandlovning to'liq tarixi (audit): kim yaratdi, kim tasdiqladi/rad etdi, qachon, nima sabab.
4. Har bir foydalanuvchi profili: bandlovlari, ishonchliligi (reputatsiya), holati.
5. Admin amallari (bot'dagi bilan bir xil use case'lar): stadionni tasdiqlash/rad etish, bloklash,
   PREMIUM uzaytirish, foydalanuvchini bloklash, sharh moderatsiyasi.

Ikkinchi vazifa — **kengaytiriladigan asos**: keyin shu ilovaga Owner paneli, Staff paneli va oddiy
o'yinchilar uchun web-versiya qo'shilganda arxitektura qayta yozilmaydi.

### 1.1 Muvaffaqiyat mezonlari

| Mezon                                                              | Maqsad                          |
| ------------------------------------------------------------------ | ------------------------------- |
| "X stadion egasi so'rovlarga javob beryaptimi?" savoliga javob      | ≤ 2 bosish (Egalar → qator)     |
| Hozir kutilayotgan so'rovlar ro'yxati                              | Bosh sahifada, real vaqtga yaqin (≤ 60 s) |
| Bandlov tarixi (kim, qachon, nima)                                 | Har bir bandlov uchun to'liq    |
| Sahifa yuklanishi (p95, 10k bandlovgacha)                          | < 1.5 s                         |
| Yangi rol paneli (masalan, Owner) qo'shish                         | Faqat yangi `features/<rol>` papkasi + 1 qator route |

---

## 2. Rollar va kirish

| Rol         | Web'da                        | Bosqich |
| ----------- | ----------------------------- | ------- |
| **Admin**   | To'liq panel (`/admin/**`)    | **F1**  |
| Moderator   | Sharhlar moderatsiyasi        | F2      |
| Owner       | O'z stadionlari: so'rovlar, jadval, statistika (`/owner/**`) | F2 |
| Staff       | Biriktirilgan stadion so'rovlari (`/owner/**`, cheklangan)   | F2 |
| Player      | Qidiruv, bandlash, e'lonlar (`/app/**`)                      | F3 |

**Qoidalar:**

- Rol backend'dan (`GET /me` → `roles[]`) olinadi. Frontend rolni **faqat UI uchun** tekshiradi
  (menyu, route guard). Haqiqiy ruxsat har doim backend'da (`AdminGuard`, resurs egaligi).
- Bitta odam bir nechta rolga ega bo'lishi mumkin. Kirgandan keyin u ruxsati bor eng yuqori
  panelga yo'naltiriladi; rollar orasida almashtirgich (F2) bo'ladi.

### 2.1 Autentifikatsiya

Backend hozir faqat Telegram Mini App `initData` bilan kiradi (ID-7). Oddiy brauzerda `initData`
yo'q, shuning uchun **bot orqali bir martalik kirish kodi** qo'shiladi:

1. Foydalanuvchi botga `/web` yozadi (yoki admin menyusidagi `🖥 Web panel` tugmasi).
2. Bot bir martalik kod va havola yuboradi: `https://<web>/auth/callback?code=<kod>`
   (kod — 32 bayt tasodifiy, Redis'da **5 daqiqa**, **bir marta** ishlatiladi).
3. Havola bosilganda (yoki kod qo'lda kiritilganda) web `POST /auth/code` chaqiradi va
   mavjud token juftligini oladi (access 15 daqiqa + refresh 30 kun, rotatsiya — ID-7 bilan bir xil).
4. Bloklangan akkaunt kira olmaydi (`ACCOUNT_BLOCKED`).

Nega shu usul: (a) brauzerda Telegram Login Widget uchun BotFather'da domen sozlash kerak va u
`localhost`da ishlamaydi; (b) kod faqat Telegram akkaunt egasiga keladi — parol yo'q, telefon
tasdig'i bot'da allaqachon bor; (c) barcha rollar uchun bir xil ishlaydi.
Telegram Login Widget — oddiy o'yinchilar uchun keyingi bosqichda **qo'shimcha** usul (F3).

**Token saqlash:** access token — faqat xotirada (signal), refresh token — `localStorage`
(SPA uchun kelishilgan murosaga; CSP qat'iy, uchinchi tomon skripti yo'q). 401 `TOKEN_EXPIRED` kelsa
interceptor bitta (parallel so'rovlar uchun umumiy) refresh qiladi va so'rovni qaytaradi;
`REFRESH_INVALID` → kirish sahifasi.

---

## 3. Admin paneli — sahifalar va ko'rsatkichlar [F1]

Hamma sahifada: **davr tanlovi** (Bugun / 7 kun / 30 kun / 90 kun / ixtiyoriy oraliq) va
**shahar filtri**. Filtrlar URL'da saqlanadi (`?from=…&to=…&cityId=…`) — havolani ulashsa,
boshqa admin xuddi shu ko'rinishni ko'radi. Vaqtlar shahar zonasida (`Asia/Tashkent`) ko'rsatiladi.

### 3.1 Ko'rsatkichlar ta'riflari (yagona manba)

Hamma sahifada bir xil formulalar (backend hisoblaydi, frontend qayta hisoblamaydi):

| Ko'rsatkich | Ta'rif |
| --- | --- |
| **So'rovlar** | Davrda yaratilgan, o'yinchi yuborgan bandlovlar (`source = BOT`; qo'lda bandlov va doimiy bron haftalari kirmaydi) |
| **Tasdiqlangan** | So'rovlardan `CONFIRMED`, `COMPLETED`, `NO_SHOW` holatiga o'tganlar (ya'ni Owner "ha" degan) |
| **Rad etilgan (egasi)** | `REJECTED` va `rejectReason = OWNER` |
| **Boshqaga berilgan** | `REJECTED` va `rejectReason = SLOT_TAKEN` (Owner boshqa so'rovni tanlagan — javobsizlik emas) |
| **Javobsiz (muddati o'tgan)** | `EXPIRED` — Owner muddat ichida hech narsa qilmagan. **Eng muhim "yomon" ko'rsatkich** |
| **O'yinchi bekor qildi** | `CANCELLED_BY_PLAYER` (shundan kech bekor qilish — `lateCancel`) |
| **Egasi bekor qildi** | `CANCELLED_BY_OWNER` |
| **Kelmadi** | `NO_SHOW` |
| **Kutilmoqda (hozir)** | Hozirgi `PENDING`lar (davrga bog'liq emas). **Muddati yaqin** — `expiresAt` ≤ 10 daqiqa |
| **Javob berish ulushi** | (tasdiqlangan + rad etilgan + boshqaga berilgan) ÷ (so'rovlar − hali kutilayotganlar − o'yinchi kutish paytida bekor qilganlar) |
| **Tasdiqlash ulushi (konversiya)** | tasdiqlangan ÷ so'rovlar |
| **Javob vaqti** | So'rov yaratilishidan Owner/Staff'ning birinchi qaroriga (`CONFIRMED` yoki `REJECTED/OWNER`) qadar. Median va p90, daqiqada |
| **Taxminiy aylanma** | O'yin boshlanishi davrga tushgan `CONFIRMED` + `COMPLETED` bandlovlar narxlari yig'indisi (so'm). Pul platformadan o'tmaydi (BK-14) — bu **taxmin** |
| **Bandlovlar (hammasi)** | Davrda boshlanadigan `CONFIRMED`/`COMPLETED`/`NO_SHOW`, manba bo'yicha: bot so'rovi / qo'lda / doimiy bron |

### 3.2 Bosh sahifa — "Umumiy ko'rinish" (`/admin`)

- **KPI kartochkalar** (davr bo'yicha, oldingi teng davr bilan solishtirish, ↑↓ %):
  foydalanuvchilar (jami / yangi / telefonli), faol stadionlar, so'rovlar, konversiya, javobsizlar,
  median javob vaqti, taxminiy aylanma, hozir kutilayotganlar.
- **Diqqat talab qiladi** bloki (amal qilinadigan ro'yxatlar, har biri sahifaga havola):
  - ko'rib chiqilmagan stadion arizalari (`PENDING_REVIEW`) — eng eskisi birinchi;
  - hozir kutilayotgan so'rovlar, muddati yaqinlari qizil;
  - javobsizlik ulushi yuqori egalar (davrda ≥ 3 so'rov va javobsiz ≥ 30%);
  - moderatsiyani kutayotgan sharhlar (`HIDDEN` + `REPORTS`/`AUTO_FILTER`);
  - 7 kun ichida tugaydigan PREMIUM obunalar.
- **Grafiklar:**
  - kunlik so'rovlar natijasi bo'yicha (tasdiqlangan / rad / javobsiz / bekor) — stacked bar;
  - kunlik yangi foydalanuvchilar va telefon berganlar — chiziq;
  - bandlov voronkasi: so'rov → javob berildi → tasdiqlandi → o'ynaldi (COMPLETED);
  - gavjum soatlar: hafta kuni × soat issiqlik xaritasi (o'yin boshlanish vaqti bo'yicha);
  - bandlov manbalari: bot so'rovi / qo'lda / doimiy bron.
- **Top stadionlar** (bandlovlar bo'yicha) va **eng sekin javob beruvchi egalar**.

### 3.3 Stadionlar (`/admin/venues`, `/admin/venues/:id`)

**Ro'yxat** (jadval, saralash, qidiruv, holat/shahar/obuna filtri, sahifalash, CSV eksport):
nom, shahar, holat (`PENDING_REVIEW`/`APPROVED`/`REJECTED`/`BLOCKED`/`ARCHIVED`), egasi (ism, telefon),
tarif (FREE/PREMIUM, muddati), to'liqlik %, reyting, maydonlar soni, **so'rovlar / tasdiqlangan /
rad / javobsiz / kutilmoqda**, javob ulushi, median javob vaqti, taxminiy aylanma, oxirgi so'rov vaqti.

**Kartochka:**
- Profil: nom, orientir, tavsif, telefonlar, qulayliklar, lokatsiya (xaritaga havola), rasmlar soni,
  to'liqlik va yetishmayotganlar (AD-7), yaratilgan/tasdiqlangan sana, rad sababi.
- Egasi va xodimlari (havola foydalanuvchi kartochkasiga).
- Maydonlar: nomi, format, qoplama, yopiq/ochiq, chiroq, holat.
- Obuna tarixi (FOUNDER_TRIAL / MANUAL_PAYMENT, kim yoqdi, qachongacha).
- Shu stadion bo'yicha barcha KPI'lar (3.1) + kunlik grafik + gavjum soatlar.
- So'rovlar va bandlovlar jadvali (holat filtri bilan), doimiy bronlar, sharhlar.
- **Amallar:** ✅ Tasdiqlash / ❌ Rad etish (sabab bilan) — faqat `PENDING_REVIEW`;
  🚫 Bloklash (sabab, oldin "N ta kelgusi bandlov bekor bo'ladi" ogohlantirishi — EC-B10) / ♻️ Blokdan chiqarish;
  ⭐ PREMIUM uzaytirish (1–366 kun). Har bir amal tasdiq oynasi bilan.

### 3.4 Egalar (`/admin/owners`) — so'rovlarga munosabat nazorati

Har bir Owner bo'yicha bitta qator (barcha stadionlari yig'indisi):
egasi (ism, @username, telefon), stadionlar soni, **so'rovlar, tasdiqlangan, rad etilgan, boshqaga berilgan,
javobsiz, kutilmoqda (hozir)**, javob berish ulushi, konversiya, median va p90 javob vaqti,
egasi bekor qilganlar, qo'lda kiritilgan bandlovlar, oxirgi faollik.

- Standart saralash: **javobsizlik ulushi bo'yicha** (eng muammolilari yuqorida).
- Qator ranglari: javobsiz ≥ 30% — qizil, ≥ 15% — sariq.
- Qator bosilsa — egasining foydalanuvchi kartochkasi (stadionlari bilan).

### 3.5 Bandlovlar va so'rovlar (`/admin/bookings`, `/admin/bookings/:id`)

**Ro'yxat:** kod, holat, stadion/maydon, o'yinchi (yoki mehmon — qo'lda bandlov), telefon, manba,
o'yin vaqti, narx, yaratilgan vaqt, **javob vaqti**, kim tasdiqladi/rad etdi, doimiy bron belgisi 🔁.
Filtrlar: holat (bir nechta), stadion, egasi, o'yinchi, manba, sana oralig'i (yaratilgan yoki o'yin vaqti),
kod bo'yicha qidiruv. Tezkor tablar: **Kutilmoqda** · Bugungi o'yinlar · Javobsizlar · Rad etilganlar · Hammasi.

**"Kutilmoqda" ko'rinishi** (asosiy nazorat ekrani): har bir `PENDING` uchun qancha vaqtdan beri kutayotgani,
muddatigacha qolgan vaqt (taymer), shu slot navbatidagi o'rni, egasi va xodimlari, o'yinchi reputatsiyasi.
60 soniyada avtomatik yangilanadi.

**Kartochka:** barcha maydonlar + **holat tarixi (audit)** vaqt chizig'i ko'rinishida:
har bir o'tish uchun vaqt, oldingi → yangi holat, kim (ism, rol: o'yinchi / egasi / xodim / tizim), izoh/sabab.

### 3.6 Foydalanuvchilar (`/admin/users`, `/admin/users/:id`)

**Ro'yxat:** ism, @username, telefon, Telegram ID, rollar, shahar, til, holat (faol/bloklangan),
botni bloklaganmi (va qachon), ro'yxatdan o'tgan sana, bandlovlar soni, reputatsiya
(o'ynagan / kelmagan / kech bekor qilgan, "⚠️ ishonchsiz" belgisi — 4.8).
Filtrlar: rol, holat, botni bloklaganlar (AD-4a), telefoni borlar, qidiruv (ism, username, telefon, ID).

**Kartochka:** profil, reputatsiya, bandlovlari (statistika + jadval), doimiy bronlari, e'lonlari,
sharhlari; Owner bo'lsa — stadionlari va 3.4 ko'rsatkichlari.
**Amallar:** 🚫 Bloklash (sabab; oldin ta'siri: kelgusi bandlovlar va e'lonlar bekor bo'ladi — EC-B11, LU-14) /
♻️ Blokdan chiqarish. Adminni bloklab bo'lmaydi.

### 3.7 Doimiy bronlar (`/admin/standing`)

Ro'yxat: kod, holat (`PENDING`/`ACTIVE`/`ENDED`/`CANCELLED_*`/`TERMINATED`+sabab), stadion/maydon,
hafta kuni va vaqti, davomiylik, o'yinchi yoki mehmon, kim ochgan (o'yinchi/egasi), boshlanish/tugash sanasi.
KPI: faol seriyalar, davrda ochilgan/to'xtatilgan, to'xtatish sabablari taqsimoti.

### 3.8 "O'yinchi qidiryapmiz" e'lonlari (`/admin/lineups`)

Ro'yxat: kod, holat (`OPEN`/`FULL`/`CLOSED`/`EXPIRED`/`CANCELLED`), muallif, stadion, o'yin vaqti,
kerak / qabul qilingan, so'rovlar soni holatlari bo'yicha. KPI (LU-14): e'lonlar, so'rovlar,
qabul qilinganlar, to'lgan e'lonlar ulushi.

### 3.9 Sharhlar (`/admin/reviews`)

Tablar: **Moderatsiya navbati** (yashirilgan: shikoyatlar/filtr) · Hammasi.
Ustunlar: baho, matn, muallif, stadion, shikoyatlar soni, holat, egasining javobi, sana.
**Amallar:** ✅ Ko'rsatish / 🙈 Yashirish (RV-6).

### 3.10 Marketing va xabarlar (`/admin/marketing`)

- Kampaniyalar ("Yangi polya", chegirma e'loni): turi, shahar, stadionlar, holat, yuborildi / yetkazildi /
  bosildi / bloklandi, bloklash ulushi (> 2% — qizil, MK-7).
- Ownerlarga xabarlar (AD-6): matn, auditoriya, kim yubordi, oluvchilar, ✅ / 🔕 / ⚠️.
- [F2] Web'dan Ownerlarga xabar yuborish.

### 3.11 Obunalar (`/admin/subscriptions`)

PREMIUM stadionlar: tarif, manba (asoschi trial / to'lov), boshlanish, tugash, qolgan kun.
Filtr: faol / 7 kunda tugaydi / tugagan. Amal: ⭐ uzaytirish.

### 3.12 Shaharlar (`/admin/cities`)

Shaharlar va hududlar ro'yxati (faol/nofaol), har biri bo'yicha stadionlar, foydalanuvchilar, bandlovlar soni.
[F2] Shahar/hudud/orientir qo'shish va tahrirlash.

---

## 4. Backend o'zgarishlari (`polya_top`, alohida branch)

Hozirgi REST faqat o'yinchi tomonini qamraydi (backend TZ 16-bo'lim, "7.7 REST qamrovi").
Panel uchun quyidagilar qo'shiladi. **Backend arxitektura qoidalari saqlanadi** (DDD, qatlamlar,
`dependency-cruiser`, `@polya/contracts` + OpenAPI reyestri, RFC 9457, e2e testlar).

### 4.1 Kirish

| Endpoint / o'zgarish | Tavsif |
| --- | --- |
| Bot: `/web` | Bir martalik kod (Redis, 5 daqiqa, bir marta) + `WEB_APP_URL` bo'lsa havola |
| `POST /auth/code` `{code}` | Kodni token juftligiga almashtiradi. Xatolar: `LOGIN_CODE_INVALID` (401), `ACCOUNT_BLOCKED` (403) |
| CORS | `WEB_ORIGINS` (vergul bilan) — faqat ro'yxatdagi originlar; bo'sh bo'lsa CORS o'chiq (same-origin/proxy) |
| `WEB_APP_URL` env | Bot havolasi uchun (ixtiyoriy) |
| Rate limit | Adminlar uchun limit ×10 (panel bir ochilishda 6–10 so'rov yuboradi) |

### 4.2 Admin API (`/api/v1/admin/**`)

Hammasi `AuthGuard` + `AdminGuard` (DB'dagi `ADMIN` roli **va** `ADMIN_TELEGRAM_IDS`) ortida.
Ruxsat yo'q — 403 `FORBIDDEN`.

**O'qish (read model — `reporting` konteksti, ADR-0007):**

| Endpoint | Javob |
| --- | --- |
| `GET /admin/overview?from&to&cityId` | KPI'lar (3.1, 3.2) + oldingi davr |
| `GET /admin/timeseries?from&to&cityId&venueId` | Kunlik qatorlar: so'rovlar natijasi bo'yicha, yangi foydalanuvchilar, aylanma |
| `GET /admin/heatmap?from&to&cityId&venueId` | Hafta kuni × soat bandlovlar soni |
| `GET /admin/attention` | "Diqqat talab qiladi" ro'yxatlari |
| `GET /admin/venues?…` | 3.3 jadvali (filtr, saralash, sahifa) |
| `GET /admin/venues/{id}?from&to` | Kartochka + KPI |
| `GET /admin/owners?from&to&cityId&sort` | 3.4 |
| `GET /admin/bookings?…` | 3.5 ro'yxati |
| `GET /admin/bookings/{id}` | Kartochka + audit (ismlar bilan) |
| `GET /admin/users?…`, `GET /admin/users/{id}` | 3.6 |
| `GET /admin/standing?…`, `GET /admin/lineups?…` | 3.7, 3.8 |
| `GET /admin/reviews?…` | 3.9 |
| `GET /admin/campaigns`, `GET /admin/broadcasts` | 3.10 |
| `GET /admin/subscriptions?…` | 3.11 |
| `GET /admin/cities` | 3.12 |

**Amallar (mavjud application servislari orqali — bot bilan bir xil use case va xabarnomalar):**

| Endpoint | Use case |
| --- | --- |
| `POST /admin/venues/{id}/approve` | `VenueManagementService.approve` + ariza (`settle`) + egasiga xabar + asoschi trial |
| `POST /admin/venues/{id}/reject` `{reason?}` | `reject` + ariza + egasiga xabar |
| `POST /admin/venues/{id}/block` `{reason}` | `ModerationService.blockVenue` + o'yinchilarga xabar (EC-B10) |
| `POST /admin/venues/{id}/unblock` | `unblockVenue` |
| `POST /admin/venues/{id}/premium` `{days}` | `FeatureGate.extend` |
| `POST /admin/users/{id}/block` `{reason}` | `ModerationService.blockUser` + egalarga va e'lonlarga xabar (EC-B11, EC-L14) |
| `POST /admin/users/{id}/unblock` | `unblockUser` |
| `POST /admin/reviews/{id}/moderate` `{visible}` | `ReviewService.moderate` |

Bot handler'laridagi xabarnoma kodi umumiy notifier'ga ajratiladi — bot ham, HTTP ham bitta kodni chaqiradi.

### 4.3 ADR-0007: Admin hisobotlari uchun read model

**Muammo.** Panel ko'rsatkichlari bir nechta kontekstni kesib o'tadi (bandlov + stadion + egasi + foydalanuvchi)
va guruhlash/saralashni talab qiladi. Har bir kontekst facade'i orqali yig'ish (N+1, xotirada join) sekin va
saralash/sahifalashni imkonsiz qiladi.

**Qaror.** Alohida `reporting` konteksti: **faqat o'qiydi**, MongoDB aggregation pipeline'lari bilan
kolleksiyalarni to'g'ridan-to'g'ri o'qiydi (`$lookup` bilan join). Hech qachon yozmaydi — invariantlar
aggregate'larda qoladi, barcha amallar egasi bo'lgan kontekstning servisi orqali.
Boshqa kontekstlar `reporting`ni bilmaydi; `reporting` ularning kodini import qilmaydi
(faqat kolleksiya nomlari va maydonlari — "reporting DB" naqshi).

**Narxi va himoya.** Kolleksiya sxemasi o'zgarsa reporting ham o'zgarishi kerak — buni e2e testlar
(haqiqiy Mongo'da use case orqali yaratilgan ma'lumot → reporting javobi) ushlaydi. Og'ir so'rovlar
mavjud indekslardan foydalanadi (`venue_start`, `status_expires`, `pitch_status_start`…), davr majburiy
va ko'pi bilan 366 kun.

---

## 5. Frontend arxitekturasi

### 5.1 Stek

| Soha | Tanlov | Nega |
| --- | --- | --- |
| Framework | **Angular 22** (standalone, zoneless, signals) | Talab; so'nggi stabil |
| Holat | Signals + `resource`/`httpResource` + kichik signal store'lar | Tashqi state kutubxonasiz, Angular'ning o'zi |
| UI | **Angular Material 22** (M3, CDK) | Jadval, sort, paginator, dialog, sidenav — accessibility tayyor |
| Grafiklar | **ECharts 6** + `ngx-echarts` (tree-shaken) | Heatmap, stacked bar, funnel — bitta kutubxona |
| API tiplari | `openapi-typescript` → backend OpenAPI'dan generatsiya | Backend va frontend tiplari bir manbadan, qo'lda dublikat yo'q |
| Test | Vitest (Angular builder) | Angular 21+ standarti |
| Lint/format | ESLint (`angular-eslint`) + Prettier | |
| Build | `@angular/build` (esbuild) | |

### 5.2 Papka tuzilmasi

```
src/app/
├── core/                       # Ilovada bitta nusxa: auth, http, config, layout, xatolar
│   ├── api/                    #   generated/schema.ts (OpenAPI) + tip yordamchilari
│   ├── auth/                   #   AuthStore (signals), interceptor, guard'lar, token saqlash
│   ├── config/                 #   APP_CONFIG (environment) — API manzili
│   ├── http/                   #   problem-details → AppError, xato interceptor
│   ├── i18n/                   #   status/rol yorliqlari (uz; ru — F2)
│   └── layout/                 #   Shell: sidenav + toolbar; menyu rol bo'yicha konfiguratsiyadan
├── shared/                     # Holatsiz, qayta ishlatiladigan: ui/, pipes/, utils/
│   ├── ui/                     #   kpi-card, status-chip, chart, page-header, period-filter, empty-state…
│   └── pipes/                  #   money (so'm), duration, phone, relative-time
└── features/                   # Rol bo'yicha lazy area'lar — bir-birini import qilmaydi
    ├── auth/                   #   /login, /auth/callback
    ├── admin/                  #   /admin/** [F1]
    │   ├── data/               #     AdminApi (HttpClient), query param mapper'lar
    │   ├── dashboard/  venues/  owners/  bookings/  users/
    │   ├── standing/   lineups/ reviews/ marketing/ subscriptions/ cities/
    │   └── admin.routes.ts
    ├── owner/                  #   /owner/** [F2] — hozir faqat route joyi
    └── player/                 #   /app/**   [F3]
```

**Qoidalar** (ESLint `no-restricted-imports` bilan tekshiriladi):
`features/*` → `core`, `shared`; `shared` → faqat `core/api` tiplari; `features/a` ↛ `features/b`.
Yangi rol paneli = yangi `features/<rol>/` + `app.routes.ts`da bitta lazy route + menyu konfiguratsiyasi.

### 5.3 Naqshlar

- **Smart/dumb:** sahifa komponenti (route) ma'lumotni oladi, `shared/ui` komponentlari faqat `input()`/`output()`.
- **Filtrlar = URL:** sahifa holati query param'larda; `withComponentInputBinding()` orqali signal input'lar.
- **Ma'lumot olish:** `httpResource()` — filtr signal'i o'zgarsa avtomatik qayta yuklaydi, `isLoading`/`error`
  holatlari bir xil ko'rinishda (skeleton / xato kartochkasi + "Qayta urinish").
- **Xatolar:** RFC 9457 `code` → foydalanuvchi matni (i18n), `requestId` xato kartochkasida ko'rsatiladi
  (backend log'ini topish uchun).
- **OnPush + zoneless** hamma joyda; `@for` uchun `track`.
- **Accessibility:** Material komponentlari, kontrast, klaviatura navigatsiyasi; grafiklar yonida jadval ko'rinishi.
- **Mavzu:** yorug' va qorong'i (tizim sozlamasi bo'yicha + almashtirgich).

---

## 6. Nofunksional talablar

| Soha | Talab |
| --- | --- |
| Xavfsizlik | Hech qanday sir frontend'da yo'q; faqat HTTPS; CSP; access token xotirada; admin route'lari guard bilan, lekin haqiqiy tekshiruv backend'da |
| Shaxsiy ma'lumotlar | Telefonlar faqat admin panelida; eksport faqat admin; ma'lumot O'zbekiston serverida (backend Q10) |
| Unumdorlik | Lazy loading (har area alohida chunk), initial bundle < 400 kB gz; grafiklar faqat kerakli modullar bilan |
| Vaqt | Backend UTC beradi; ko'rsatish `Asia/Tashkent` (shahar zonasida) |
| Pul | So'mda butun son, `150 000 so'm` formatida |
| Moslashuvchanlik | ≥ 360 px dan ishlaydi; asosiy foydalanish — desktop |
| Kuzatuv | Har bir xatoda `x-request-id` ko'rsatiladi |

---

## 7. Bosqichlar va qabul qilish mezonlari

| # | Bosqich | Qabul mezoni |
| --- | --- | --- |
| **F1.0** | TZ (shu hujjat) | — |
| **F1.1** | Backend: `/web` kod + `POST /auth/code`, CORS, `AdminGuard`, `reporting` konteksti, admin endpointlari, ADR-0007, contracts + OpenAPI | `lint`, `typecheck`, `arch`, unit va e2e testlar yashil; har bir admin route OpenAPI'da; admin bo'lmagan 403 oladi |
| **F1.2** | Frontend asos: Angular 22, core (auth, http, layout), shared UI, API tiplari generatsiyasi | `ng build` xatosiz; kirish → `/admin` |
| **F1.3** | Admin sahifalari: 3.2–3.12 | Har bir sahifa backend'dan ma'lumot oladi, filtr URL'da, bo'sh/xato/yuklanish holatlari bor |
| **F1.4** | Admin amallari (3.3, 3.6, 3.9, 3.11) | Bot bilan bir xil natija va xabarnomalar |
| F2 | Owner/Staff paneli, Moderator, web'dan broadcast, shaharlar CRUD, ru tili | Alohida TZ qo'shimchasi |
| F3 | O'yinchi web-versiyasi (qidiruv, bandlash, e'lonlar), Telegram Login Widget | Alohida TZ qo'shimchasi |

---

## 8. Hozir qilinmaydi

- Bandlik foizi (`occupancy`: jadvaldagi ochiq soatlarga nisbatan band soatlar) — jadval hisoblash
  Scheduling kontekstida, reporting'ga ko'chirish alohida ish (F2).
- Real vaqt (WebSocket/SSE) — F1'da 60 soniyalik polling yetarli.
- Admin harakatlari audit log'i (kim qaysi stadionni blokladi) alohida kolleksiyada — F2
  (hozir bandlov tarixi va obuna tarixida `by` maydoni bor).
- Excel eksport — F1'da CSV.
