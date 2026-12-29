# Arxitektura

## Umumiy sxema

```
Brauzer (React) ──HTTP/JSON──> NestJS API ──Prisma──> PostgreSQL
        │                          │
        │                          └── Supabase Storage (rasm fayllari, sozlanmagan bo'lsa uploads/ papkasi)
        └── OpenStreetMap (xarita fonlari), Nominatim (manzil qidirish)
```

Frontend va backend bir-biriga faqat HTTP orqali bog'langan, shuning uchun ularni alohida joyga joylash mumkin.

## Ma'lumotlar modeli

`backend/prisma/schema.prisma` da oltita model bor:

- **User**: ism, email, parol xeshi (faqat Google bilan kirganlarda bo'sh), `googleId`, telefon, profil rasmi, rol (`USER` yoki `ADMIN`).
- **Category**: nom va `slug` (masalan, `kvartira`, `uy`, `ofis`, `yer`).
- **Property**: sarlavha, tavsif, narx va valyuta, maydon, xonalar va hammomlar, tur (`SALE`, `RENT`), holat (`PENDING`, `APPROVED`, `REJECTED`), manzil, shahar, koordinatalar, egasi va kategoriyasi. `status`, `city`, `categoryId`, `ownerId` bo'yicha indekslar bor.
- **PropertyImage**: e'lon rasmlari, `sortOrder` bilan.
- **Favorite**: foydalanuvchi va e'lon juftligi (takrorlanmaydi).
- **Inquiry**: e'lon egasiga yuborilgan xabar, `readAt` bilan.

Migratsiyalar `backend/prisma/migrations/` da, ularni `prisma migrate deploy` qo'llaydi.

## Backend

Har bir sohaga alohida NestJS moduli ajratilgan (controller, service, DTO). Umumiy narsalar `common/` da:

- `JwtAuthGuard` va `OptionalJwtAuthGuard` tokenni tekshiradi (ikkinchisi tokensiz so'rovni ham o'tkazadi, e'lon sahifasi uchun).
- `GoogleTokenVerifier` Google ID tokenining imzosi, muddati va aynan shu sayt uchun berilganini tekshiradi. Keyin API o'zining oddiy JWT tokenini beradi. Email oldin parol bilan ro'yxatdan o'tgan bo'lsa, hisob Google bilan o'zi bog'lanadi va eski parol o'chadi: ro'yxatdan o'tishda email tasdiqlanmaydi, shuning uchun parol boshqa odamniki bo'lishi mumkin, email egasini esa Google tasdiqlaydi. Admin hisobini bog'lashda parol bir marta so'raladi.
- `RolesGuard` va `@Roles('ADMIN')` admin yo'llarini yopadi.
- `RateLimitGuard` kirish va ro'yxatdan o'tishni cheklaydi (xotirada, IP va yo'l bo'yicha).
- `isRealImage` yuklangan fayl boshidagi baytlarni tekshiradi, `processImage` rasmni kichraytirib WebP formatiga o'tkazadi va GPS kabi yashirin ma'lumotni o'chiradi.

Rasmlar `storage/` moduli orqali saqlanadi. Servislar faqat `ImageStorage` klassini biladi. `SUPABASE_URL` va `SUPABASE_SECRET_KEY` berilsa `SupabaseImageStorage`, berilmasa `LocalImageStorage` (`uploads/` papkasi) ishlaydi. Bitta e'longa ko'pi bilan 10 ta rasm yuklanadi.

Qidiruv `properties.service.ts` dagi `buildWhere` da yig'iladi: har bir so'z alohida shart bo'lib `AND` bilan birlashadi, so'zning ichida esa maydonlar va transliteratsiya variantlari (`search-terms.ts`) `OR` bilan. Narx oralig'i har bir valyuta uchun alohida shartga aylantiriladi, shuning uchun bazada narx asl valyutasida turaveradi. Narx bo'yicha saralash esa so'mga o'tkazib xotirada bajariladi, chunki turli valyutalarni SQL ichida solishtirib bo'lmaydi.

`currency/` moduli Markaziy bankdan kurslarni oladi, 6 soat keshlaydi, xato bo'lsa 5 daqiqadan keyin qayta urinadi, hech narsa kelmasa zaxira kursni qaytaradi.

## Frontend

- **Shell** (`components/Shell.jsx`): chap menyu (telefonda siljib chiqadigan panel), yuqori panel (qidiruv faqat e'lonlar sahifasida, til, valyuta, rejim, "E'lon qo'shish" tugmasi, profil) va pastki qism.
- **Ma'lumot olish**: TanStack Query. So'rovlar `services/` da, kesh kalitlari sahifalarda.
- **Holat**: Zustand (`store/`): kirish, valyuta, rejim. Hammasi `localStorage` da eslab qolinadi.
- **Tarjima**: `i18n/dict.js` bitta tekis lug'at, har bir kalit `[uz, en, ru]`. Testlar uchala til to'liqligini tekshiradi.
- **Narx**: `useMoney` hook'i e'lon narxini tanlangan valyutaga o'tkazadi, kurs `useRates` dan keladi.
- **Mavzu**: ranglar `index.css` dagi CSS o'zgaruvchilari, `tailwind.config.js` ularni `ivory`, `paper`, `fg`, `accent` kabi nomlar bilan oladi. Qorong'i rejimda faqat o'zgaruvchilar qiymati almashadi. Doim to'q turadigan sirtlar (menyu, hero) uchun alohida `ink` va `cream` ranglari bor.
- **Xarita**: `components/MapView.jsx` (`PropertyMap` va `LocationPicker`).
- **Kod bo'laklari**: sahifalar `React.lazy` bilan alohida yuklanadi, kutubxonalar (`react`, `leaflet`, `framer-motion`) alohida chunk'larga bo'lingan.
