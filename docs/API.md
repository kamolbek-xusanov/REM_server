# API

Asosiy manzil: `http://localhost:3000`. Interaktiv hujjat (Swagger): `http://localhost:3000/api`.

Himoyalangan so'rovlarga `Authorization: Bearer <token>` sarlavhasi qo'shiladi. Token `POST /auth/login` yoki `POST /auth/register` javobida keladi.

Xatolar bir xil ko'rinishda qaytadi: `{ "statusCode": 400, "message": "...", "error": "Bad Request" }`. Tekshiruvdan o'tmagan maydonlar uchun `message` massiv bo'ladi.

## Umumiy

| Metod | Yo'l               | Kirish | Tavsif                                                     |
| ----- | ------------------ | ------ | ---------------------------------------------------------- |
| GET   | `/`                | -      | Servis holati: `{ name, status }`                          |
| GET   | `/currency/rates`  | -      | Kurslar: `{ base: "UZS", rates, updatedAt, source }`       |
| GET   | `/categories`      | -      | Kategoriyalar ro'yxati                                     |

`source` qiymati `cbu` (Markaziy bank) yoki `fallback` (zaxira kurs) bo'ladi.

## Kirish va profil

| Metod  | Yo'l               | Kirish | Tavsif                                                              |
| ------ | ------------------ | ------ | ------------------------------------------------------------------- |
| POST   | `/auth/register`   | -      | `{ fullName, email, password (6+), phone? }`, token va foydalanuvchi |
| POST   | `/auth/login`      | -      | `{ email, password }`, token va foydalanuvchi                       |
| POST   | `/auth/google`     | -      | `{ credential, password? }`, Google ID tokeni; token va foydalanuvchi |
| GET    | `/auth/me`         | token  | Joriy foydalanuvchi                                                 |
| GET    | `/users/me`        | token  | Profil                                                              |
| PATCH  | `/users/me`        | token  | `{ fullName?, phone? }`                                             |
| POST   | `/users/me/avatar` | token  | `multipart/form-data`, maydon nomi `file` (JPEG, PNG, WebP, 3 MB)   |
| DELETE | `/users/me/avatar` | token  | Profil rasmini o'chirish                                            |

`/auth/google` da email parolli hisobga tegishli bo'lsa, hisob Google bilan o'zi bog'lanadi va eski parol o'chadi. Faqat admin hisobi uchun bir marta parol kerak: `409` va `code: "PASSWORD_REQUIRED"` qaytadi, so'rov `password` bilan qayta yuboriladi.

`/auth/register`, `/auth/login` va `/auth/google` bir IP'dan daqiqasiga 10 marta so'ralishi mumkin, undan keyin `429`.

## E'lonlar

