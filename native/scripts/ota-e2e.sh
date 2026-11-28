#!/usr/bin/env bash
# اختبار التحديث التلقائي على محاكي أندرويد حقيقي:
# نثبّت نسخة قديمة (محتواها مختلف)، نفتحها، ننتظر التحديث ينزل، نطلع ونرجع، ونتأكد إن الحزمة الجديدة هي اللي شغالة.
set -u
PKG=io.github.tanziilapp.almarkaz
APK=native/android/app/build/outputs/apk/debug/app-debug.apk
mkdir -p e2e
WANT=$(curl -sL "https://github.com/tanziilapp-lang/almarkaz/releases/download/ota/ota.json" | python3 -c "import sys,json;print(json.load(sys.stdin)['hash'])")
echo "published OTA: $WANT"
adb install -r "$APK"
adb logcat -c
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1
sleep 45
adb exec-out screencap -p > e2e/1-first-launch.png
adb logcat -d > e2e/log-1.txt
grep -E "MZ-|CapacitorUpdater|Capgo" e2e/log-1.txt | tail -40
FIRST=$(grep -o "MZ-BUNDLE [0-9a-f?]*" e2e/log-1.txt | head -1 | cut -d' ' -f2)
echo "first launch bundle: $FIRST"
# نطلع للشاشة الرئيسية (هنا التحديث ينطبق) ونرجع
adb shell input keyevent KEYCODE_HOME
sleep 12
adb logcat -c
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1
sleep 30
adb exec-out screencap -p > e2e/2-after-update.png
adb logcat -d > e2e/log-2.txt
NOW=$(grep -o "MZ-BUNDLE [0-9a-f?]*" e2e/log-2.txt | tail -1 | cut -d' ' -f2)
if [ -z "$NOW" ]; then
  # يمكن ما انعاد تحميل الصفحة — نسكّر التطبيق ونفتحه من جديد
  adb shell am force-stop $PKG; sleep 3; adb logcat -c
  adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1; sleep 30
  adb exec-out screencap -p > e2e/3-cold-start.png
  adb logcat -d > e2e/log-3.txt
  NOW=$(grep -o "MZ-BUNDLE [0-9a-f?]*" e2e/log-3.txt | tail -1 | cut -d' ' -f2)
fi
echo "after: $NOW (want $WANT)"
# بعد التحديث: التطبيق لازم يكمل يشتغل (ما يرجع للنسخة القديمة)
sleep 20; adb logcat -d > e2e/log-final.txt
grep -E "MZ-|rollback|Rollback|reset" e2e/log-final.txt | tail -20
if [ "$FIRST" != "$WANT" ] && [ "$NOW" = "$WANT" ]; then echo "✅ التحديث التلقائي اشتغل"; exit 0; fi
echo "❌ التحديث ما انطبق"; exit 1
