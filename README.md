
# UyTop — Real Estate Marketplace

UyTop — uy, kvartira, ofis va yer uchastkalarini sotish, sotib olish va ijaraga berish uchun yozilgan to'liq veb-ilova. Egasi e'lon joylaydi, admin uni ko'rib chiqib tasdiqlaydi, xaridor esa shahar, narx, maydon va boshqa belgilar bo'yicha qidiradi, xaritada ko'radi va egasiga to'g'ridan-to'g'ri xabar yuboradi.

Loyiha ikki qismdan iborat: **NestJS + Prisma + PostgreSQL** da yozilgan REST API va **React + Vite + Tailwind** da yozilgan mijoz ilovasi. Interfeys o'zbek, ingliz va rus tillarida ishlaydi, narxlarni so'm, dollar, yevro va rubl bilan ko'rsatadi, yorug' va qorong'i rejimni qo'llab-quvvatlaydi hamda telefonda ham qulay ishlashi uchun alohida sinab chiqilgan.

<p align="center">
  <img src="docs/screenshots/home-light.jpg" alt="Bosh sahifa, yorug' rejim" width="49%">
  <img src="docs/screenshots/home-dark.jpg" alt="Bosh sahifa, qorong'i rejim" width="49%">
</p>

## Nimalar qila oladi

**Mehmon sifatida** saytga kirgan har kim e'lonlarni ko'rishi, qidirishi, filtrlashi va xaritada ko'rishi mumkin. Til, valyuta va yorug'/qorong'i rejim yuqori paneldan almashtiriladi, tanlov brauzerda eslab qolinadi.

**Ro'yxatdan o'tgan foydalanuvchi** e'lon qo'shadi (rasmlar bilan, joylashuvini xaritada belgilab), uni tahrirlaydi yoki o'chiradi, boshqalarning e'lonlarini sevimlilarga saqlaydi, e'lon egasiga xabar yozadi va o'ziga kelgan xabarlarni o'qiydi. Profilga rasm yuklash ham bor.

**Admin** yangi e'lonlarni tasdiqlaydi yoki rad etadi (tasdiqlanmaguncha e'lon saytda ko'rinmaydi) va foydalanuvchilar ro'yxatini ko'radi.

Muhim tafsilotlar:

- **Qidiruv** sarlavha, tavsif, manzil, shahar va kategoriya bo'yicha ishlaydi. "Tashkent" yoki "Ташкент" deb yozsa ham "Toshkent" topiladi, "3 xonali" yozilsa "3" soni xonalar soniga ham solishtiriladi.
- **Filtrlar:** e'lon turi (sotuv yoki ijara), shahar, kategoriya, narx oralig'i, maydon, xonalar va hammomlar soni, tartiblash.
- **Valyuta:** e'lon qaysi valyutada kiritilgan bo'lsa ham, mehmon o'zi tanlagan valyutada ko'radi. Kurs Markaziy bank API'sidan olinadi va 6 soat keshlanadi; bank javob bermasa, zaxira kurs ishlatiladi. Narx bo'yicha filtr va saralash ham valyutalar aralash bo'lganda to'g'ri ishlaydi.
- **Xarita:** e'lonlar Leaflet va OpenStreetMap xaritasida pin bo'lib ko'rinadi. E'lon qo'shayotganda joyni xaritada bosib, manzil qidirib yoki "Mening joylashuvim" tugmasi bilan belgilash mumkin.
- **Yer uchastkasi** sotilganda xonalar va hammomlar soni majburiy emas, boshqa kategoriyalarda majburiy.

## Ko'rinishlar

<p align="center">
  <img src="docs/screenshots/listings.jpg" alt="E'lonlar ro'yxati va filtr" width="49%">
  <img src="docs/screenshots/details.jpg" alt="E'lon sahifasi" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/mobile-home.jpg" alt="Telefon: bosh sahifa" width="24%">
  <img src="docs/screenshots/mobile-listings.jpg" alt="Telefon: e'lonlar, ikki ustunli kartalar" width="24%">
  <img src="docs/screenshots/mobile-dark.jpg" alt="Telefon: qorong'i rejim" width="24%">
</p>

## Texnologiyalar

