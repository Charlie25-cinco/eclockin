const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync('scripts/native-notifications.js','utf8');
function setup(settings={},logs={}){
 const now=new Date(2026,11,7,7,0);
 const pending=[],cancelled=[];
 const storage=new Map([['eclockin-native-reminders-v2',JSON.stringify(settings)]]);
 const plugin={checkPermissions:async()=>({display:'granted'}),createChannel:async()=>{},getPending:async()=>({notifications:pending.slice()}),schedule:async({notifications})=>pending.push(...notifications),cancel:async({notifications})=>{for(const n of notifications){cancelled.push(n.id);const i=pending.findIndex(p=>p.id===n.id);if(i>=0)pending.splice(i,1);}},removeAllDeliveredNotifications:async()=>{}};
 const c=vm.createContext({Date,console,window:{Capacitor:{isNativePlatform:()=>true,Plugins:{LocalNotifications:plugin}}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},document:{getElementById:()=>null},getTodayISO:()=> '2026-12-07',attendanceLogs:logs,internProfile:{targetHours:486},calculateDailyStats:()=>({renderedMinutes:0}),forecastCompletion:()=>null,productivity:{exceptions:{}},scheduleForDate:d=>d==='2026-12-07'?{amIn:'08:00'}:null,timeToMinutes:v=>v==='08:00'?480:null,noticeState:{sent:[],dismissed:[]},ACTIVE_PROFILE_ID:'test'});
 vm.runInContext(source,c);
 const plan=()=>c.nativeReminderPlan(now);
 return {c,plan,pending,cancelled,storage,plugin};
}
test('default stages occur at 7:50, 8:00 and 8:10',()=>{
 const {plan}=setup();
 assert.deepEqual(Array.from(plan(),n=>n.schedule.at.getHours()*60+n.schedule.at.getMinutes()),[470,480,490]);
 assert.equal(new Set(Array.from(plan(),n=>n.id)).size,3);
 assert.match(plan()[2].channelId,/-alarm-/);
});
test('recorded punch cancels every stage from desired plan',()=>{
 assert.equal(setup({}, {'2026-12-07':{amIn:'07:55'}}).plan().length,0);
});
test('advance receipt does not suppress later stages',()=>{
 const {c,plan}=setup();c.noticeState.sent.push('2026-12-07-amIn-before');
 assert.equal(plan().length,2);
});
test('independent intervals and silent channel',()=>{
 const {plan}=setup({before:5,after:15,exact:false,sound:'silent',vibration:false});
 assert.deepEqual(Array.from(plan(),n=>n.schedule.at.getHours()*60+n.schedule.at.getMinutes()),[475,495]);
 assert.ok(plan().every(n=>n.channelId.endsWith('-silent-quiet')));
});
test('disabled alerts cancel pending native notifications',async()=>{
 const {c,pending,cancelled,plan}=setup({enabled:false});
 pending.push({id:100000001});
 assert.equal(plan().length,0);
 await c.syncNativeReminders();
 assert.equal(pending.length,0);assert.equal(cancelled.length,1);
});

test('permission request runs once, including concurrent startup calls',async()=>{
 const {c,storage}=setup();let requests=0;
 const plugin={checkPermissions:async()=>({display:'prompt'}),requestPermissions:async()=>{requests++;return {display:'denied'};}};
 await Promise.all([c.requestNativeNoticePermissionOnce(plugin),c.requestNativeNoticePermissionOnce(plugin)]);
 await c.requestNativeNoticePermissionOnce(plugin);
 assert.equal(requests,1);assert.equal(storage.get('eclockin-notification-permission-asked-v1'),'1');
});
test('existing permission is not requested again',async()=>{
 const {c}=setup();let requests=0;
 await c.requestNativeNoticePermissionOnce({checkPermissions:async()=>({display:'granted'}),requestPermissions:async()=>{requests++;}});
 assert.equal(requests,0);
});
test('committed seasonal theme changes future reminder icons and IDs',()=>{
 const {c,plan}=setup();c.resolveStartupSeason=mode=>mode;c.seasonMode='christmas';
 const first=plan();assert.ok(first.every(n=>n.smallIcon==='ic_stat_season_christmas'));
 c.seasonMode='rainy';const second=plan();assert.ok(second.every(n=>n.smallIcon==='ic_stat_season_rainy'));
 assert.notEqual(first[0].id,second[0].id);
 c.seasonMode='invalid';assert.equal(c.nativeSeasonSmallIcon(),'ic_stat_season_default');
});
