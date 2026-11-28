// ينسخ ملفات التطبيق من جذر المستودع إلى native/www حتى تنبني داخل تطبيق أندرويد وآيفون.
// كل الملفات تصير داخل التطبيق نفسه، فيشتغل بدون إنترنت تماماً.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const nm = join(here, '..', 'node_modules');
const www = join(here, '..', 'www');

rmSync(www, { recursive: true, force: true });
mkdirSync(join(www, 'cap'), { recursive: true });
for (const f of ['icon.svg', 'icon-192.png', 'icon-512.png', 'maskable-512.png', 'manifest.webmanifest']) cpSync(join(root, f), join(www, f));
cpSync(join(root, 'fonts'), join(www, 'fonts'), { recursive: true });

// مكتبات Capacitor كسكربتات عادية (بدون أدوات بناء)
const libs = [
  ['@capacitor/core/dist/capacitor.js', 'capacitor.js'],
  ['@capacitor/synapse/dist/synapse.js', 'synapse.js'],
  ['@capacitor/app/dist/plugin.js', 'app.js'],
  ['@capacitor/haptics/dist/plugin.js', 'haptics.js'],
  ['@capacitor/status-bar/dist/plugin.js', 'status-bar.js'],
  ['@capacitor/splash-screen/dist/plugin.js', 'splash-screen.js'],
  ['@capacitor/share/dist/plugin.js', 'share.js'],
  ['@capacitor/filesystem/dist/plugin.js', 'filesystem.js'],
  ['@capacitor/local-notifications/dist/plugin.js', 'local-notifications.js'],
  ['@capgo/capacitor-native-biometric/dist/plugin.js', 'biometric.js'],
  ['@capgo/capacitor-updater/dist/plugin.js', 'updater.js'],
];
// الإضافات الأصلية اللي يحتاجها هذا الإصدار — حزمة التحديث التلقائي ما تنزل على تطبيق ناقصه وحدة منها
const PLUGINS = ['App', 'Haptics', 'StatusBar', 'SplashScreen', 'Share', 'Filesystem', 'LocalNotifications', 'NativeBiometric', 'CapacitorUpdater'];
const tags = [];
for (const [src, out] of libs) {
  const p = join(nm, src);
  if (!existsSync(p)) throw new Error('missing ' + src);
  cpSync(p, join(www, 'cap', out));
  tags.push(`<script src="cap/${out}"></script>`);
  if (out === 'synapse.js') tags.push('<script>window.synapse = window.synapse || window.outsystemsSynapse;</script>');
}
cpSync(join(here, '..', 'src', 'native.js'), join(www, 'cap', 'native.js'));
tags.push('<script src="cap/channel.js"></script>');
tags.push('<script src="cap/native.js"></script>');

let html = readFileSync(join(root, 'index.html'), 'utf8');
const i = html.indexOf('<head>');
if (i < 0) throw new Error('no <head>');
html = html.slice(0, i + 6) + '\n' + tags.join('\n') + '\n' + html.slice(i + 6);
// لا حاجة لعامل الخدمة داخل التطبيق الأصلي
html = html.replace(/<link rel="manifest"[^>]*>/, '');
// للاختبار فقط: نسخة مختلفة شوية حتى نتأكد إن التحديث التلقائي ينزل عليها
if (process.env.MZ_SALT) html += `\n<!-- test ${process.env.MZ_SALT} -->\n`;
writeFileSync(join(www, 'index.html'), html);

// بصمة محتوى الحزمة (كل الملفات عدا channel.js) — نفسها لنسخة GitHub وPlay وحزمة التحديث التلقائي
function walk(d, out = []) {
  for (const f of readdirSync(d).sort()) { const p = join(d, f); statSync(p).isDirectory() ? walk(p, out) : out.push(p); }
  return out;
}
const h = createHash('sha256');
for (const p of walk(www)) { const rel = relative(www, p).split(sep).join('/'); if (rel === 'cap/channel.js') continue; h.update(rel + '\0'); h.update(readFileSync(p)); h.update('\0'); }
const hash = h.digest('hex').slice(0, 16);

// قناة التوزيع: github (APK من صفحة Releases) أو play (من المتجر) — يكتبها GitHub Actions.
// حزمة التحديث التلقائي (ota) تحافظ على قناة التطبيق المثبّت.
const ch = process.env.MZ_CHANNEL || 'dev';
writeFileSync(join(www, 'cap', 'channel.js'), `(function(){var c=${JSON.stringify(ch)};try{if(c==='ota')c=localStorage.getItem('mz-channel')||'dev';else localStorage.setItem('mz-channel',c);}catch(e){}window.MZ_CHANNEL=c;window.MZ_BUNDLE=${JSON.stringify({ hash, plugins: PLUGINS })};})();\n`);
writeFileSync(join(here, '..', '.ota.json'), JSON.stringify({ hash, plugins: PLUGINS }) + '\n');
console.log('www ready:', tags.length, 'scripts injected, bundle', hash, 'channel', ch);
