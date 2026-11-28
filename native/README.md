# المركز المالي — نسخة أندرويد وآيفون

هذا المجلد يحوّل نفس ملفات الموقع (`index.html` والخطوط والأيقونات) لتطبيق أصلي بـ [Capacitor](https://capacitorjs.com).
كل الملفات تنبني **داخل** التطبيق، فيشتغل بدون إنترنت تماماً، والبيانات تبقى على الجهاز.

## الميزات الأصلية (تشتغل بالتطبيق فقط)
- **فتح بالبصمة / Face ID** بشاشة القفل (الإعدادات ← الفتح بالبصمة) — الرمز يبقى شغال.
- **تنبيهات حقيقية مجدولة** لمواعيد السداد: قبل الموعد، يوم الموعد، وإذا تأخر — توصل حتى لو التطبيق مسكّر.
- **حفظ ومشاركة الملفات** (النسخ الاحتياطية، التقارير، كشف الحساب) من قائمة المشاركة بالنظام.
- **اهتزاز حقيقي** (Haptics) وزر الرجوع بأندرويد.

الكود المشترك يتعرّف على النسخة الأصلية عن طريق `window.MZNative` (معرّف بـ `src/native.js`).

## البناء التلقائي على GitHub
كل ما يتغير `index.html` أو هذا المجلد، يشتغل البناء من تبويب **Actions**:

| الملف | الناتج |
|---|---|
| `.github/workflows/android.yml` | ملف APK للتجربة + ملف AAB للرفع على Google Play (ينزلون بصفحة **Releases**) |
| `.github/workflows/ios.yml` | فحص بناء الآيفون، ومع أسرار Apple: توقيع ورفع على TestFlight |

### أسرار أندرويد (مفتاح الرفع)
`Settings ← Secrets and variables ← Actions ← New repository secret`

| الاسم | القيمة |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | ملف المفتاح `almarkaz-upload.p12` بصيغة base64 |
| `ANDROID_KEYSTORE_PASSWORD` | كلمة سر المفتاح |
| `ANDROID_KEY_PASSWORD` | نفس كلمة السر |
| `ANDROID_KEY_ALIAS` | `upload` |

بدون هذي الأسرار ينبني APK للتجربة بس، وملف AAB غير موقّع (Google Play ما يقبله).
**لا ترفع ملف المفتاح للمستودع أبداً.**

### أسرار آيفون (بعد التسجيل ببرنامج مطوّري Apple)
1. من [App Store Connect](https://appstoreconnect.apple.com) ← Apps ← ➕ سوّي تطبيق جديد بمعرّف الحزمة `io.github.tanziilapp.almarkaz`.
2. من Users and Access ← Integrations ← App Store Connect API سوّي مفتاح بصلاحية **Admin** ونزّل ملف `.p8`.
3. ضيف الأسرار:

| الاسم | القيمة |
|---|---|
| `APPLE_TEAM_ID` | رقم الفريق (Membership details بموقع Apple Developer) |
| `ASC_KEY_ID` | Key ID للمفتاح |
| `ASC_ISSUER_ID` | Issuer ID (فوق جدول المفاتيح) |
| `ASC_KEY_P8` | محتوى ملف `.p8` كامل (من `-----BEGIN` إلى `END-----`) |

بعدها كل بناء ينرفع وحده على TestFlight.

## البناء على جهازك (اختياري)
```bash
cd native
npm ci
npm run sync          # ينسخ ملفات الموقع ويحدّث مشروعي أندرويد وآيفون
npx cap open android  # Android Studio
npx cap open ios      # Xcode (يحتاج Mac)
```

## معلومات التطبيق
- معرّف الحزمة: `io.github.tanziilapp.almarkaz` (ثابت — لا تغيّره بعد أول رفع)
- سياسة الخصوصية: https://tanziilapp-lang.github.io/almarkaz/privacy.html
- مواد المتجر (الصور والوصف): مجلد `store/`
