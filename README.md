# কুরআন বাংলা — ওয়েবসাইট (v2)

Next.js (App Router) + TypeScript দিয়ে সম্পূর্ণ নতুন করে তৈরি ওয়েবসাইট। Android অ্যাপ বা কোনো native কোড নেই।

## প্রয়োজন
- Node.js 20.9 বা নতুন (22 LTS-এ পরীক্ষিত)
- Python 3.10+ (শুধু ডেটা স্ক্রিপ্ট ও ব্রাউজার টেস্টের জন্য)

## চালু করা
```bash
npm ci
cp .env.example .env.local     # Windows: copy .env.example .env.local
npm run dev                    # http://localhost:3000
```

## প্রোডাকশন
```bash
npm run build && npm start
```

## Environment variable
| নাম | কাজ |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | আপনার আসল ডোমেইন (SEO, sitemap) |
| `NEXT_PUBLIC_FIREBASE_*` | Firebase web config (`.env.example`-এ আপনার আগের মানগুলো দেওয়া আছে; এগুলো গোপন key নয়) |
| `GEMINI_API_KEY` | AI সহায়ক। শুধু সার্ভারে; না দিলে পেজে “কনফিগার করা হয়নি” দেখাবে |
| `GEMINI_MODEL` | ঐচ্ছিক, প্রথমে যে মডেল চেষ্টা হবে (না দিলে `gemini-3.5-flash-lite`) |
| `GEMINI_DEEP_MODEL` | ঐচ্ছিক, বিস্তারিত ও ধাপে-ধাপে উত্তরের মডেল (না দিলে `gemini-3.8-flash`) |
| `GEMINI_FALLBACK_MODELS` | ঐচ্ছিক, কমা দিয়ে বিকল্প মডেলের তালিকা |
| `FIREBASE_SERVICE_ACCOUNT` | ঐচ্ছিক (service account JSON, এক লাইনে)। দিলে AI-এর দৈনিক সীমা স্থায়ীভাবে গোনা হয় (অতিথি ৩, সাইন-ইন ২০)। না দিলে সবার জন্য ৩, এবং serverless-এ এই গণনা রিস্টার্টে মুছে যায় |

## Firebase সেটআপ (আগের প্রজেক্টই ব্যবহার করা যাবে)
1. **Authentication → Sign-in method:** Email/Password ও Google চালু করুন।
2. **Authentication → Settings → Authorized domains:** নতুন ডোমেইন যোগ করুন।
3. **Authentication → Templates → Customize action URL:** `https://আপনার-ডোমেইন/reset-password`
4. **Firestore rules ডিপ্লয় করুন** (যোগাযোগ ও সাবস্ক্রিপশন ফর্মের জন্য নতুন নিয়ম আছে):
   ```bash
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules,firestore:indexes --project <project-id>
   ```
5. **অ্যাডমিন:** Firestore-এ `admins/{আপনার uid}` ডকুমেন্টে `isAdmin: true` দিন, তারপর `/admin` (পরীক্ষা যোগ, বার্তা ও সাবস্ক্রাইবার দেখা)।
6. **দুই-ধাপ যাচাই (TOTP):** Firebase Authentication with Identity Platform-এ আপগ্রেড করে TOTP MFA চালু করতে হয়। চালু না থাকলে পেজে সেটি জানানো হয়।
7. **দান/সহায়তা কার্ড (ঐচ্ছিক):** `siteConfig/donationBanner` = `{enabled, title, message, buttonText, buttonLink}` — `/support` পেজে দেখাবে।

### ডেটাবেস
`users/{uid}`-এ প্রোফাইল, `library` (বুকমার্ক, নোট, ইতিহাস, পরিকল্পনা, পছন্দ) ও `progress` থাকে। আলাদা migration লাগে না; আগের `progress.activity` ও তারাবীহ ডেটা পড়া হয়। একই ডোমেইনে চালালে পুরোনো সাইটের ব্রাউজার-ভিত্তিক বুকমার্ক ও নোট প্রথমবার নিজে থেকেই আসে।

