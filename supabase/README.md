# إعداد سيرفر المزامنة (Supabase)

> ✅ المشروع منشأ ومربوط: `almarkaz-almali` (منطقة Frankfurt) — https://reirvclidyactvjebiyj.supabase.co
> وقاعدة البيانات مطبّقة. الخطوة الباقية الوحيدة: إطفاء **Confirm email** (الخطوة 3).

1. سجّل بـ https://supabase.com وسوّي **New project** (اختار أقرب منطقة، مثلاً Frankfurt).
2. **SQL Editor ← New query**: الصق محتوى `migrations/001_vaults.sql` واضغط **Run**.
3. **Authentication ← Sign In / Providers ← Email**: خليه مفعّل.
   - الأسهل: طفّي **Confirm email** (المستخدم يدخل فوراً).
   - إذا تريد تأكيد الإيميل: من **URL Configuration** خلي Site URL = `https://tanziilapp-lang.github.io/almarkaz/`.
4. **Project Settings ← API**: انسخ **Project URL** و **anon public key** وضعهم بـ `index.html` داخل `CLOUD`:
   ```js
   const CLOUD = { url: 'https://xxxx.supabase.co', key: 'eyJ...' };
   ```
   (هذا المفتاح عام ومسموح يكون بالكود — الحماية بسياسات RLS بملف SQL، والبيانات مشفّرة أصلاً.)
5. للإطلاق الحقيقي: رقّي لخطة **Pro** حتى المشروع ما يتوقف بعد أسبوع بدون نشاط، وحتى يصير نسخ احتياطي يومي.

## شلون تشتغل المزامنة
- كل مستخدم إله صف واحد بجدول `vaults` بيه بياناته **مشفّرة** (AES-256-GCM).
- المفتاح يتولّد على الجهاز من كلمة السر والإيميل (PBKDF2 400k ← HKDF)، ومنه تنشتق كلمة سر دخول منفصلة — فكلمة السر الحقيقية ما توصل للسيرفر.
- الدمج بين الأجهزة حسب كل سجل (الأحدث يفوز)، والحذف النهائي ينتقل بين الأجهزة، ورقم `version` يمنع الكتابة فوق تعديلات جهاز ثاني.
- حذف الحساب: الدالة `delete_my_account()` تحذف المستخدم وصفّه نهائياً.
