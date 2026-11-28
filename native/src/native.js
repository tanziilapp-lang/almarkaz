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
  var Upd = window.capacitorCapacitorUpdater && window.capacitorCapacitorUpdater.CapacitorUpdater;
  var Http = window.capacitorExports && window.capacitorExports.CapacitorHttp;
  /* التحديث التلقائي: كل ما ينرفع إصدار جديد، GitHub Actions ينشر حزمة ملفات التطبيق هنا */
  var OTA = 'https://github.com/tanziilapp-lang/almarkaz/releases/download/ota/';
  var OTA_API = 'https://api.github.com/repos/tanziilapp-lang/almarkaz/releases/tags/ota';
  var BUNDLE = window.MZ_BUNDLE || {};
  console.log('MZ-BUNDLE ' + (BUNDLE.hash || '?'));

  /* يقرا ملف وصف التحديث (ota.json) — بطلب أصلي (بدون قيود المتصفح)، وإذا فشل من واجهة GitHub */
  async function otaManifest() {
    try {
      var r = await Http.get({ url: OTA + 'ota.json?t=' + Date.now(), responseType: 'text', headers: { 'Cache-Control': 'no-cache' } });
      if (r && r.status === 200) { var d = typeof r.data === 'string' ? JSON.parse(r.data) : r.data; if (d && d.hash) return d; }
    } catch (e) { console.warn('ota manifest (native)', e && e.message); }
    try {
      var a = await fetch(OTA_API, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
      if (a.ok) { var j = await a.json(); var b = JSON.parse(j.body || '{}'); if (b && b.hash) return b; }
    } catch (e) { console.warn('ota manifest (api)', e && e.message); }
    return null;
  }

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
    /* التطبيق اشتغل تمام — نخبر نظام التحديث حتى ما يرجع للنسخة السابقة */
    ready: function () {
      Splash.hide({ fadeOutDuration: 250 }).catch(function () { });
      if (Upd) Upd.notifyAppReady().catch(function () { });
    },
    bundle: BUNDLE,
    /* يفحص وينزّل التحديث بالخلفية. النتيجة:
       same = محدّث | ready = نزل وراح يشتغل من ترجع للتطبيق | shell = يحتاج تطبيق أحدث (إضافات أصلية جديدة) */
    ota: async function (force) {
      if (!Upd) return { status: 'off' };
      try {
        var last = +localStorage.getItem('mz-ota-check') || 0;
        if (!force && Date.now() - last < 20 * 60e3) return { status: 'skip' };
        localStorage.setItem('mz-ota-check', String(Date.now()));
      } catch (e) { }
      if (N._otaBusy) return { status: 'busy' };
      N._otaBusy = true;
      try {
        var m = await otaManifest();
        if (!m || !m.hash || !m.file || !m.sha256) return { status: 'none' };
        if (m.hash === BUNDLE.hash) return { status: 'same' };
        var miss = (m.plugins || []).filter(function (p) { return !C.isPluginAvailable(p); });
        if (miss.length) return { status: 'shell', missing: miss, version: m.version };
        var ver = m.version || m.hash;
        var list = ((await Upd.list()) || {}).bundles || [];
        var b = list.find(function (x) { return x.version === ver && x.status !== 'error'; });
        if (!b) b = await Upd.download({ url: OTA + m.file, version: ver, checksum: String(m.sha256 || '').toLowerCase() });
        await Upd.next({ id: b.id });
        var res = { status: 'ready', id: b.id, version: ver, notes: m.notes || '' };
        console.log('MZ-OTA ' + JSON.stringify(res));
        return res;
      } catch (e) {
        console.warn('MZ-OTA error', e && e.message);
        return { status: 'error', error: String(e && e.message || e) };
      } finally { N._otaBusy = false; }
    },
    /* تشغيل التحديث هسه بدل انتظار الرجوع للتطبيق */
    otaApply: function (id) { return Upd.set({ id: id }); },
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
