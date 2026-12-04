const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html','utf8');
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
test('inline scripts and worker parse',()=>{for(const script of scripts) new vm.Script(script); new vm.Script(fs.readFileSync('service-worker.js','utf8'));});
const context = vm.createContext({internProfile:{regAmIn:'08:00',regAmOut:'12:00',regPmIn:'13:00',regPmOut:'17:00'}});
for(const name of ['timeToMinutes','validateAttendanceTimes','calculateDailyStats','validImportDate']){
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