| Metod  | Yo'l                                | Kirish        | Tavsif                                             |
| ------ | ----------------------------------- | ------------- | -------------------------------------------------- |
| GET    | `/properties`                       | -             | Tasdiqlangan e'lonlar (qidiruv va filtr bilan)     |
| GET    | `/properties/map`                   | -             | Koordinatasi bor e'lonlar (eng ko'pi 300 ta)       |
| GET    | `/properties/stats`                 | -             | Umumiy son, sotuv va ijara soni, shaharlar bo'yicha e'lonlar soni    |
| GET    | `/properties/my/list`               | token         | Mening e'lonlarim (barcha holatlarda)              |
| GET    | `/properties/:id`                   | ixtiyoriy     | Bitta e'lon. Tasdiqlanmagan bo'lsa faqat egasi va admin |
| POST   | `/properties`                       | token         | Yangi e'lon (`PENDING` holatida yaratiladi)        |
| PATCH  | `/properties/:id`                   | token (egasi) | E'lonni tahrirlash                                 |
| DELETE | `/properties/:id`                   | token (egasi) | E'lonni va rasmlarini o'chirish                    |
| POST   | `/properties/:id/images`            | token (egasi) | Rasm yuklash, `multipart/form-data`, maydon `file` (5 MB gacha, e'longa 10 tagacha) |
| DELETE | `/properties/:id/images/:imageId`   | token (egasi) | Rasmni o'chirish                                   |

### Qidiruv parametrlari (`GET /properties`, `GET /properties/map`)

| Parametr        | Tavsif                                                                             |
| --------------- | ---------------------------------------------------------------------------------- |
| `q`             | Qidiruv so'zlari (sarlavha, tavsif, manzil, shahar, kategoriya). 6 ta so'zgacha    |
| `city`          | Shahar nomi                                                                        |
| `category`      | Kategoriya `id` yoki `slug`                                                        |
| `type`          | `SALE` yoki `RENT`                                                                 |
| `minPrice`, `maxPrice` | Narx oralig'i, `priceCurrency` valyutasida                                  |
| `priceCurrency` | `UZS`, `USD`, `EUR`, `RUB` (standart `UZS`)                                        |
| `rooms`, `bathrooms` | Aniq son                                                                      |
| `minArea`, `maxArea` | Maydon, m²                                                                    |
| `sort`          | `newest` (standart), `price_asc`, `price_desc`                                     |
| `page`, `limit` | Sahifa raqami va hajmi (`limit` 1 dan 50 gacha, standart 10)                       |

Javob (`/properties`): `{ items, total, page, limit, totalPages }`. Narx bo'yicha saralashda har xil valyutadagi e'lonlar so'mga o'tkazib taqqoslanadi.

### E'lon yaratish (`POST /properties`)

```json
{
  "title": "3 xonali kvartira",
  "description": "Ta'mirlangan, metroga yaqin",
  "address": "Chilonzor 5",
  "city": "Toshkent",
  "price": 850000000,
  "currency": "UZS",
  "area": 72.5,
  "rooms": 3,
  "bathrooms": 1,
  "listingType": "SALE",
  "categoryId": 1,
  "latitude": 41.3,
  "longitude": 69.24
}
```

`currency` (`UZS`, `USD`, `EUR`, `RUB`), `latitude` va `longitude` ixtiyoriy. `rooms` va `bathrooms` kategoriya `yer` bo'lsa ixtiyoriy, boshqa kategoriyalarda kamida 1 bo'lishi shart.

## Sevimlilar

| Metod  | Yo'l                       | Kirish | Tavsif                    |
| ------ | -------------------------- | ------ | ------------------------- |
| GET    | `/favorites`               | token  | Mening sevimlilarim       |
| POST   | `/favorites/:propertyId`   | token  | Sevimlilarga qo'shish     |
| DELETE | `/favorites/:propertyId`   | token  | Sevimlilardan olib tashlash |

## Xabarlar

| Metod | Yo'l                                   | Kirish | Tavsif                                             |
| ----- | -------------------------------------- | ------ | -------------------------------------------------- |
| POST  | `/properties/:propertyId/inquiries`    | token  | `{ message (1000 gacha), phone? }`                 |
| GET   | `/inquiries/my`                        | token  | Men yuborgan xabarlar                              |
| GET   | `/inquiries/received`                  | token  | Mening e'lonlarimga kelgan xabarlar                |
| GET   | `/inquiries/unread-count`              | token  | O'qilmagan xabarlar soni: `{ count }`              |
| PATCH | `/inquiries/:id/read`                  | token  | Xabarni o'qilgan qilish                            |
| PATCH | `/inquiries/read-all`                  | token  | Hammasini o'qilgan qilish                          |

## Admin

Hammasiga `ADMIN` roli kerak.

| Metod | Yo'l                              | Tavsif                                                   |
| ----- | --------------------------------- | -------------------------------------------------------- |
| GET   | `/admin/properties?status=`       | Barcha e'lonlar, holat bo'yicha filtr (`PENDING`, `APPROVED`, `REJECTED`) |
| PATCH | `/admin/properties/:id/status`    | `{ status: "APPROVED" \| "REJECTED" }`                   |
| GET   | `/admin/users`                    | Foydalanuvchilar ro'yxati                                |
| POST  | `/categories`                     | `{ name, slug }`                                         |
| PATCH | `/categories/:id`                 | Kategoriyani o'zgartirish                                |
| DELETE | `/categories/:id`                | Kategoriyani o'chirish                                   |
