// The text of the privacy page. Keep it true: change it together with what the site stores or shares.
export const CONTACT_EMAIL = 'xusanovkamol95@gmail.com'

export default {
  uz: {
    title: 'Maxfiylik siyosati',
    updated: 'Yangilangan sana: 2026-yil 29-dekabr',
    sections: [
      [
        "Qanday ma'lumotlarni saqlaymiz",
        [
          'Hisob: ism, email va, agar kiritsangiz, telefon raqami hamda profil rasmi.',
          'Parol ochiq holda saqlanmaydi, bazada faqat uning bcrypt xeshi turadi.',
          "Siz joylagan e'lonlar va rasmlar, sevimlilar ro'yxati va boshqa foydalanuvchilarga yozgan xabarlaringiz.",
        ],
      ],
      [
        'Google orqali kirish',
        [
          "Google'dan faqat ismingiz, emailingiz va Google hisobingizning raqamini (ID) olamiz.",
          "Bu ma'lumotlar faqat hisobingizni ochish va sizni tanish uchun ishlatiladi. Pochtangiz, kontaktlaringiz va fayllaringizni ko'rmaymiz.",
        ],
      ],
      [
        "Kim nimani ko'radi",
        [
          "Tasdiqlangan e'lon hammaga ochiq. Uning yonida ismingiz, telefon raqamingiz va profil rasmingiz ko'rinadi.",
          "E'lon egasiga xabar yozsangiz, u ismingiz, emailingiz, telefon raqamingiz va profil rasmingizni ko'radi.",
          "Ma'lumotlaringizni sotmaymiz va reklama uchun ishlatmaymiz.",
        ],
      ],
      [
        'Qaysi xizmatlardan foydalanamiz',
        [
          'Netlify va Render (sayt va server), Prisma Postgres (baza), Supabase (rasmlar), Google (kirish).',
          "Xarita OpenStreetMap'dan yuklanadi, xaritada qidirgan manzilingiz ham unga yuboriladi.",
        ],
      ],
      [
        'Brauzeringizda nima saqlanadi',
        ["Kirish tokeni, til, valyuta va mavzu sozlamalari. Hisobdan chiqsangiz, token o'chiriladi."],
      ],
      [
        "Ma'lumotni o'chirish",
        [
          "E'lonlaringiz va profil rasmingizni saytda o'zingiz o'chirishingiz mumkin.",
          "Hisobingizni o'chirish yoki ma'lumotlaringiz haqida so'rash uchun quyidagi emailga yozing.",
        ],
      ],
    ],
    contact: 'Aloqa',
  },
  en: {
    title: 'Privacy policy',
    updated: 'Last updated: 29 December 2026',
    sections: [
      [
        'What we store',
        [
          'Your account: name, email and, if you add them, a phone number and a profile photo.',
          'Your password is never stored as text. The database holds only its bcrypt hash.',
          'The listings and photos you post, your favorites, and the messages you send to other users.',
        ],
      ],
      [
        'Sign-in with Google',
        [
          'From Google we receive only your name, your email and the ID of your Google account.',
          'We use them only to open your account and to recognise you. We do not see your mail, contacts or files.',
        ],
      ],
      [
        'Who sees what',
        [
          'An approved listing is public. Your name, phone number and profile photo are shown next to it.',
          'When you write to the owner of a listing, they see your name, email, phone number and profile photo.',
          'We do not sell your data or use it for advertising.',
        ],
      ],
      [
        'Services we use',
        [
          'Netlify and Render (site and server), Prisma Postgres (database), Supabase (photos), Google (sign-in).',
          'Maps are loaded from OpenStreetMap, and an address you search for on the map is sent to it.',
        ],
      ],
      [
        'What stays in your browser',
        ['The sign-in token and your language, currency and theme settings. Signing out removes the token.'],
      ],
      [
        'Deleting your data',
        [
          'You can delete your listings and your profile photo on the site yourself.',
          'To delete your account or to ask about your data, write to the email below.',
        ],
      ],
    ],
    contact: 'Contact',
  },
  ru: {
    title: 'Политика конфиденциальности',
    updated: 'Дата обновления: 29 декабря 2026 г.',
    sections: [
      [
        'Какие данные мы храним',
        [
          'Аккаунт: имя, email и, если вы их добавите, номер телефона и фото профиля.',
          'Пароль не хранится в открытом виде, в базе есть только его bcrypt-хеш.',
          'Ваши объявления и фотографии, избранное и сообщения другим пользователям.',
        ],
      ],
      [
        'Вход через Google',
        [
          'От Google мы получаем только ваше имя, email и ID вашего аккаунта Google.',
          'Они нужны только для создания аккаунта и входа. Мы не видим вашу почту, контакты и файлы.',
        ],
      ],
      [
        'Кто что видит',
        [
          'Одобренное объявление видно всем. Рядом показаны ваше имя, номер телефона и фото профиля.',
          'Если вы пишете владельцу объявления, он видит ваше имя, email, номер телефона и фото профиля.',
          'Мы не продаём ваши данные и не используем их для рекламы.',
        ],
      ],
      [
        'Какие сервисы мы используем',
        [
          'Netlify и Render (сайт и сервер), Prisma Postgres (база данных), Supabase (фотографии), Google (вход).',
          'Карта загружается из OpenStreetMap, туда же отправляется адрес, который вы ищете на карте.',
        ],
      ],
      [
        'Что хранится в вашем браузере',
        ['Токен входа и настройки языка, валюты и темы. При выходе из аккаунта токен удаляется.'],
      ],
      [
        'Удаление данных',
        [
          'Свои объявления и фото профиля вы можете удалить на сайте сами.',
          'Чтобы удалить аккаунт или узнать о своих данных, напишите на email ниже.',
        ],
      ],
    ],
    contact: 'Контакты',
  },
}
