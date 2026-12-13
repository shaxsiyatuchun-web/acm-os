# ACM | OS — Vercel va Email tasdiqlash uchun tayyor versiya

## 1. Vercelga yuklash (Deploy)
1. Loyihani GitHub'ga yuklang (yoki `vercel` CLI orqali deploy qiling).
2. Vercel'da **Environment Variables** bo'limiga quyidagilardan **bittasini** kiriting (email kod kelishi uchun):

### A-usul: Gmail orqali (Eng oson)
1. Google hisobingizda **2-bosqichli tasdiqlash (2-Step Verification)** ni yoqing.
2. **App passwords (Ilova parollari)** bo'limidan 16 belgili parol yarating.
3. Vercel Environment Variables ga qo'shing:
   - `GMAIL_USER` = `sizningemail@gmail.com`
   - `GMAIL_APP_PASSWORD` = `abcd efgh ijkl mnop` (16 belgili ilova paroli)
   - `MAIL_FROM` = `ACM | OS <sizningemail@gmail.com>`

### B-usul: Resend API orqali (Vercel uchun eng barqaror)
1. [resend.com](https://resend.com) dan bepul hisob ochib API key oling.
2. Vercel Environment Variables ga qo'shing:
   - `RESEND_API_KEY` = `re_...`
   - `MAIL_FROM` = `ACM | OS <onboarding@resend.dev>` (yoki tasdiqlangan domeningiz)

### C-usul: Custom SMTP_URL
- `SMTP_URL` = `smtps://email%40gmail.com:ILOVA_PAROLI@smtp.gmail.com:465`
- `MAIL_FROM` = `ACM | OS <email@gmail.com>`

## 2. Doimiy ma'lumotlar bazasi (Tavsiya etiladi)
Vercel serverless muhitida fayl tizimi vaqtinchalik (`/tmp`) bo'lgani uchun foydalanuvchilar va ma'lumotlar o'chib ketmasligi uchun Vercel Dashboard → **Storage / Marketplace → Upstash Redis** (bepul tarif) ni ulang. Ulanganidan keyin `UPSTASH_REDIS_REST_URL` va `UPSTASH_REDIS_REST_TOKEN` avtomatik qo'shiladi va tizim doimiy bazada ishlaydi.

Qo'shimcha xavfsizlik uchun `SESSION_SECRET` ga istalgan uzun tasodifiy matn kiriting.

## 3. Lokal kompyuterda ishga tushirish
1. `npm install`
2. `.env.example` dan `.env` yarating va kerakli o'zgaruvchilarni kiriting
3. `npm start` → `http://localhost:3000`
