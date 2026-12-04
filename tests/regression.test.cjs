const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html','utf8');
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
test('inline scripts and worker parse',()=>{for(const script of scripts) new vm.Script(script); new vm.Script(fs.readFileSync('service-worker.js','utf8'));});
const context = vm.createContext({internProfile:{regAmIn:'08:00',regAmOut:'12:00',regPmIn:'13:00',regPmOut:'17:00'}});
for(const name of ['timeToMinutes','validateAttendanceTimes','calculateDailyStats','validImportDate','regularPlan','planMinutes','forecastCompletion']){
 const start=html.indexOf('        function '+name+'(');
 const end=html.indexOf('\n        }',start);
 assert.ok(start>=0 && end>start,name);
 vm.runInContext(html.slice(start,end+10),context);
}
test('valid and invalid times',()=>{assert.equal(context.timeToMinutes('23:59'),1439);assert.equal(context.timeToMinutes('24:00'),null);assert.equal(context.timeToMinutes('08:60'),null);});
test('attendance ordering and incomplete entries',()=>{assert.equal(context.validateAttendanceTimes({amIn:'08:00'}),null);assert.ok(context.validateAttendanceTimes({amIn:'08:00',amOut:'07:00'}));assert.ok(context.validateAttendanceTimes({pmIn:'13:00',pmOut:'13:00'}));});
test('credited hours clipped to schedule',()=>{assert.equal(context.calculateDailyStats({amIn:'07:00',amOut:'12:00',pmIn:'13:00',pmOut:'18:00'}).renderedMinutes,480);assert.equal(context.calculateDailyStats({amIn:'09:00',amOut:'12:00'}).renderedMinutes,180);});
test('calendar dates',()=>{assert.equal(context.validImportDate('2024-02-29'),true);assert.equal(context.validImportDate('2025-02-29'),false);});
test('manifest assets exist',()=>{const m=JSON.parse(fs.readFileSync('manifest.webmanifest'));for(const icon of m.icons) assert.ok(fs.existsSync(icon.src));assert.ok(html.includes('href="./manifest.webmanifest"'));});

test('forecast skips exceptions and nonworking days',()=>{const p={amIn:'08:00',amOut:'12:00',pmIn:'',pmOut:''};const result=context.forecastCompletion('2026-12-04',480,d=>[0,6].includes(new Date(d+'T00:00:00Z').getUTCDay())?null:p,{'2026-12-04':{kind:'Holiday'}});assert.equal(result.date,'2026-12-08');assert.equal(result.days,2);});

test('report date ranges use Monday through Sunday and calendar month',()=>{const start=html.indexOf('        function reportBounds(');const end=html.indexOf('\n        }',start);vm.runInContext(html.slice(start,end+10),context);const week=context.reportBounds('2026-12-04','week');assert.equal(week.start,'2026-11-30');assert.equal(week.end,'2026-12-06');const month=context.reportBounds('2024-02-15','month');assert.equal(month.end,'2024-02-29');});

test('profile keys preserve legacy default and isolate alternate workspaces',()=>{const start=html.indexOf('        function profileStorageKey(');const end=html.indexOf('\n        }',start);vm.runInContext(html.slice(start,end+10),context);for(const key of ['ojt_lgu_profile_v2','ojt_lgu_logs_v2','eclockin-productivity-v1','eclockin-recovery-history','eclockin-pre-import-backup']){assert.equal(context.profileStorageKey(key,'default'),key);assert.notEqual(context.profileStorageKey(key,'p-one'),key);assert.notEqual(context.profileStorageKey(key,'p-one'),context.profileStorageKey(key,'p-two'));}});

test('responsive dashboard and settings navigation targets exist',()=>{for(const id of ['dashboard-step-1','dashboard-step-2','dashboard-step-3','header-actions','header-menu-toggle','profile-modal','settings-modal','profile-open','settings-open'])assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,id);assert.ok(html.includes('onsubmit="saveSettings(event)"'));assert.ok(html.includes('onsubmit="saveProfile(event)"'));});

