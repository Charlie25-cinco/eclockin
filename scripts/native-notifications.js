/* Loaded inside the native build's shared application script. */
let nativeNoticePermission='prompt',nativeNoticeQueue=Promise.resolve(),nativeNoticeSignature='',nativeNoticeStarted=false,nativeNoticeError=false;
const nativeNoticePlugin=()=>window.Capacitor?.isNativePlatform?.()?window.Capacitor.Plugins.LocalNotifications:null;
const nativeNoticeSettingsKey='eclockin-native-reminders-v2';
function readNativeNoticeSettings(){
    try{const p=JSON.parse(localStorage.getItem(nativeNoticeSettingsKey)||'{}');return {enabled:p.enabled!==false,mode:['notification','alarm','both'].includes(p.mode)?p.mode:'notification',sound:['default','alarm','silent'].includes(p.sound)?p.sound:'default',vibration:p.vibration!==false};}
    catch(e){return {enabled:true,mode:'notification',sound:'default',vibration:true};}
}
let nativeNoticeSettings=readNativeNoticeSettings();
function nativeNoticeChannel(punch){
    const p=nativeNoticeSettings;
    const sound=p.sound==='silent'?'silent':p.sound==='alarm'||(punch&&p.mode!=='notification')?'alarm':'default';
    return 'attendance-v2-'+sound+'-'+(p.vibration?'vibrate':'quiet');
}
async function ensureNativeNoticeChannels(plugin){
    const ids=new Set([nativeNoticeChannel(false),nativeNoticeChannel(true)]);
    for(const id of ids){
        const sound=id.includes('-alarm-')?'attendance_alarm.wav':id.includes('-silent-')?'attendance_silent.wav':'attendance_standard.wav';
        await plugin.createChannel({id,name:'eClockIn '+(id.includes('-alarm-')?'alarm tone':id.includes('-silent-')?'silent reminders':'reminders')+(id.endsWith('-vibrate')?' (vibration)':' (no vibration)'),importance:4,visibility:0,sound,vibration:id.endsWith('-vibrate')});
    }
}
function renderNativeNoticeSettings(){
    const p=nativeNoticeSettings,enabled=document.getElementById('native-alert-enabled');
    if(!enabled)return;
    enabled.checked=p.enabled&&nativeNoticePermission==='granted';
    for(const [id,value] of [['native-alert-mode',p.mode],['native-alert-sound',p.sound],['native-alert-vibration',p.vibration]]){
        const el=document.getElementById(id);if(!el)continue;
        if(el.type==='checkbox')el.checked=value;else el.value=value;
        el.disabled=!enabled.checked;
    }
}
async function changeNativeNoticeSettings(){
    const enabled=document.getElementById('native-alert-enabled').checked;
    nativeNoticeSettings={enabled,mode:document.getElementById('native-alert-mode').value,sound:document.getElementById('native-alert-sound').value,vibration:document.getElementById('native-alert-vibration').checked};
    localStorage.setItem(nativeNoticeSettingsKey,JSON.stringify(nativeNoticeSettings));
    nativeNoticeSignature='';
    if(enabled&&nativeNoticePermission!=='granted')await enableNativeNotifications();
    else {await syncNativeReminders();checkNotifications();}
    renderNativeNoticeSettings();
}
function nativeNoticeId(key){
    let hash=2166136261;
    for(const c of key){hash^=c.charCodeAt(0);hash=Math.imul(hash,16777619);}
    return 100000000+(hash>>>0)%1900000000;
}
function nativeNoticeStatus(){
    return !nativeNoticeSettings.enabled?'Device alerts disabled. In-app notifications remain available.':nativeNoticeError?'Native reminder scheduling failed. Reopen the app or enable device alerts again.':nativeNoticePermission==='granted'?'Native device alerts enabled. Attendance reminders are scheduled up to 14 days ahead.':nativeNoticePermission==='denied'?'Device alerts blocked. Allow notifications in Android Settings.':'Enable native device alerts to receive scheduled reminders.';
}
function nativeReminderPlan(now=new Date()){
    const out=[],today=getTodayISO();
    const total=Object.values(attendanceLogs).reduce((sum,l)=>sum+calculateDailyStats(l).renderedMinutes,0);
    const target=(Number(internProfile.targetHours)||486)*60;
    if(total>=target)return out;
    const forecast=forecastCompletion(today,target-total,date=>scheduleForDate(date,true),productivity.exceptions);
    for(let offset=0;offset<14;offset++){
        const day=new Date(now.getFullYear(),now.getMonth(),now.getDate()+offset);
        const date=[day.getFullYear(),String(day.getMonth()+1).padStart(2,'0'),String(day.getDate()).padStart(2,'0')].join('-');
        if(forecast&&date>forecast.date)break;
        const plan=scheduleForDate(date,true);
        if(!plan||productivity.exceptions[date])continue;
        for(const [key,label] of [['amIn','Morning In'],['amOut','Lunch Out'],['pmIn','Afternoon In'],['pmOut','Afternoon Out']]){
            const due=timeToMinutes(plan[key]);
            const noticeId=date+'-'+key;
            if(due===null||attendanceLogs[date]?.[key]||noticeState.dismissed.includes(noticeId)||noticeState.sent.includes(noticeId))continue;
            const at=new Date(day);at.setHours(Math.floor(due/60),due%60,0,0);
            if(at.getTime()<=now.getTime()+1000)continue;
            out.push({id:nativeNoticeId(ACTIVE_PROFILE_ID+'-'+noticeId+'-'+nativeNoticeChannel(true)),title:'eClockIn — '+label+' reminder',body:'Open eClockIn to review your reminder.',schedule:{at,allowWhileIdle:true},channelId:nativeNoticeChannel(true),smallIcon:'ic_stat_eclockin',extra:{managed:true,profile:ACTIVE_PROFILE_ID,noticeId,destination:'punch'}});
        }
    }
    return out;
}
function syncNativeReminders(){
    const plugin=nativeNoticePlugin();if(!plugin)return;
    return nativeNoticeQueue=nativeNoticeQueue.catch(()=>{}).then(async()=>{
        const permission=await plugin.checkPermissions();nativeNoticePermission=permission.display;
        const status=document.getElementById('notification-status');if(status)status.textContent=nativeNoticeStatus();
        renderNativeNoticeSettings();
        if(!nativeNoticeSettings.enabled){
            const pending=(await plugin.getPending()).notifications;if(pending.length)await plugin.cancel({notifications:pending.map(n=>({id:n.id}))});
            await plugin.removeAllDeliveredNotifications();nativeNoticeSignature='';nativeNoticeError=false;return;
        }
        if(permission.display!=='granted'){nativeNoticeSignature='';return;}
        await ensureNativeNoticeChannels(plugin);
        const desired=nativeReminderPlan(),signature=JSON.stringify(desired);
        if(signature===nativeNoticeSignature)return;
        const existing=(await plugin.getPending()).notifications.filter(n=>n.id>=100000000&&n.id<2000000000);
        const byId=new Map(desired.map(n=>[n.id,n]));
        const obsolete=existing.filter(n=>!byId.has(n.id)||new Date(n.schedule?.at).getTime()!==byId.get(n.id).schedule.at.getTime());
        if(obsolete.length)await plugin.cancel({notifications:obsolete.map(n=>({id:n.id}))});
        const retained=new Set(existing.filter(n=>!obsolete.some(o=>o.id===n.id)).map(n=>n.id));
        const added=desired.filter(n=>!retained.has(n.id));
        if(added.length)await plugin.schedule({notifications:added});
        nativeNoticeSignature=signature;nativeNoticeError=false;if(status)status.textContent=nativeNoticeStatus();
    }).catch(e=>{nativeNoticeSignature='';nativeNoticeError=true;const status=document.getElementById('notification-status');if(status)status.textContent=nativeNoticeStatus();console.warn('Native reminder synchronization failed',e);});
}
async function sendNativeNotice(n){
    const plugin=nativeNoticePlugin();if(!plugin||!nativeNoticeSettings.enabled||nativeNoticePermission!=='granted'||noticeState.sent.includes(n.id)||sendingNotices.has(n.id))return;
    if(n.destination==='punch')return; // Scheduled native reminders handle punches without duplicate foreground alerts.
    sendingNotices.add(n.id);
    try{
        await ensureNativeNoticeChannels(plugin);if(!nativeNoticeSettings.enabled)return;
        await plugin.schedule({notifications:[{id:nativeNoticeId(ACTIVE_PROFILE_ID+'-'+n.id),title:'eClockIn — '+n.title,body:'Open eClockIn to review your reminder.',channelId:'attendance',smallIcon:'ic_stat_eclockin',extra:{profile:ACTIVE_PROFILE_ID,noticeId:n.id,destination:n.destination}}]});
        noticeState.sent=[...noticeState.sent,n.id].slice(-500);saveNoticeState();
    }catch(e){console.warn('Native notification failed',e);}finally{sendingNotices.delete(n.id);}
}
async function enableNativeNotifications(){
    const plugin=nativeNoticePlugin();if(!plugin)return;
    try{
        nativeNoticePermission=(await plugin.requestPermissions()).display;
        nativeNoticeSettings.enabled=nativeNoticePermission==='granted';localStorage.setItem(nativeNoticeSettingsKey,JSON.stringify(nativeNoticeSettings));
        nativeNoticeSignature='';syncNativeReminders();checkNotifications();
        if(nativeNoticePermission!=='granted')showToast('Allow notifications in Android Settings.','info');
    }catch(e){showToast('Unable to enable native notifications.','error');}
}
async function initNativeNotifications(){
    const plugin=nativeNoticePlugin();if(!plugin||nativeNoticeStarted)return;
    nativeNoticeStarted=true;
    try{
        await ensureNativeNoticeChannels(plugin);
        await plugin.addListener('localNotificationReceived',event=>{
            const extra=event.extra||{};
            if(extra.profile===ACTIVE_PROFILE_ID&&typeof extra.noticeId==='string'){noticeState.sent=[...new Set([...noticeState.sent,extra.noticeId])].slice(-500);saveNoticeState();}
        });
        await plugin.addListener('localNotificationActionPerformed',event=>{
            const extra=event.notification.extra||{};
            if(extra.profile!==ACTIVE_PROFILE_ID){openNotifications();return;}
            selectNotification({id:extra.noticeId,destination:extra.destination},undefined);
        });
        nativeNoticePermission=(await plugin.checkPermissions()).display;
        checkNotifications();
    }catch(e){console.warn('Native notification initialization failed',e);}
}
