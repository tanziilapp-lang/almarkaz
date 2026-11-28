/* جسر الميزات الأصلية — يشتغل فقط داخل تطبيق أندرويد/آيفون (Capacitor).
   التطبيق نفسه يسأل عن window.MZNative، وإذا موجود يستخدم الميزات الأصلية بدل ميزات المتصفح. */
(function () {
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  var LN = window.capacitorLocalNotifications.LocalNotifications;
  var Share = window.capacitorShare.Share;
  var FS = window.capacitorFilesystemPluginCapacitor.Filesystem;
  var Haptics = window.capacitorHaptics.Haptics;
  var StatusBar = window.capacitorStatusBar.StatusBar;
  var Splash = window.capacitorSplashScreen.SplashScreen;
  var AppP = window.capacitorApp.App;
  var Bio = window.capacitorCapacitorBiometric.NativeBiometric;

  function toBase64(blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(String(r.result).split(',')[1] || ''); };
      r.onerror = function () { rej(r.error); };
      r.readAsDataURL(blob);
    });
  }
  function safeName(n) { return String(n || 'file').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 120); }

  var N = window.MZNative = {
    platform: C.getPlatform(),
    /* اهتزاز خفيف حقيقي بدل navigator.vibrate (ما يشتغل بالآيفون) */
    haptic: function (p) {
      var ms = Array.isArray(p) ? Math.max.apply(null, p) : (+p || 8);
      Haptics.impact({ style: ms >= 18 ? 'MEDIUM' : 'LIGHT' }).catch(function () { });
    },
    /* حفظ أو مشاركة ملف عبر قائمة المشاركة الأصلية (واتساب، الملفات، Drive…) */
    shareFile: async function (blob, name, opts) {
      opts = opts || {};
      var data = await toBase64(blob);
      var w = await FS.writeFile({ path: safeName(name), data: data, directory: 'CACHE' });
      await Share.share({ title: opts.title || name, text: opts.text || undefined, files: [w.uri], dialogTitle: opts.dialogTitle || 'حفظ أو مشاركة' });
      return true;
    },
    shareText: function (text, title) { return Share.share({ title: title, text: text, dialogTitle: title || 'مشاركة' }); },
    /* البصمة / Face ID */
    bioType: async function () {
      try { var r = await Bio.isAvailable({ useFallback: false }); return r && r.isAvailable ? (r.biometryType || 1) : 0; } catch (e) { return 0; }
    },
    bioName: function (t) { return N.platform === 'ios' ? (t === 2 ? 'Face ID' : 'Touch ID') : 'البصمة'; },
    bioVerify: async function (reason) {
      try {
        await Bio.verifyIdentity({ reason: reason || 'افتح المركز المالي', title: 'فتح المركز المالي', subtitle: '', description: reason || '', negativeButtonText: 'استخدام الرمز', useFallback: false, maxAttempts: 3 });
        return true;
      } catch (e) { return false; }
    },
    /* تنبيهات حقيقية مجدولة على الجهاز — توصل حتى لو التطبيق مسكّر وبدون إنترنت */
    notifyPermission: async function (ask) {
      try {
        var s = await LN.checkPermissions();
        if (s.display !== 'granted' && ask) s = await LN.requestPermissions();
        return s.display === 'granted';
      } catch (e) { return false; }
    },
    schedule: async function (list) {
      try {
        var pend = await LN.getPending();
        if (pend.notifications.length) await LN.cancel({ notifications: pend.notifications.map(function (n) { return { id: n.id }; }) });
        if (!list.length) return;
        await LN.schedule({ notifications: list.slice(0, 60).map(function (n) {
          return { id: n.id, title: n.title, body: n.body, schedule: { at: new Date(n.at), allowWhileIdle: true }, extra: { url: n.url || '#feat-due' }, smallIcon: 'ic_stat_notify', iconColor: '#1FB5A6' };
        }) });
      } catch (e) { console.warn('schedule', e); }
    },
    statusBar: function (dark) {
      StatusBar.setStyle({ style: dark ? 'DARK' : 'LIGHT' }).catch(function () { });
    },
    ready: function () { Splash.hide({ fadeOutDuration: 250 }).catch(function () { }); },
    channel: window.MZ_CHANNEL || 'dev',
    appInfo: function () { return AppP.getInfo(); },
    /* يفتح رابط خارجي بمتصفح الهاتف (مثل تحميل ملف التحديث) */
    openExternal: function (url) { location.href = url; },
  };

  /* الضغط على التنبيه يفتح صفحة المواعيد */
  LN.addListener('localNotificationActionPerformed', function (e) {
    var u = e && e.notification && e.notification.extra && e.notification.extra.url;
    if (u) location.hash = u.replace(/^.*#/, '#');
  });

  /* زر الرجوع بأندرويد: يسكّر النافذة المفتوحة، أو يرجع صفحة، أو يطلع من التطبيق */
  AppP.addListener('backButton', function () {
    var M = window.__MZ;
    var x = document.querySelector('.story [data-x], .viewer [data-v="x"]');
    if (x) { x.click(); return; }
    var ov = document.querySelector('.radial-ov'); if (ov) { ov.click(); return; }
    if (M && M.UI && M.UI.stack.length) { M.UI.stack[M.UI.stack.length - 1].close(); return; }
    var h = location.hash.replace('#', '');
    if (h && h !== 'home') { history.back(); return; }
    AppP.exitApp();
  });
})();