| Qism       | Nima ishlatilgan                                                                          |
| ---------- | ----------------------------------------------------------------------------------------- |
| Backend    | NestJS, TypeScript, Prisma ORM, PostgreSQL, JWT (Passport), bcrypt, Multer, Swagger        |
| Frontend   | React 18, Vite, Tailwind CSS, React Router, TanStack Query, Zustand, React Hook Form, Zod |
| Xarita     | Leaflet, react-leaflet, OpenStreetMap, Nominatim (manzil qidirish)                        |
| Animatsiya | Framer Motion                                                                             |
| Testlar    | Vitest, Supertest                                                                         |
| Sifat      | ESLint, oxlint, Prettier, GitHub Actions                                                  |

## Loyiha tuzilishi

```
.
├── backend/                  REST API
│   ├── prisma/               schema, migratsiyalar, seed va demo rasmlar
│   ├── src/
│   │   ├── auth/             ro'yxatdan o'tish, kirish, JWT
│   │   ├── users/            profil va profil rasmi
│   │   ├── categories/       kategoriyalar
│   │   ├── properties/       e'lonlar, qidiruv, xarita, rasmlar
│   │   ├── favorites/        sevimlilar
│   │   ├── inquiries/        e'lon egasiga xabarlar
│   │   ├── admin/            moderatsiya
│   │   ├── currency/         valyuta kurslari
│   │   └── common/           guardlar, dekoratorlar, umumiy DTO
│   ├── test/                 e2e testlar
│   └── uploads/              yuklangan rasmlar (git'ga tushmaydi)
├── frontend/
│   ├── public/               logo, favicon, bosh sahifa rasmi
│   └── src/
│       ├── components/       Shell (menyu va yuqori panel), kartalar, xarita, UI qismlari
│       ├── pages/            sahifalar
│       ├── hooks/            useMoney, useRates, useFavorites va boshqalar
│       ├── store/            kirish holati, valyuta, rejim
│       ├── services/         API so'rovlari
│       ├── i18n/             uch tilli lug'at
│       └── lib/              formatlash va yordamchi funksiyalar
├── docs/                     API va arxitektura tavsifi, skrinshotlar
└── .github/workflows/        CI
```

## Ishga tushirish

Kerak bo'ladi: **Node.js 20 yoki yangiroq**, **npm** va **PostgreSQL** (kompyuterda o'rnatilgan, Docker'da yoki Prisma Postgres, Neon, Supabase kabi bulutli baza).

### 1. Backend

```bash
cd backend
cp .env.example .env
```

Windows'da `cp` o'rniga `copy .env.example .env` ni ishlating. `.env` ichidagi `DATABASE_URL` ni o'z bazangizga moslang, `JWT_SECRET` ga uzun tasodifiy qator yozing. Keyin:

```bash
npm install
npm run db:deploy
npm run seed
npm run start:dev
```

`db:deploy` jadvallarni yaratadi, `seed` esa demo foydalanuvchilar, kategoriyalar va bir nechta e'lon qo'shadi. API `http://localhost:3000` da ishga tushadi, Swagger hujjati `http://localhost:3000/api` da.

### 2. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Sayt `http://localhost:5173` da ochiladi. Backend boshqa manzilda bo'lsa, `frontend/.env` dagi `VITE_API_URL` ni o'zgartiring.

### Tezkor buyruqlar (loyiha ildizidan)

```bash
npm run install:all
npm run db:deploy
npm run db:seed
npm run dev:backend
npm run dev:frontend
```

### Demo akkauntlar

`npm run seed` shu foydalanuvchilarni yaratadi:

| Rol         | Email                | Parol       |
| ----------- | -------------------- | ----------- |
| Admin       | `admin@example.com`  | `Admin123`  |
| Sotuvchi    | `seller1@example.com` | `Seller123` |
| Sotuvchi    | `seller2@example.com` | `Seller123` |

Bu parollar faqat sinash uchun. Saytni internetga chiqarishdan oldin ularni o'zgartiring yoki demo akkauntlarni o'chiring.

## Muhit o'zgaruvchilari

| O'zgaruvchi      | Qayerda  | Tavsif                                                                            |
| ---------------- | -------- | --------------------------------------------------------------------------------- |
| `DATABASE_URL`   | backend  | PostgreSQL ulanish manzili                                                        |
| `JWT_SECRET`     | backend  | Tokenlarni imzolash uchun sir. Uzun va tasodifiy bo'lsin                          |
| `JWT_EXPIRES_IN` | backend  | Token amal qilish muddati, odatda `7d`                                            |
| `PORT`           | backend  | API porti, odatda `3000`                                                          |
| `CORS_ORIGIN`    | backend  | Ruxsat berilgan frontend manzillari, vergul bilan. Bo'sh bo'lsa hammasiga ochiq   |
| `VITE_API_URL`   | frontend | Backend manzili                                                                   |

