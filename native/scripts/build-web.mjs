// ينسخ ملفات التطبيق من جذر المستودع إلى native/www حتى تنبني داخل تطبيق أندرويد وآيفون.
// كل الملفات تصير داخل التطبيق نفسه، فيشتغل بدون إنترنت تماماً.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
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
];
const tags = [];
for (const [src, out] of libs) {
  const p = join(nm, src);
  if (!existsSync(p)) throw new Error('missing ' + src);
  cpSync(p, join(www, 'cap', out));
  tags.push(`<script src="cap/${out}"></script>`);
  if (out === 'synapse.js') tags.push('<script>window.synapse = window.synapse || window.outsystemsSynapse;</script>');
}
cpSync(join(here, '..', 'src', 'native.js'), join(www, 'cap', 'native.js'));
// قناة التوزيع: github (APK من صفحة Releases — يتحقق من التحديثات) أو play (من المتجر) — يكتبها GitHub Actions
writeFileSync(join(www, 'cap', 'channel.js'), `window.MZ_CHANNEL = ${JSON.stringify(process.env.MZ_CHANNEL || 'dev')};\n`);
tags.splice(tags.length - 1, 0, '<script src="cap/channel.js"></script>');
tags.push('<script src="cap/native.js"></script>');

let html = readFileSync(join(root, 'index.html'), 'utf8');
const i = html.indexOf('<head>');
if (i < 0) throw new Error('no <head>');
html = html.slice(0, i + 6) + '\n' + tags.join('\n') + '\n' + html.slice(i + 6);
// لا حاجة لعامل الخدمة داخل التطبيق الأصلي
html = html.replace(/<link rel="manifest"[^>]*>/, '');
writeFileSync(join(www, 'index.html'), html);
console.log('www ready:', tags.length, 'scripts injected');
