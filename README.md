# UyTop: Real Estate Marketplace

A full-stack marketplace for selling, buying and renting property. Owners post listings, an admin reviews them, and buyers search by filters or on a map and message the owner directly.

**[Live demo](https://remserver.netlify.app)** · **[API docs (Swagger)](https://rem-server-gs3z.onrender.com/api)**

The API runs on a free hosting plan, so the first request after a quiet period can take a while.

<p align="center">
  <img src="docs/screenshots/home-light.jpg" alt="Home page, light theme" width="49%">
  <img src="docs/screenshots/home-dark.jpg" alt="Home page, dark theme" width="49%">
</p>

## Features

- **Listings:** create, edit and delete with photos, a map location, and sale or rent type.
- **Moderation:** a new listing stays `PENDING` and hidden until an admin approves it.
- **Search and filters:** by text, city, category, price range, area, rooms and bathrooms. "Tashkent" and "Ташкент" both find "Toshkent".
- **Currencies:** UZS, USD, EUR and RUB. Rates come from the Central Bank of Uzbekistan and are cached for 6 hours, with fallback rates if the bank does not respond. Price filters and sorting work across mixed currencies.
- **Map:** listings on a Leaflet and OpenStreetMap map.
- **Favorites and messages:** users save listings and write to owners. Owners see unread messages.
- **Interface:** Uzbek, English and Russian, light and dark themes, mobile layout.

## Tech stack

| Part | Tools |
| --- | --- |
| Backend | NestJS, TypeScript, Prisma, PostgreSQL, Passport JWT, bcrypt, Multer, Sharp, Supabase Storage, Helmet, Swagger |
| Frontend | React 18, Vite, Tailwind CSS, TanStack Query, Zustand, React Hook Form, Zod, Leaflet |
| Quality | Vitest, Supertest, oxlint, ESLint, Prettier, GitHub Actions |

## Architecture

```mermaid
flowchart LR
  A[React client] -->|HTTP, JSON| B[NestJS API]
  B -->|Prisma| C[(PostgreSQL)]
  B -->|photos| D[Supabase Storage]
  A -->|loads photos| D
  B -->|exchange rates| E[Central Bank API]
  A --> F[OpenStreetMap, Nominatim]
```

Each domain has its own NestJS module with a controller, a service and DTOs. Guards, decorators and upload checks are shared in `common/`.

```
backend/
  prisma/          schema, migrations, seed
  src/
    auth/          register, login, JWT
    users/         profile and avatar
    properties/    listings, search, map, images
    categories/    favorites/    inquiries/
    admin/         moderation
    currency/      exchange rates
    storage/       photo storage: Supabase or a local folder
    common/        guards, decorators, uploads, security headers
  test/            e2e tests
frontend/src/      components, pages, hooks, store, services, i18n
docs/              API and architecture notes (in Uzbek)
```

## Database

```mermaid
erDiagram
  User ||--o{ Property : owns
  Category ||--o{ Property : groups
  Property ||--o{ PropertyImage : has
  User ||--o{ Favorite : saves
  Property ||--o{ Favorite : "saved in"
  User ||--o{ Inquiry : sends
  Property ||--o{ Inquiry : receives
```

`Favorite` is unique per user and property. `Property` is indexed by status and date, city, category and owner.

## Authentication and security

- Passwords are hashed with bcrypt. Login returns a JWT, sent as `Authorization: Bearer <token>`.
- `JwtAuthGuard` protects private routes. `RolesGuard` with `@Roles('ADMIN')` protects admin routes.
- Login and registration are limited to 10 requests per minute per IP and route.
- Every request body is validated with DTOs, and unknown fields are removed.
- Uploaded files are checked by their content, not only by extension. Photos are resized and converted to WebP, which also removes metadata such as the GPS position. A listing can have up to 10 photos.

## Running locally

You need Node.js 20+ and PostgreSQL.

**1. Backend**

```bash
cd backend
cp ../.env.example .env     # Windows cmd: copy ..\.env.example .env
npm install
npm run db:deploy           # create the tables
npm run seed                # demo users, categories and listings
npm run start:dev
```

Set `DATABASE_URL` and a long random `JWT_SECRET` in `.env` before `db:deploy`. The API starts at `http://localhost:3000` and Swagger at `http://localhost:3000/api`. The demo logins are in `backend/prisma/seed.ts`. They are for local use only.

**2. Frontend**

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

### Environment variables

| Name | Where | Description |
| --- | --- | --- |
| `DATABASE_URL` | backend | PostgreSQL connection string |
| `JWT_SECRET` | backend | Secret used to sign tokens |
| `JWT_EXPIRES_IN` | backend | Token lifetime, default `7d` |
| `PORT` | backend | API port, default `3000` |
| `CORS_ORIGIN` | backend | Extra allowed frontend addresses, separated by commas. The live site and `http://localhost:5173` are always allowed |
| `SUPABASE_URL` | backend | Supabase project address. Without it, photos go to the local `uploads` folder |
| `SUPABASE_SECRET_KEY` | backend | Supabase secret key. Keep it on the server only |
| `SUPABASE_BUCKET` | backend | Public bucket for photos, default `images` |
| `GOOGLE_CLIENT_ID` | backend | Google OAuth web client id. Without it, `/auth/google` answers 503 |
| `VITE_API_URL` | frontend | API address, default `http://localhost:3000` |
| `VITE_GOOGLE_CLIENT_ID` | frontend | The same client id. Without it, the Google button is hidden |

## API overview

| Area | Main endpoints | Access |
| --- | --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` | public, `me` needs a token |
| Listings | `GET /properties`, `GET /properties/map`, `GET /properties/:id` | public |
| My listings | `POST /properties`, `PATCH /properties/:id`, `DELETE /properties/:id`, `GET /properties/my/list` | signed in |
| Images | `POST /properties/:id/images`, `DELETE /properties/:id/images/:imageId` | signed in |
| Favorites | `GET /favorites`, `POST /favorites/:propertyId`, `DELETE /favorites/:propertyId` | signed in |
| Messages | `POST /properties/:propertyId/inquiries`, `GET /inquiries/received` | signed in |
| Moderation | `GET /admin/properties`, `PATCH /admin/properties/:id/status`, `GET /admin/users` | admin |

The full list is in Swagger.

## Tests

```bash
cd backend && npm test && npm run test:e2e
cd frontend && npm test
```

The e2e tests mock the database, so they do not need PostgreSQL.

## Deployment

The frontend is on Netlify and the API is on Render. For your own deployment:

- Backend: `npm run build`, `npm run db:deploy`, `npm run start:prod`.
- Frontend: set `VITE_API_URL`, run `npm run build`, and publish `frontend/dist`.
- Photos: create a public bucket named `images` in Supabase Storage and set `SUPABASE_URL` and `SUPABASE_SECRET_KEY`. Without them, photos stay on the server's disk, and most free hosts wipe it on restart.

- Google sign-in (optional): create an OAuth client of type "Web application" in Google Cloud, add the frontend address to "Authorized JavaScript origins", and set `GOOGLE_CLIENT_ID` and `VITE_GOOGLE_CLIENT_ID`. Run `npm run db:deploy` before starting this version.

## More screenshots

<p align="center">
  <img src="docs/screenshots/listings.jpg" alt="Listings and filters" width="49%">
  <img src="docs/screenshots/details.jpg" alt="Listing page" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/mobile-home.jpg" alt="Mobile home page" width="24%">
  <img src="docs/screenshots/mobile-listings.jpg" alt="Mobile listings" width="24%">
  <img src="docs/screenshots/mobile-dark.jpg" alt="Mobile dark theme" width="24%">
</p>

## License

[MIT](LICENSE)