## Skriptlar

Backend (`backend/` ichida):

| Buyruq                | Vazifasi                                       |
| --------------------- | ---------------------------------------------- |
| `npm run start:dev`   | Kuzatuv rejimida ishga tushirish               |
| `npm run build`       | Production uchun yig'ish                       |
| `npm run start:prod`  | Yig'ilgan versiyani ishga tushirish            |
| `npm run db:deploy`   | Migratsiyalarni bazaga qo'llash                |
| `npm run db:migrate`  | Yangi migratsiya yaratish (rivojlantirishda)   |
| `npm run db:studio`   | Prisma Studio                                  |
| `npm run seed`        | Demo ma'lumotlarni yuklash                     |
| `npm run lint`        | oxlint bilan tekshirish                        |
| `npm test`            | Unit testlar                                   |
| `npm run test:e2e`    | HTTP testlar (baza soxtalashtirilgan)          |

Frontend (`frontend/` ichida): `npm run dev`, `npm run build`, `npm run preview`, `npm run lint`, `npm test`, `npm run format`.

## Qanday ishlaydi

**E'lon yo'li.** Yangi e'lon `PENDING` holatida yaratiladi va faqat egasi hamda admin ko'radi. Admin uni `APPROVED` qilsa hamma ko'radi, `REJECTED` qilsa egasiga rad etilgani ko'rinadi. Tasdiqlangan e'longa xabar yuborish mumkin, o'z e'loniga xabar yozib bo'lmaydi.

**Rasmlar.** E'lon rasmlari (JPEG, PNG, WebP, har biri 5 MB gacha) va profil rasmlari (3 MB gacha) `backend/uploads/` papkasiga saqlanadi, bazada faqat manzili turadi, brauzer ularni `/uploads/...` orqali backenddan oladi. Server faylning kengaytmasiga emas, ichidagi belgisiga qarab haqiqiy rasm ekanini tekshiradi. Frontend rasm ochilmasa, buzilgan belgi o'rniga zaxira suratni ko'rsatadi. Production'da bu papka serverni qayta ishga tushirganda o'chib ketmaydigan joyda turishi kerak.

**Narx va valyuta.** Har bir e'lon o'zi kiritilgan valyutada saqlanadi. Ko'rsatish va filtrlash vaqtida hamma narsa so'mga o'tkaziladi, shuning uchun kurs bitta joydan, backenddagi `/currency/rates` dan olinadi va brauzer ham, filtr ham aynan shu kursni ishlatadi.

**Xavfsizlik.** Parollar bcrypt bilan, token JWT bilan, admin yo'llari rol tekshiruvi bilan himoyalangan. Kirish va ro'yxatdan o'tish bir IP'dan daqiqasiga 10 martadan ko'p so'ralmaydi (undan keyin `429`). CORS `CORS_ORIGIN` orqali cheklanadi.

**Mavzu.** Ranglar CSS o'zgaruvchilarida turadi, qorong'i rejim `html` elementiga `dark` klassi qo'shish bilan yoqiladi. Tanlov saqlanmagan bo'lsa, qurilma sozlamasiga qaraladi. Matn va fon juftliklarining kontrasti ikkala rejimda ham o'lchab ko'rilgan.

Batafsilroq: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) va [docs/API.md](docs/API.md).

## Testlar

```bash
cd backend && npm test && npm run test:e2e
cd frontend && npm test
```

Backend testlari qidiruv so'zlarini, narxni valyutalar bo'yicha o'tkazishni, "yer" uchun xona qoidasini, valyuta kursini, rasm tekshiruvini va so'rovlar chegarasini qamrab oladi. HTTP testlarida baza soxtalashtirilgan, shuning uchun ularni ishga tushirish uchun PostgreSQL kerak emas. Frontendda formatlash funksiyalari va tarjimalar tekshiriladi (har bir kalitda uchala til borligi va `{n}` kabi joylar mosligi).

## Tez-tez uchraydigan muammolar

**`The column Property.latitude does not exist in the current database`.** Baza eski, yangi migratsiyalar qo'llanmagan. `npm run db:deploy` ni ishga tushiring. U xato bersa (masalan, baza avval `db push` bilan yaratilgan bo'lsa), `npx prisma db push` ishlating.