## ডিপ্লয় (Vercel)
1. কোড GitHub-এ পুশ করে Vercel-এ import করুন (Framework: Next.js, বাড়তি সেটিং লাগে না)।
2. উপরের environment variable গুলো যোগ করুন, তারপর Deploy।
3. ডোমেইন যুক্ত করে Firebase-এর Authorized domains-এ সেটি দিন।

Server route ব্যবহার হয়, তাই **GitHub Pages-এর মতো শুধু static হোস্টিং চলবে না**; Node চালাতে পারে এমন হোস্ট লাগবে।

## Python স্ক্রিপ্ট
```bash
python3 python/validators/validate_quran.py      # ডেটা যাচাই (৬২৩৬ আয়াত, checksum, দুই উৎস মেলানো)
python3 python/scripts/import_quran.py           # উৎস থেকে কুরআন ডেটা নতুন করে তৈরি
python3 python/scripts/import_hadith_index.py    # হাদিস অধ্যায় সূচি
python3 python/scripts/export_surah.py 36 yasin.csv
```

## টেস্ট
```bash
npm run check        # data validate + typecheck + lint + unit/API test + build
npm start &          # তারপর ব্রাউজার টেস্ট
pip install playwright && playwright install chromium
npm run e2e          # Firebase কনফিগ থাকলে: EXPECT_FIREBASE=1 npm run e2e
python3 tests/e2e/ai_assistant.py   # AI সহায়কের ব্রাউজার টেস্ট (আগে npm run build; আসল API key লাগে না)
```

## ফোল্ডার
```
src/app/[lang]/      সব পেজ (বাংলা: /surah, ইংরেজি: /en/surah, আরবি: /ar/surah)
src/app/api/         search, verses, hadith-search, ai-tafsir
src/components/      UI (reader, audio, layout, profile, tools …)
src/lib/             ডেটা, সার্চ, তাজবীদ, library sync, Firebase, i18n
data/                কুরআন ও কনটেন্ট JSON (স্ক্রিপ্টে তৈরি, হাতে বদলাবেন না)
public/              লোগো (অপরিবর্তিত), শব্দ-ভিত্তিক ও অতিরিক্ত অনুবাদ
python/  tests/
```

## আগের সাইটের যা এখনও যুক্ত হয়নি
- স্ট্যাটাস/স্টোরি (ছবি-ভিডিও পোস্ট, AI moderation, highlight) — এটি বড় আলাদা সিস্টেম
- Push notification, অফলাইন/ডাউনলোড ম্যানেজার, app install
- ইংরেজি, বাংলা ও আরবি ছাড়া বাকি UI ভাষা (কুরআনের অনুবাদ হিসেবে ৮টি বাড়তি ভাষা আছে)
- EmailJS OTP, লগইন হিস্টোরি ও নিরাপত্তা ইমেইল, পুরোনো কাস্টম two-step (নতুনটি Firebase TOTP)
- Gemini-ভিত্তিক AI voice (এখন ব্রাউজারের ভয়েস ইনপুট ও পড়ে শোনানো), AI diagram, মাসিক শেয়ার কার্ড
- থিম বিল্ডারের পূর্ণ সংস্করণ (এখন লাইট/ডার্ক/সিস্টেম + নিজের অ্যাকসেন্ট রং), onboarding

## প্রকাশের আগে দেখে নিন
- গোপনীয়তা, শর্ত, কুকি ও ডেটা নীতি কোডের বাস্তব আচরণ অনুযায়ী লেখা, তবে আইনি পরামর্শ নয় — একজন আইনজ্ঞকে দিয়ে দেখিয়ে নিন। যোগাযোগের তথ্য `src/lib/site.ts`-এ।
- সূরার ফজিলত/পরিচিতি পুরোনো সাইট থেকে হুবহু আনা; একজন আলেমকে দিয়ে যাচাই করিয়ে নেওয়া ভালো।
- তাজবীদ রং ও বাংলা উচ্চারণ আনুমানিক সহায়ক।
- অডিও, তাফসির, হাদিস ও নামাজের সময় বাইরের সেবা থেকে আসে।
