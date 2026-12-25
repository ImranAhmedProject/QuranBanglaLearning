// Informational and legal copy. It must stay true to what the code actually does.
export interface Block { h: string; p: string[] }
export type PageId = "about" | "contact" | "help" | "faq" | "support" | "privacy" | "terms" | "cookies" | "deletion" | "data";

export const pages: Record<PageId, { bn: Block[]; en: Block[] }> = {
  about: {
    bn: [
      { h: "আমাদের লক্ষ্য", p: ["কুরআন বাংলা এমন একটি ওয়েবসাইট, যেখানে আরবি পাঠ, বাংলা ও ইংরেজি অনুবাদ, শব্দে শব্দে অর্থ, তিলাওয়াত ও তাফসির এক জায়গায় সহজে পাওয়া যায়।", "এটি তৈরি ও পরিচালনা করেন ইমরান আহমেদ।"] },
      { h: "কুরআনের পাঠ কোথা থেকে", p: ["আরবি পাঠ (উসমানি), অনুবাদ ও উচ্চারণ quran-json ডেটাসেট (CC BY-SA 4.0) থেকে নেওয়া, যার আরবি পাঠের উৎস quranenc.com। পারা, পৃষ্ঠা, হিজব ও রুকুর হিসাব fawazahmed0/quran-api থেকে।", "আরবি পাঠ আলাদা একটি শব্দ-ভিত্তিক ডেটাসেটের সাথে স্বয়ংক্রিয়ভাবে মিলিয়ে দেখা হয়। কোনো আয়াত বা অনুবাদ AI দিয়ে তৈরি করা হয় না। তবু কোনো ভুল চোখে পড়লে আমাদের জানান।"] },
      { h: "অন্যান্য উৎস", p: ["হাদিস: fawazahmed0/hadith-api। তাফসির: spa5k/tafsir_api। তিলাওয়াত: cdn.islamic.network ও mp3quran.net। নামাজের সময়: aladhan.com।"] },
    ],
    en: [
      { h: "Our aim", p: ["Quran Bangla puts the Arabic text, Bengali and English translation, word-by-word meaning, recitation and tafsir in one easy website.", "It is built and run by Imran Ahmed."] },
      { h: "Where the Quran text comes from", p: ["The Uthmani text, translations and transliteration come from the quran-json dataset (CC BY-SA 4.0), whose Arabic source is quranenc.com. Juz, page, hizb and ruku numbers come from fawazahmed0/quran-api.", "The Arabic is automatically cross-checked against a separate word-level dataset. No ayah or translation is AI-generated. If you still spot a mistake, please tell us."] },
      { h: "Other sources", p: ["Hadith: fawazahmed0/hadith-api. Tafsir: spa5k/tafsir_api. Recitation: cdn.islamic.network and mp3quran.net. Prayer times: aladhan.com."] },
    ],
  },
  contact: {
    bn: [{ h: "আমাদের লিখুন", p: ["প্রশ্ন, পরামর্শ, অনুবাদে ভুল বা ডেটা মুছে ফেলার অনুরোধ — নিচের ফর্মে লিখুন, অথবা info.qb.apps@gmail.com ঠিকানায় ইমেইল করুন।"] }],
    en: [{ h: "Write to us", p: ["Questions, suggestions, translation errors or data removal requests: use the form below or email info.qb.apps@gmail.com."] }],
  },
  help: {
    bn: [
      { h: "কুরআন পড়া", p: ["‘কুরআন’ মেনু থেকে সূরা বেছে নিন, অথবা পারা, পৃষ্ঠা, হিজব বা রুকু অনুযায়ী পড়ুন। ‘সেটিংস’ বোতামে ফন্টের আকার, অনুবাদ, উচ্চারণ, তাজবীদ রং ও হিফজ মোড বদলাতে পারবেন।"] },
      { h: "তিলাওয়াত শোনা", p: ["যেকোনো আয়াতের প্লে বোতাম চাপুন। নিচের প্লেয়ার থেকে ক্বারী ও গতি বদলান। একই আয়াত বারবার শুনতে পড়ার সেটিংসে ‘পুনরাবৃত্তি’ বাড়ান।"] },
      { h: "বুকমার্ক ও নোট", p: ["আয়াতের নিচের আইকন দিয়ে বুকমার্ক বা নোট রাখুন। অতিথি হলে এগুলো এই ব্রাউজারে থাকে; সাইন ইন করলে সব ডিভাইসে সিঙ্ক হয়।"] },
      { h: "দ্রুত লিঙ্ক", p: ["ঠিকানায় /surafatiha বা /surah/ya-sin লিখেও সরাসরি সূরায় যাওয়া যায়। সার্চে ২:২৫৫ লিখলে সেই আয়াত পাওয়া যায়।"] },
    ],
    en: [
      { h: "Reading", p: ["Pick a surah from the Quran menu, or read by juz, page, hizb or ruku. The Settings button changes font sizes, translations, transliteration, tajweed colours and hifz mode."] },
      { h: "Listening", p: ["Press play on any ayah. Change reciter and speed in the bottom player. Raise ‘Repeat each ayah’ in reading settings to memorise."] },
      { h: "Bookmarks and notes", p: ["Use the icons under an ayah. As a guest they stay in this browser; when you sign in they sync across devices."] },
      { h: "Shortcuts", p: ["Addresses such as /surafatiha or /surah/ya-sin open a surah directly. Typing 2:255 in search opens that ayah."] },
    ],
  },
  faq: {
    bn: [
      { h: "ওয়েবসাইট ব্যবহার করতে কি অ্যাকাউন্ট লাগে?", p: ["না। পড়া, শোনা, খোঁজা ও বুকমার্ক অ্যাকাউন্ট ছাড়াই চলে। ডিভাইসের মধ্যে সিঙ্ক করতে অ্যাকাউন্ট লাগে।"] },
      { h: "আগের অ্যাকাউন্ট কি কাজ করবে?", p: ["হ্যাঁ, একই Firebase প্রজেক্ট ব্যবহার হলে আগের ইমেইল ও পাসওয়ার্ড দিয়েই সাইন ইন করতে পারবেন।"] },
      { h: "তাজবীদ রং কতটা নির্ভুল?", p: ["এটি সরল নিয়মে করা শেখার সহায়ক; প্রত্যয়িত তাজবীদ মুসহাফ নয়।"] },
      { h: "AI সহায়কের উত্তর কি ফতোয়া?", p: ["না। উত্তর যন্ত্র-তৈরি এবং ভুল হতে পারে। দ্বীনি সিদ্ধান্তের জন্য যোগ্য আলেমের কাছে যান।"] },
      { h: "ওয়েবসাইট কি অফলাইনে চলে?", p: ["না। পাতা ও অডিও আনতে ইন্টারনেট সংযোগ লাগে।"] },
    ],
    en: [
      { h: "Do I need an account?", p: ["No. Reading, listening, search and bookmarks work without one. An account is only needed to sync across devices."] },
      { h: "Will my old account work?", p: ["Yes, when the site uses the same Firebase project you can sign in with the same email and password."] },
      { h: "How accurate are the tajweed colours?", p: ["They follow simplified rules as a learning aid; this is not a certified tajweed mushaf."] },
      { h: "Is the AI assistant’s answer a fatwa?", p: ["No. Answers are machine-written and can be wrong. Ask a qualified scholar for religious rulings."] },
      { h: "Does the website work offline?", p: ["No. Pages and audio need an internet connection."] },
    ],
  },
  support: {
    bn: [
      { h: "সমস্যা হলে", p: ["প্রথমে পেজটি রিফ্রেশ করুন এবং ইন্টারনেট সংযোগ দেখুন। অডিও না চললে অন্য ক্বারী বেছে দেখুন।", "তবুও সমস্যা থাকলে যোগাযোগ পেজ থেকে জানান — কোন পেজ, কোন ব্রাউজার ও কী ঘটেছিল লিখুন।"] },
    ],
    en: [{ h: "If something is wrong", p: ["Refresh the page and check your connection. If audio does not play, try another reciter.", "If the problem remains, tell us from the contact page: which page, which browser and what happened."] }],
  },
  privacy: {
    bn: [
      { h: "কী তথ্য সংগ্রহ হয়", p: ["অতিথি হিসেবে: বুকমার্ক, নোট, পড়ার ইতিহাস, অগ্রগতি, পরিকল্পনা ও পছন্দ শুধু আপনার ব্রাউজারে (localStorage) থাকে।", "অ্যাকাউন্ট খুললে: নাম, ইমেইল ও সাইন-ইন তথ্য Google Firebase Authentication-এ থাকে; পাসওয়ার্ড আমরা দেখতে পাই না। আপনি যা দেন (ইউজারনেম, ফোন, জেলা, জন্মতারিখ, পরিচিতি, ছবি) এবং বুকমার্ক, নোট, ইতিহাস ও অগ্রগতি Cloud Firestore-এ আপনার নিজের রেকর্ডে সিঙ্ক হয়।", "যোগাযোগ বা সাবস্ক্রিপশন ফর্মে দেওয়া নাম, ইমেইল ও বার্তা Firestore-এ রাখা হয়।"] },
      { h: "কীভাবে ব্যবহার হয়", p: ["শুধু ওয়েবসাইটের ফিচার চালাতে ও আপনার বার্তার উত্তর দিতে। আমরা তথ্য বিক্রি করি না, বিজ্ঞাপন দেখাই না।"] },
      { h: "তৃতীয় পক্ষের সেবা", p: ["Google Firebase (অ্যাকাউন্ট ও ডেটা); Google Gemini (AI সহায়কে লেখা প্রশ্ন, বাছাই করা আয়াত ও সাম্প্রতিক কথোপকথন); aladhan.com (নামাজের সময়ের জন্য আপনার অবস্থান বা শহর); cdn.islamic.network ও mp3quran.net (অডিও); jsDelivr (হাদিস ও তাফসির); ওয়েবসাইট হোস্টিং সেবা। এসব সেবা আপনার IP ঠিকানা ও সাধারণ রিকোয়েস্ট তথ্য পেতে পারে।", "মুখে প্রশ্ন বলার ফিচার ব্রাউজারের নিজস্ব ভয়েস সেবা ব্যবহার করে, যা অডিও ব্রাউজার নির্মাতার সার্ভারে পাঠাতে পারে।"] },
      { h: "AI ব্যবহারের হিসাব", p: ["দৈনিক সীমা রাখতে আপনার ব্যবহারকারী আইডি, অথবা অতিথি হলে IP ঠিকানার একমুখী ছাপ (hash), গণনার সাথে রাখা হতে পারে। প্রশ্ন ও উত্তর আমরা সংরক্ষণ করি না।"] },
      { h: "কুকি ও অ্যানালিটিক্স", p: ["কোনো অ্যানালিটিক্স বা বিজ্ঞাপন কুকি নেই। বিস্তারিত কুকি নীতিতে।"] },
      { h: "আপনার অধিকার ও সুরক্ষা", p: ["প্রোফাইল থেকে তথ্য দেখতে, বদলাতে, ডাউনলোড করতে ও অ্যাকাউন্ট মুছতে পারবেন। Firestore নিরাপত্তা নিয়মে প্রত্যেকে শুধু নিজের রেকর্ড পড়তে ও লিখতে পারেন; সংযোগ HTTPS-এ এনক্রিপ্টেড। কোনো ব্যবস্থাই শতভাগ নিরাপদ নয়।"] },
      { h: "যোগাযোগ", p: ["ইমরান আহমেদ — info.qb.apps@gmail.com"] },
    ],
    en: [
      { h: "Information we collect", p: ["As a guest: bookmarks, notes, history, progress, plans and preferences stay only in your browser (localStorage).", "With an account: name, email and sign-in data are held by Google Firebase Authentication; we never see your password. What you add (username, phone, district, date of birth, bio, photo) and your bookmarks, notes, history and progress are synced to your own record in Cloud Firestore.", "Names, emails and messages sent through the contact or subscription forms are stored in Firestore."] },
      { h: "How it is used", p: ["Only to run the website’s features and to answer you. We do not sell data or show advertising."] },
      { h: "Third-party services", p: ["Google Firebase (accounts and data); Google Gemini (your AI assistant question, the chosen ayah and recent turns); aladhan.com (your location or city, for prayer times); cdn.islamic.network and mp3quran.net (audio); jsDelivr (hadith and tafsir); our hosting provider. These services receive your IP address and normal request data.", "Voice input uses your browser’s own speech service, which may send audio to the browser maker."] },
      { h: "AI usage counter", p: ["To enforce a daily limit, a count may be stored against your user ID or, for guests, a one-way hash of your IP address. We do not store your questions or the answers."] },
      { h: "Cookies and analytics", p: ["There are no analytics or advertising cookies. See the cookie policy."] },
      { h: "Your rights and protection", p: ["You can view, change, download and delete your data from your profile. Firestore security rules let each person read and write only their own record, and connections use HTTPS. No system is perfectly secure."] },
      { h: "Contact", p: ["Imran Ahmed — info.qb.apps@gmail.com"] },
    ],
  },
  terms: {
    bn: [
      { h: "ব্যবহারের নিয়ম", p: ["ওয়েবসাইটটি পড়া, শোনা ও শেখার জন্য বিনামূল্যে। আইন ভাঙা, অন্যের অ্যাকাউন্টে ঢোকার চেষ্টা, বা অতিরিক্ত স্বয়ংক্রিয় অনুরোধে সেবা ব্যাহত করা যাবে না।"] },
      { h: "আপনার দায়িত্ব", p: ["অ্যাকাউন্টের পাসওয়ার্ড গোপন রাখুন এবং সঠিক তথ্য দিন। আপনার নোট ও বার্তার দায় আপনার।"] },
      { h: "মেধাস্বত্ব", p: ["ওয়েবসাইটের নকশা ও লোগো প্রকাশকের। কুরআনের ডেটা, হাদিস, তাফসির ও অডিও নিজ নিজ উৎসের শর্তে ব্যবহৃত।"] },
      { h: "বিষয়বস্তুর নির্ভুলতা", p: ["আমরা নির্ভুল রাখার চেষ্টা করি, কিন্তু নিশ্চয়তা দিই না। অনুবাদ কুরআনের বিকল্প নয়; নামাজের সময় ও কিবলা হিসাবভিত্তিক আনুমানিক; AI উত্তর ফতোয়া নয়। গুরুত্বপূর্ণ বিষয়ে যাচাই করুন।"] },
      { h: "অ্যাকাউন্ট নীতি", p: ["নিয়ম ভাঙলে অ্যাকাউন্ট সীমিত বা বন্ধ করা হতে পারে। আপনি যেকোনো সময় নিজের অ্যাকাউন্ট মুছতে পারেন।"] },
      { h: "দায়ের সীমা", p: ["সেবা ‘যেমন আছে’ ভিত্তিতে দেওয়া হয়। আইনে যতটুকু অনুমোদিত, ব্যবহারজনিত ক্ষতির দায় প্রকাশক নেন না।"] },
    ],
    en: [
      { h: "Use of the website", p: ["The website is free for reading, listening and learning. Do not break the law, try to access other people’s accounts or disrupt the service with automated traffic."] },
      { h: "Your responsibilities", p: ["Keep your password private and give accurate information. You are responsible for your notes and messages."] },
      { h: "Intellectual property", p: ["The design and logo belong to the publisher. Quran data, hadith, tafsir and audio are used under the terms of their sources."] },
      { h: "Accuracy", p: ["We try to be accurate but cannot guarantee it. A translation does not replace the Quran; prayer times and Qibla are calculated estimates; AI answers are not fatwas. Verify anything important."] },
      { h: "Accounts", p: ["Accounts that break these terms may be limited or closed. You may delete your account at any time."] },
      { h: "Limitation of liability", p: ["The service is provided as is. To the extent the law allows, the publisher is not liable for loss arising from its use."] },
    ],
  },
  cookies: {
    bn: [
      { h: "প্রয়োজনীয় স্টোরেজ", p: ["আমাদের কোড কোনো কুকি সেট করে না। সাইন-ইন ধরে রাখতে Firebase ব্রাউজারের IndexedDB ব্যবহার করে। Google দিয়ে সাইন ইন করলে Google নিজের ডোমেইনে কুকি রাখতে পারে।"] },
      { h: "পছন্দসমূহ", p: ["থিম, ফন্ট, ক্বারী, বুকমার্ক ইত্যাদি localStorage-এ থাকে; স্প্ল্যাশ স্ক্রিন একবার দেখাতে sessionStorage ব্যবহার হয়।"] },
      { h: "অ্যানালিটিক্স", p: ["কোনো অ্যানালিটিক্স বা বিজ্ঞাপন ট্র্যাকার নেই।"] },
      { h: "সম্মতি", p: ["অপ্রয়োজনীয় কুকি না থাকায় আলাদা সম্মতি ব্যানার নেই। ভবিষ্যতে অ্যানালিটিক্স যোগ হলে আগে অনুমতি চাওয়া হবে। ব্রাউজারের সেটিংস বা প্রোফাইল থেকে যেকোনো সময় ডেটা মুছতে পারবেন।"] },
    ],
    en: [
      { h: "Essential storage", p: ["Our code sets no cookies. Firebase keeps you signed in using your browser’s IndexedDB. If you sign in with Google, Google may set cookies on its own domains."] },
      { h: "Preferences", p: ["Theme, fonts, reciter, bookmarks and similar are kept in localStorage; sessionStorage shows the splash screen once per visit."] },
      { h: "Analytics", p: ["There are no analytics or advertising trackers."] },
      { h: "Consent", p: ["There are no optional cookies, so there is no consent banner. If analytics are added, we will ask first. You can clear data from your browser or your profile at any time."] },
    ],
  },
  deletion: {
    bn: [
      { h: "কীভাবে মুছবেন", p: ["সাইন ইন করে প্রোফাইল → সেটিংস → ‘অ্যাকাউন্ট স্থায়ীভাবে মুছুন’। পাসওয়ার্ড বা Google দিয়ে পরিচয় নিশ্চিত করে DELETE লিখুন।"] },
      { h: "কী মুছে যায়", p: ["সাইন-ইন অ্যাকাউন্ট, প্রোফাইল, সিঙ্ক করা বুকমার্ক, নোট, ইতিহাস ও অগ্রগতি, পুরোনো সেশন তথ্য ও স্ট্যাটাস পোস্ট, এবং এই ব্রাউজারের ডেটা।"] },
      { h: "কী থাকতে পারে", p: ["যোগাযোগ বার্তা, সাবস্ক্রিপশন ইমেইল, দৈনিক AI গণনা ও সেবাদাতার ব্যাকআপ/লগ। এগুলো মুছতে info.qb.apps@gmail.com-এ লিখুন।"] },
    ],
    en: [
      { h: "How to delete", p: ["Sign in, then Profile → Settings → ‘Delete account permanently’. Confirm with your password or Google and type DELETE."] },
      { h: "What is removed", p: ["Your sign-in account, profile, synced bookmarks, notes, history and progress, old session records and status posts, and the data in this browser."] },
      { h: "What may remain", p: ["Contact messages, subscription email, daily AI counters and provider backups or logs. Write to info.qb.apps@gmail.com to have them removed."] },
    ],
  },
  data: {
    bn: [
      { h: "ডেটা কোথায় থাকে", p: ["ব্রাউজার (localStorage): অতিথি ও সাইন-ইন ব্যবহারকারীর স্থানীয় কপি। Firestore users/{আপনার আইডি}: প্রোফাইল ও সিঙ্ক করা লাইব্রেরি।"] },
      { h: "সিঙ্ক ও বিচ্ছিন্নতা", p: ["সাইন ইন করলে স্থানীয় ও অনলাইন কপি মিলিয়ে নেওয়া হয়। সাইন আউট করলে এই ব্রাউজার থেকে ব্যক্তিগত তথ্য সরানো হয়, যাতে পরের ব্যবহারকারী দেখতে না পান।"] },
      { h: "রাখার সময়", p: ["অ্যাকাউন্ট থাকা পর্যন্ত, অথবা আপনি মোছার অনুরোধ না করা পর্যন্ত।"] },
      { h: "ডাউনলোড", p: ["প্রোফাইল → সেটিংস থেকে আপনার লাইব্রেরি JSON ফাইলে নামাতে পারবেন।"] },
    ],
    en: [
      { h: "Where data lives", p: ["Browser (localStorage): the local copy for guests and signed-in users. Firestore users/{your id}: your profile and synced library."] },
      { h: "Sync and separation", p: ["On sign-in the local and online copies are merged. On sign-out personal data is removed from this browser so the next user cannot see it."] },
      { h: "Retention", p: ["For as long as your account exists, or until you ask us to delete it."] },
      { h: "Export", p: ["Download your library as JSON from Profile → Settings."] },
    ],
  },
};
