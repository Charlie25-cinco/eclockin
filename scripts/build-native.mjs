import { cp, mkdir, readFile, writeFile, readdir, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
await rm('dist',{recursive:true,force:true});
await mkdir('dist',{recursive:true});
for(const file of await readdir('.')) if(file.endsWith('.webmanifest')||['icon.svg','service-worker.js'].includes(file)) await cp(file,'dist/'+file);
await cp('icons','dist/icons',{recursive:true});
let html=await readFile('index.html','utf8');
await mkdir('dist/vendor',{recursive:true});
await writeFile('dist/vendor/input.css','@tailwind base;\n@tailwind components;\n@tailwind utilities;\n');
execFileSync(process.execPath,['node_modules/tailwindcss/lib/cli.js','-i','dist/vendor/input.css','-o','dist/vendor/tailwind.css','--content','index.html','--minify'],{stdio:'inherit'});
html=html.replace(/<script src="https:\/\/cdn\.tailwindcss\.com"[^>]*><\/script>/,'<link rel="stylesheet" href="./vendor/tailwind.css">');
await cp('node_modules/lucide/dist/umd/lucide.min.js','dist/vendor/lucide.js');
html=html.replace('https://unpkg.com/lucide@latest','./vendor/lucide.js');
html=html.replace('function setupPWA() {','function setupPWA() { if(window.Capacitor?.isNativePlatform?.()) return;');
html=html.replace('</head>','<script src="./vendor/ionic/ionic.js" nomodule></script><script type="module" src="./vendor/ionic/ionic.esm.js"></script></head>');
await cp('node_modules/@ionic/core/dist/ionic','dist/vendor/ionic',{recursive:true});
// Only the committed theme controls the native launcher icon, never the preview.
html=html.replace("const next=resolveStartupSeason(seasonMode);","const next=resolveStartupSeason(seasonMode); syncNativeSeasonIcon(next);");
html=html.replace("function refreshSeasonTheme(){",`let nativeIconApplied='',nativeIconQueue=Promise.resolve();
        function syncNativeSeasonIcon(theme){
            if(!window.Capacitor?.isNativePlatform?.())return;
            nativeIconQueue=nativeIconQueue.then(async()=>{
                if(nativeIconApplied===theme)return;
                const plugin=window.Capacitor.Plugins.SeasonalIcon;
                if(!plugin)return;
                await plugin.setTheme({theme});
                nativeIconApplied=theme;
            }).catch(error=>console.warn('Native launcher icon update failed',error));
        }
        function refreshSeasonTheme(){`);
const nativeNotices=await readFile('scripts/native-notifications.js','utf8');
function injectNative(before,after){
    if(!html.includes(before))throw Error('Missing native integration anchor: '+before);
    html=html.replace(before,()=>after);
}
injectNative('let sendingNotices=new Set();',nativeNotices+'\nlet sendingNotices=new Set();');
injectNative('async function sendDeviceNotice(n){','async function sendDeviceNotice(n){ if(nativeNoticePlugin())return sendNativeNotice(n);');
injectNative('async function enableDeviceNotifications(){','async function enableDeviceNotifications(){ if(nativeNoticePlugin())return enableNativeNotifications();');
injectNative('function initNotifications(){','function initNotifications(){ initNativeNotifications();');
injectNative('for(const n of currentNotices)sendDeviceNotice(n);','for(const n of currentNotices)sendDeviceNotice(n); syncNativeReminders();');
injectNative("textContent=typeof Notification==='undefined'?", "textContent=nativeNoticePlugin()?nativeNoticeStatus():typeof Notification==='undefined'?");
injectNative('function saveState() {','function saveState() { if(nativeNoticeStarted)queueMicrotask(syncNativeReminders);');
injectNative('function saveProductivity() {','function saveProductivity() { if(nativeNoticeStarted)queueMicrotask(syncNativeReminders);');
injectNative('<button type="button" class="p2-action" onclick="enableDeviceNotifications()">Enable device alerts</button>', '');
injectNative('<p id="notification-status" class="audit-caption"></p>', '');
injectNative('<!-- Transfer / Sync Data Across Devices -->', "<details id=\"settings-notification-section\" class=\"season-settings\"><summary class=\"text-xs font-extrabold cursor-pointer\">Notifications &amp; alarms</summary><div class=\"mt-3 space-y-3\"><div class=\"sound-setting\"><div><strong>Device alerts</strong><p>Receive Android system reminders.</p></div><label class=\"season-effects\"><input type=\"checkbox\" id=\"native-alert-enabled\" onchange=\"changeNativeNoticeSettings()\"> Enabled</label></div><p id=\"notification-status\" class=\"audit-caption\"></p><div class=\"grid gap-2\"><label class=\"p2-field\">Reminder mode<select id=\"native-alert-mode\" onchange=\"changeNativeNoticeSettings()\"><option value=\"notification\">Standard notification</option><option value=\"alarm\">Audible alarm-tone reminder</option><option value=\"both\">Notification with alarm tone</option></select></label><label class=\"p2-field\">Sound<select id=\"native-alert-sound\" onchange=\"changeNativeNoticeSettings()\"><option value=\"default\">Default reminder tone</option><option value=\"alarm\">Alarm tone</option><option value=\"silent\">Silent</option></select></label><label class=\"p2-field\"><input type=\"checkbox\" id=\"native-alert-vibration\" onchange=\"changeNativeNoticeSettings()\"> Vibration</label><label class=\"p2-field\">Advance reminder<select id=\"native-alert-before\" onchange=\"changeNativeNoticeSettings()\"><option value=\"0\">Off</option><option value=\"5\">5 minutes</option><option value=\"10\">10 minutes</option><option value=\"15\">15 minutes</option><option value=\"30\">30 minutes</option></select></label><label class=\"p2-field\"><input type=\"checkbox\" id=\"native-alert-exact\" onchange=\"changeNativeNoticeSettings()\"> Exact-time reminder</label><label class=\"p2-field\">Follow-up alarm if unrecorded<select id=\"native-alert-after\" onchange=\"changeNativeNoticeSettings()\"><option value=\"0\">Off</option><option value=\"5\">5 minutes</option><option value=\"10\">10 minutes</option><option value=\"15\">15 minutes</option><option value=\"30\">30 minutes</option></select></label></div><p class=\"audit-caption\">Changes apply immediately. Alarm tones are notification sounds; delivery depends on Android permissions and battery settings.</p></div></details><!-- Transfer / Sync Data Across Devices -->");
injectNative('Manage appearance, backups and work preferences','Manage appearance, notifications, backups and work preferences');
injectNative('function openSettingsModal(){','function openSettingsModal(){ renderNativeNoticeSettings();const status=document.getElementById("notification-status");if(status)status.textContent=nativeNoticeStatus();');
injectNative('<p class="audit-caption">Reminders are checked while eClockIn is running. Background tabs may be suspended. Scheduled alerts after closing the app require a separate push service.</p>', '');
const parity=await readFile('scripts/native-parity.js','utf8');
html=html.replaceAll("!('geolocation' in navigator)","!nativeLocationAvailable()");
html=html.replaceAll('navigator.geolocation.getCurrentPosition(', 'nativeGetPosition(');
injectNative('let sendingNotices=new Set();',parity+'\nlet sendingNotices=new Set();');
injectNative('if (dist <= maxRadius) {','if (pos.coords.accuracy > maxRadius) { reject("GPS accuracy is insufficient. Try again with precise location."); return; } if (dist <= maxRadius) {');
injectNative('const docHTML = getStandaloneDTRDocumentHTML();\n            const printWin','const docHTML = getStandaloneDTRDocumentHTML();\n            if(window.Capacitor?.isNativePlatform?.())return nativePrint(docHTML,document.getElementById("dtr-paper-select").value);\n            const printWin');
injectNative('if (navigator.onLine) {','if (nativeConnected ?? navigator.onLine) {');
// Replace each generated anchor download with the native document picker, preserving original file bytes and names.
html=html.replace(/(const url\s*=\s*URL\.createObjectURL\(([^\n]+?)\);)([\s\S]*?)(\b(?:a|link)\.download\s*=\s*([^;]+);)([\s\S]*?)(\b(?:a|link)\.click\(\);)/g,(all,decl,blob,mid,assignment,name,tail,click)=>{
    return decl+mid+assignment+tail+'if(window.Capacitor?.isNativePlatform?.()){URL.revokeObjectURL(url);return nativeExport('+blob+','+name+');}'+click;
});
injectNative('function exportFullBackupJSON() {','async function exportFullBackupJSON() {');
injectNative('return nativeExport(blob,`eClockIn_Full_Backup_${getTodayISO()}.json`);','if(!await nativeExport(blob,`eClockIn_Full_Backup_${getTodayISO()}.json`))return; productivity.lastBackup=new Date().toISOString();saveProductivity();renderProductivity();logAppEvent("Backup","Saved JSON backup");return;');
injectNative('function initApp() {','async function initApp() { await restoreNativeSnapshot();');
injectNative('initNotifications();','initNotifications();initNativeParity();');
injectNative('recordAuditChanges();','recordAuditChanges();persistNativeSnapshot();');
const {Script}=await import('node:vm');
for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
    if(!/\bsrc\s*=|type\s*=\s*["']module/.test(match[1]))new Script(match[2],{filename:'generated-inline.js'});
}
await writeFile('dist/index.html',html);
console.log('Native web assets ready in dist/');