test('startup skeleton and sticky mobile navigation are wired',()=>{assert.ok(html.includes('id="startup-skeleton"'));assert.ok(html.includes("classList.remove('app-loading')"));assert.ok(html.includes('style-readiness-probe'));assert.ok(html.includes('finishStartup()'));assert.ok(html.includes('var(--app-header-height,88px) + 10px'));assert.ok(html.includes('new ResizeObserver(syncStickyHeader)'));assert.ok(html.includes('#dashboard-switch{position:sticky'));assert.ok(html.includes('prefers-reduced-motion:reduce'));});

test('course-neutral defaults and readable header subtitle',()=>{assert.ok(html.includes('OJT &amp; Internship Timekeeping'));assert.ok(html.includes('class="app-subtitle"'));assert.ok(html.includes("course: ''"));assert.ok(html.includes('Host Organization / Institution'));assert.ok(!html.includes('Provided IT technical & network support'));});

test('greeting time boundaries and optional supervisor title',()=>{const start=html.indexOf('        function greetingForHour(');const end=html.indexOf('\n        }',start);vm.runInContext(html.slice(start,end+10),context);assert.equal(context.greetingForHour(0),'Good morning!');assert.equal(context.greetingForHour(11),'Good morning!');assert.equal(context.greetingForHour(12),'Good afternoon!');assert.equal(context.greetingForHour(17),'Good afternoon!');assert.equal(context.greetingForHour(18),'Good evening!');assert.ok(html.includes('Title (Optional)'));assert.ok(html.includes("badge.textContent = 'Online'"));assert.ok(html.includes("badge.textContent = 'Offline'"));});


test('schedule and calendar exceptions use separate modal entry points',()=>{for(const id of ['schedule-dialog','exceptions-dialog','schedule-open','exceptions-open','p2-week','p2-exceptions'])assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,id);assert.ok(html.includes("openPlanner(event,'schedule')"));assert.ok(html.includes("openPlanner(event,'exceptions')"));assert.ok(!html.includes('id="planner-tabs"'));});

test('DTR controls remain unique and responsive preview preserves export layout',()=>{for(const id of ['dtr-month-picker','dtr-copies-select','dtr-paper-select','dtr-back-select','dtr-remember','dtr-options','dtr-paper-stage','print-area','dtr-zoom'])assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,id);assert.ok(html.includes('function fitDtrPreview()'));assert.ok(html.includes('transform:none!important;width:100%!important'));assert.ok(html.includes('layout(buildBackSlipHTML(ym,backMode))'));});

test('About and User Manual are separate local help dialogs',()=>{for(const id of ['about-open','manual-open','about-modal','manual-modal'])assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,id);assert.ok(html.includes('Charlie Cinco'));assert.ok(html.includes('mailto:cincocharlie25@gmail.com'));assert.ok(!html.includes('Use the repository to report issues or suggest improvements.'));assert.ok(html.includes('function openHelpModal('));assert.ok(html.includes('id="sound-toggle-btn" class="sound-switch"'));});

test('notification center and device alert navigation exist',()=>{for(const id of ['notification-open','notification-modal','notification-count','notification-list'])assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,id);assert.ok(html.includes('Notification.requestPermission()'));assert.ok(html.includes('registration.showNotification'));assert.ok(fs.readFileSync('service-worker.js','utf8').includes('notificationclick'));});

test('notification rows are actionable and route to relevant destinations',()=>{assert.ok(html.includes("row.className='notice-row notice-action'"));assert.ok(html.includes("row.addEventListener('click',event=>selectNotification(n,event))"));for(const destination of ['dtr','backup','logbook','punch'])assert.ok(html.includes("destination:'"+destination+"'"));assert.ok(html.includes('id="settings-backup-section"'));});

test('notification deletion uses persistent dismissals and confirmation',()=>{for(const id of ['notice-select-toggle','notice-delete-all','notice-delete-selected','notice-selection-bar'])assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,id);assert.ok(html.includes('collectNotices().filter(n=>!noticeState.dismissed.includes(n.id))'));assert.ok(html.includes("await confirmInApp(all?'Delete all notifications?'"));});

