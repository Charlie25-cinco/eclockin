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
                if(typeof nativeNoticeStarted!=='undefined'&&nativeNoticeStarted)syncNativeReminders();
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
injectNative('<!-- Transfer / Sync Data Across Devices -->', "<details id=\"settings-notification-section\" class=\"season-settings notice-settings\"><summary class=\"notice-settings-summary\"><span class=\"notice-settings-heading\"><strong>Notifications &amp; alarms</strong><small>Attendance reminders on your device</small></span><span class=\"notice-chevron\" aria-hidden=\"true\">⌄</span></summary><div class=\"notice-settings-body\"><div class=\"notice-setting-group\"><label class=\"notice-setting-row\" for=\"native-alert-enabled\"><span><strong>Device alerts</strong><small>Receive Android system reminders.</small></span><span class=\"notice-switch\"><input id=\"native-alert-enabled\" type=\"checkbox\" role=\"switch\" onchange=\"changeNativeNoticeSettings()\"><span class=\"notice-track\" aria-hidden=\"true\"></span></span></label><p id=\"notification-status\" class=\"audit-caption\" role=\"status\"></p><p id=\"native-alert-permission-help\" class=\"audit-caption\" hidden>To grant permission manually, open Android Settings → Apps → eClockIn → Notifications.</p></div><div class=\"notice-setting-group\"><h4>Reminder timing</h4><label class=\"notice-setting-row\"><span><strong>Advance reminder</strong><small>Before the scheduled punch</small></span><select id=\"native-alert-before\" onchange=\"changeNativeNoticeSettings()\"><option value=\"0\">Off</option><option value=\"5\">5 minutes</option><option value=\"10\">10 minutes</option><option value=\"15\">15 minutes</option><option value=\"30\">30 minutes</option></select></label><label class=\"notice-setting-row\" for=\"native-alert-exact\"><span><strong>At scheduled time</strong><small>Notify at the configured punch time.</small></span><span class=\"notice-switch\"><input id=\"native-alert-exact\" type=\"checkbox\" role=\"switch\" onchange=\"changeNativeNoticeSettings()\"><span class=\"notice-track\" aria-hidden=\"true\"></span></span></label><label class=\"notice-setting-row\"><span><strong>Follow-up alarm</strong><small>After the scheduled time, if unrecorded</small></span><select id=\"native-alert-after\" onchange=\"changeNativeNoticeSettings()\"><option value=\"0\">Off</option><option value=\"5\">5 minutes</option><option value=\"10\">10 minutes</option><option value=\"15\">15 minutes</option><option value=\"30\">30 minutes</option></select></label></div><div class=\"notice-setting-group\"><h4>Sound &amp; vibration</h4><label class=\"notice-setting-row notice-mode-row\"><span><strong>Reminder mode</strong><small>Sound behavior at the scheduled time</small></span><select id=\"native-alert-mode\" onchange=\"changeNativeNoticeSettings()\"><option value=\"notification\">Standard notification</option><option value=\"alarm\">Alarm tone</option><option value=\"both\">Notification + alarm tone</option></select></label><label class=\"notice-setting-row\"><span><strong>Sound</strong><small>Choose the reminder tone</small></span><select id=\"native-alert-sound\" onchange=\"changeNativeNoticeSettings()\"><option value=\"default\">Default</option><option value=\"alarm\">Alarm tone</option><option value=\"silent\">Silent</option></select></label><label class=\"notice-setting-row\" for=\"native-alert-vibration\"><span><strong>Vibration</strong><small>Vibrate with system reminders.</small></span><span class=\"notice-switch\"><input id=\"native-alert-vibration\" type=\"checkbox\" role=\"switch\" onchange=\"changeNativeNoticeSettings()\"><span class=\"notice-track\" aria-hidden=\"true\"></span></span></label></div><p class=\"audit-caption\">Changes apply immediately. Android volume, permission and battery settings may affect delivery. Alarm tones are finite notification sounds.</p></div></details><!-- Transfer / Sync Data Across Devices -->");
injectNative('</head>', "<style>\n.notice-settings{padding:0;overflow:hidden;display:block}.notice-settings-summary{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px;cursor:pointer;list-style:none}.notice-settings-summary::-webkit-details-marker{display:none}.notice-settings-heading{display:grid;gap:3px}.notice-settings-heading strong{font-size:14px}.notice-settings-heading small,.notice-setting-row small{font-size:11px;line-height:1.45;color:#475569;font-weight:400}.notice-chevron{font-size:22px;line-height:1;transition:transform .15s}.notice-settings[open] .notice-chevron{transform:rotate(180deg)}.notice-settings-body{display:grid;gap:12px;padding:0 12px 14px}.notice-setting-group{border:1px solid #cbd5e1;border-radius:12px;padding:12px;background:#f8fafc;display:grid;gap:6px}.notice-setting-group h4{font-size:11px;text-transform:uppercase;letter-spacing:.05em;margin:0 0 4px;color:var(--season-accent,#2563eb)}.notice-setting-row{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:50px;padding:8px 0}.notice-setting-row+.notice-setting-row{border-top:1px solid #cbd5e1}.notice-setting-row>span:first-child{display:grid;gap:3px;min-width:0;flex:1}.notice-setting-row strong{font-size:13px;font-weight:700}.notice-setting-row select{width:auto;max-width:48%;min-height:44px;padding:8px;border:1px solid #94a3b8;border-radius:9px;background:#fff;color:#0f172a;font-size:12px}.notice-mode-row{flex-wrap:wrap}.notice-mode-row select{width:100%;max-width:none}.notice-switch{position:relative;width:48px;height:44px;display:grid;place-items:center;flex-shrink:0}.notice-switch input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;margin:0;z-index:1}.notice-track{display:block;width:44px;height:26px;background:#64748b;border-radius:99px;position:relative}.notice-track:after{content:\"\";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:white;transition:transform .15s}.notice-switch input:checked+.notice-track{background:var(--season-accent,#047857)}.notice-switch input:checked+.notice-track:after{transform:translateX(18px)}.notice-switch input:focus-visible+.notice-track{outline:2px solid var(--season-accent,#2563eb);outline-offset:3px}.notice-switch input:disabled+.notice-track,.notice-setting-row select:disabled{opacity:.5}.notice-setting-group p{margin:0}.notice-settings [hidden]{display:none!important}html[data-theme=dark] .notice-setting-group{background:#1e293b;border-color:#475569}html[data-theme=dark] .notice-setting-row+ .notice-setting-row{border-color:#475569}html[data-theme=dark] .notice-setting-row select{background:#0f172a;color:#f1f5f9;border-color:#64748b}html[data-theme=dark] .notice-settings-heading small,html[data-theme=dark] .notice-setting-row small{color:#cbd5e1}html[data-theme=dark] .notice-setting-group h4{color:var(--season-accent,#93c5fd)}@media(prefers-reduced-motion:reduce){.notice-track:after,.notice-chevron{transition:none}}\n</style></head>");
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
