# بوت المدبلين (Brainrot Duplicate Bot)

يستقبل تقارير البرينروت المكرر اللي تنحذف من اللعبة، ويرسل كرت لكل حالة في قناة ديسكورد، ويعطيك أوامر للبحث.

## الأوامر

- `/dupes limit:10` يعرض آخر المدبلين المحذوفين.
- `/lookup uuid:<ID>` يبحث عن برينروت بالـ UUID.
- `/player userid:<ID>` يعرض كل المدبلين المحذوفين للاعب معيّن.

## الإعداد

### 1. إنشاء البوت في ديسكورد

1. ادخل https://discord.com/developers/applications واضغط **New Application**.
2. من تبويب **Bot**: اضغط **Reset Token** وانسخ التوكن. هذا هو `DISCORD_TOKEN`.
3. من تبويب **General Information** انسخ **Application ID**. هذا هو `CLIENT_ID`.
4. من **OAuth2 > URL Generator** اختر scope: `bot` و `applications.commands`، وصلاحية: `Send Messages` و `Embed Links` و `View Channel`. افتح الرابط المولّد وأضف البوت لسيرفرك.
5. انسخ ID قناة التقارير (فعّل Developer Mode من إعدادات ديسكورد، ثم كليك يمين على القناة > Copy Channel ID). هذا هو `REPORT_CHANNEL_ID`.
6. انسخ ID السيرفر (Copy Server ID). هذا هو `GUILD_ID`.

### 2. تجهيز الملفات

1. انسخ `.env.example` باسم `.env` وعبّي القيم.
2. `INGEST_SECRET` كلمة سر طويلة تخترعها. لازم تكون نفسها في سكربت اللعبة. مثال لتوليدها:
   `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

### 3. التشغيل

```bash
npm install
npm run deploy-commands   # مرة وحدة، أو كل ما تغيّر الأوامر
npm start
```

### 4. ربط اللعبة بالبوت

البوت يستقبل التقارير على:

`POST https://<your-host>/duplicate`

مع الهيدر `x-secret` وجسم JSON بهذا الشكل:

```json
{
  "username": "PlayerName",
  "userId": 1234567890,
  "brainrot": "Noobini Pizzanini",
  "rarity": "Common",
  "mutation": "Gold",
  "traits": ["Fire", "Speed"],
  "uuid": "49c99ad0-f2ae-45cf-8fbd-8e7f61eedc65",
  "slot": 2
}
```

لازم السيرفر يكون عليه HTTPS عام (مثل Render أو Railway أو VPS مع Caddy/Nginx). روبلكس ما يقبل `http://` ولا عناوين محلية.

## ملاحظات

- البيانات تنحفظ في `data.json` على نفس الجهاز. لا تحذفه إذا تبي السجل يبقى.
- البوت ما يقرأ رسائل القنوات، فما يحتاج صلاحية Message Content.
- لو غيّرت `INGEST_SECRET` لازم تغيّره في اللعبة كمان.