test('release version matches README and in-app manual',()=>{assert.ok(html.includes('id="about-app-version"><strong>Version 1.5.0 Beta</strong>'));assert.ok(html.includes('Version 1.5.0 Beta · Select a topic'));assert.ok(fs.readFileSync('README.md','utf8').includes('Version 1.5.0'));assert.ok(html.includes('9. Notifications and reminders'));});

test('beta version is displayed in header and release notes are dismissible notifications',()=>{assert.ok(html.includes('id="app-version-label" class="app-version-label">v1.5.0 Beta'));assert.ok(html.includes("id:'release-1.5.0-beta',destination:'release'"));assert.ok(html.includes("if(notice.destination==='release'){openHelpModal('whats-new',event);return;}"));assert.ok(!html.includes('<h4>What is new in 1.4.0</h4>'));});

test('What’s New has a dedicated menu button and offline release notes dialog',()=>{for(const id of ['whats-new-open','whats-new-modal','whats-new-title'])assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,id);assert.ok(html.includes("['about','manual','whats-new'].includes(id)"));assert.ok(html.includes("release:'View release notes'"));});

test('seasonal calendar precedence and boundaries',()=>{const start=html.indexOf('        function automaticPhilippineTheme(');const end=html.indexOf('\n        }',start);vm.runInContext(html.slice(start,end+10),context);for(const [m,d,expected] of [[1,6,'christmas'],[1,7,'dry'],[5,31,'dry'],[6,1,'rainy'],[8,31,'rainy'],[9,1,'christmas'],[10,24,'christmas'],[10,25,'halloween'],[11,2,'halloween'],[11,3,'christmas'],[12,25,'christmas']])assert.equal(context.automaticPhilippineTheme(m,d),expected);});
test('seasonal assets available offline and settings unique',()=>{const worker=fs.readFileSync('service-worker.js','utf8');for(const theme of ['christmas','halloween','dry','rainy']){const p='icons/theme-'+theme+'.svg';assert.ok(fs.existsSync(p));assert.ok(worker.includes(p));}for(const id of ['season-mode','season-effects','app-brand-logo','app-favicon'])assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,id);assert.ok(html.includes("timeZone:'Asia/Manila'"));assert.ok(html.includes('prefers-reduced-motion: reduce'));});

test('particle effects preserve native cursors and avoid dragging',()=>{assert.ok(!html.includes('--season-cursor'));assert.ok(html.includes('function emitSeasonParticles('));assert.ok(html.includes('for(let i=0;i<12;i++)'));assert.ok(html.includes('Math.hypot(event.clientX-origin.x,event.clientY-origin.y)>10'));assert.ok(html.includes('Click and tap particle effects'));assert.ok(html.includes('pointer-events:none;width:0;height:0'));});

test('seasonal decorations and manifests preserve app identity',()=>{const base=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));for(const k of ['christmas','halloween','dry','rainy']){const m=JSON.parse(fs.readFileSync('manifest-'+k+'.webmanifest','utf8'));for(const field of ['id','start_url','scope'])assert.equal(m[field],base[field]);for(const icon of m.icons)assert.ok(fs.existsSync(icon.src));for(const type of ['pattern','ornament'])assert.ok(fs.existsSync('icons/'+type+'-'+k+'.svg'));}assert.ok(html.includes("document.getElementById('app-manifest').href"));assert.ok(html.includes('--season-pattern'));});

test('seasonal decorations use varied motifs, clean headers and decorative trim',()=>{const worker=fs.readFileSync('service-worker.js','utf8');for(const theme of ['christmas','halloween','dry','rainy']){for(const path of ['icons/trim-'+theme+'.svg',...[1,2,3].map(i=>'icons/ornament-'+theme+'-'+i+'.svg')]){assert.ok(fs.existsSync(path));assert.ok(worker.includes(path));}}assert.ok(html.includes('background-image:none!important;border-bottom:0!important'));assert.ok(html.includes('left:-8px;right:auto;top:-9px'));assert.ok(html.includes('left:-5px;right:auto;top:-9px'));assert.ok(html.includes('var(--season-trim) repeat-x'));});
