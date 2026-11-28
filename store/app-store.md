# App Store — بيانات صفحة التطبيق (جاهزة للنسخ)

## المعلومات الأساسية
- **الاسم (30 حرف):** المركز المالي
- **العنوان الفرعي (30 حرف):** ديونك ومشترياتك بمكان واحد
- **معرّف الحزمة (Bundle ID):** io.github.tanziilapp.almarkaz
- **الفئة الأساسية:** Finance — **الثانوية:** Productivity
- **التصنيف العمري:** 4+
- **رابط الدعم:** https://github.com/tanziilapp-lang/almarkaz/issues
- **رابط التسويق:** https://tanziilapp-lang.github.io/almarkaz/
- **سياسة الخصوصية:** https://tanziilapp-lang.github.io/almarkaz/privacy.html
- **الكلمات المفتاحية (100 حرف):** ديون,دين,سلف,تسديد,مصاريف,مشتريات,ميزانية,حسابات,تقسيط,أقساط,مالية,تذكير,دفتر

## النص الترويجي (170 حرف)
رتّب ديونك وديون الناس ومشترياتك، مع تذكير بالمواعيد وتقسيط وخطة سداد — كله بدون إنترنت، وبياناتك تبقى على جهازك.

## الوصف
(نفس «الوصف الكامل» بملف google-play.md)

## خصوصية التطبيق (App Privacy)
- Data Collection: **Yes**
  - Contact Info ← **Email Address**: App Functionality، Linked to the user، Not used for tracking
  - البيانات المالية مشفّرة من طرف لطرف على جهاز المستخدم، والمطوّر ما يكدر يقرأها

## ملاحظات للمراجعة (App Review Information → Notes)
الصقها كما هي حتى توضح للمراجع إن التطبيق مو موقع مغلّف:

> Almarkaz Almali is an offline-first personal finance ledger for Arabic speakers. Every feature works without an account. An optional account (Settings → الحساب والمزامنة) syncs an end-to-end encrypted copy of the data between devices; account deletion is available in Settings → حذف الحساب. Demo account: (ضيف إيميل وكلمة سر حساب تجريبي هنا).
> Native iOS features used: Face ID unlock of the in-app passcode lock (Settings → enable a passcode, then "الفتح بـ Face ID"), locally scheduled notifications for debt due dates (Features → المواعيد والتذكير → tap the bell), the iOS share sheet for exporting encrypted backups, reports and statement images, the camera for receipt photos, and haptic feedback.
> The whole app bundle works in Airplane Mode.

## الصور (مجلد store/)
- **أيقونة 1024×1024 (بدون شفافية):** `apple-icon-1024.png` (موجودة داخل التطبيق أصلاً)
- **صور iPhone 6.9 إنش (1320×2868):** مجلد `apple-6.9/`
- **صور iPhone 6.5 إنش (1284×2778):** مجلد `apple-6.5/`

## التشفير (Export Compliance)
التطبيق مضبوط على `ITSAppUsesNonExemptEncryption = NO` — يستخدم بس التشفير القياسي الموجود بنظام iOS لحماية ملفات النسخ الاحتياطي على جهاز المستخدم.