**`EPERM` xatosi `prisma generate` paytida (Windows).** Ishlab turgan backendni to'xtatib, buyruqni qayta bajaring.

**Rasmlar ko'rinmayapti.** Backend ishlayotganini va `frontend/.env` dagi `VITE_API_URL` to'g'ri ekanini tekshiring. Rasmni brauzerda `http://localhost:3000/uploads/<fayl>` orqali ochib ko'ring. Demo e'lonlar rasmini `npm run seed` qayta yaratadi.

**`429 Too many requests`.** Kirish yoki ro'yxatdan o'tish uchun bir daqiqada 10 ta urinishdan oshdi. Bir daqiqa kuting.

**Xaritada fon ko'rinmayapti.** Xarita fonini OpenStreetMap beradi, internet kerak.

**CORS xatosi.** `backend/.env` ga frontend manzilini yozing: `CORS_ORIGIN="http://localhost:5173"`.

## Production'ga chiqarish

- `JWT_SECRET` ni yangi uzun qiymatga almashtiring, demo akkauntlar parolini o'zgartiring.
- `CORS_ORIGIN` ga faqat o'z frontend manzilingizni yozing.
- `.env` fayllarini repozitoriyga qo'shmang (`.gitignore` buni allaqachon qiladi).
- Backend: `npm run build`, `npm run db:deploy`, `npm run start:prod`.
- Frontend: `VITE_API_URL` ni haqiqiy API manziliga qo'yib `npm run build`, so'ng `frontend/dist` papkasini istalgan statik hostingga joylang.
- `backend/uploads/` ni doimiy diskda saqlang yoki rasmlarni boshqa saqlash xizmatiga o'tkazing.

## Hissa qo'shish

Yangi o'zgarish kiritishdan oldin `npm run lint`, `npm test` va `npm run format` ni ishga tushiring, GitHub Actions ham xuddi shularni tekshiradi. Kodga izoh yozilmaydi, nomlar o'zi tushunarli bo'lishi kerak. Katta o'zgarishlar uchun avval issue ochib gaplashib olgan ma'qul.

## Litsenziya

[MIT](LICENSE)
=======
<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ yarn install
```

## Compile and run the project

```bash
# development
$ yarn run start

# watch mode
$ yarn run start:dev

# production mode
$ yarn run start:prod
```

## Run tests

```bash
# unit tests
$ yarn run test

# e2e tests
$ yarn run test:e2e

# test coverage
$ yarn run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ yarn install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Observability

In production applications, observability is essential for understanding how your system behaves, detecting issues early, and maintaining reliable performance.

[NestJS Observe](https://observe.nestjs.com) automatically instruments your NestJS application, giving you deep visibility into your system with minimal setup:

- **Distributed tracing:** Follow requests across services and understand how they flow through your system.
- **Waterfall analysis:** Visualize request execution and identify slow operations, bottlenecks, and unexpected delays.
- **Performance analysis:** Analyze application performance in real time and quickly pinpoint areas that need optimization.
- **Metrics:** Track key application and infrastructure metrics to understand system health and performance trends.
- **Logging:** Centralize and correlate logs with traces and other telemetry to make debugging easier.
- **Error tracking:** Detect errors quickly and investigate their root causes with the surrounding context.
- **SLA monitoring:** Track service-level objectives and identify when your application is approaching or exceeding defined thresholds.
- **Alarms and alerts:** Set up alerts for critical errors, performance degradation, SLA violations, and other anomalies so your team can react quickly.

This project is already instrumented. To connect it, run this and approve the code it prints at [observe.nestjs.com/link](https://observe.nestjs.com/link) - signing up for free if you have no account:

```bash
$ npx @nestjs/observe link
```

It writes the app key and secret into `.env` and makes every `nest start` script (`start`, `start:dev`, `start:debug`) load it. In production, set `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` in the environment instead.

Or do it by hand: create an application and an API key at [observe.nestjs.com](https://observe.nestjs.com), and set the pair as `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` in the environment the app runs in.

The free plan needs no payment details and covers 300,000 events a month. You can also browse the [live demo](https://www.observe-demo.nestjs.com/dashboard) first - the whole dashboard over a busy service's data, with nothing to install.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Auto-instrument your application with [NestJS Observe](https://observe.nestjs.com). Distributed tracing, metrics, and logging made easy. Error tracking and performance monitoring for your NestJS applications.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).