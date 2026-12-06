/* Loaded inside the native build's shared application script. */
let nativeNoticePermission='prompt',nativeNoticeQueue=Promise.resolve(),nativeNoticeSignature='',nativeNoticeStarted=false,nativeNoticeError=false;
const nativeNoticePlugin=()=>window.Capacitor?.isNativePlatform?.()?window.Capacitor.Plugins.LocalNotifications:null;
const reminderInterval=value=>[0,5,10,15,30].includes(Number(value))?Number(value):10;
const nativeNoticePermissionKey='eclockin-notification-permission-asked-v1';
let nativeNoticePermissionFlight=null;
function requestNativeNoticePermissionOnce(plugin){
    if(nativeNoticePermissionFlight)return nativeNoticePermissionFlight;
    nativeNoticePermissionFlight=(async()=>{
        let result=await plugin.checkPermissions();
        if(localStorage.getItem(nativeNoticePermissionKey)==='1')return result;
        // Record the attempt before opening Android's dialog to prevent reentrant requests.
        localStorage.setItem(nativeNoticePermissionKey,'1');
        if(result.display==='prompt'||result.display==='prompt-with-rationale')result=await plugin.requestPermissions();
        return result;
    })().finally(()=>{nativeNoticePermissionFlight=null;});
    return nativeNoticePermissionFlight;
}
function nativeSeasonSmallIcon(){
    const theme=typeof resolveStartupSeason==='function'&&typeof seasonMode!=='undefined'?resolveStartupSeason(seasonMode):'default';
    return 'ic_stat_season_'+(['default','christmas','halloween','dry','rainy'].includes(theme)?theme:'default');
}
const nativeNoticeSettingsKey='eclockin-native-reminders-v2';
function readNativeNoticeSettings(){
    try{const p=JSON.parse(localStorage.getItem(nativeNoticeSettingsKey)||'{}');return {enabled:p.enabled!==false,mode:['notification','alarm','both'].includes(p.mode)?p.mode:'notification',sound:['default','alarm','silent'].includes(p.sound)?p.sound:'default',vibration:p.vibration!==false,before:reminderInterval(p.before??10),after:reminderInterval(p.after??10),exact:p.exact!==false};}
    catch(e){return {enabled:true,mode:'notification',sound:'default',vibration:true,before:10,after:10,exact:true};}
}
let nativeNoticeSettings=readNativeNoticeSettings();
function nativeNoticeChannel(stage){
    const p=nativeNoticeSettings;
    const sound=p.sound==='silent'?'silent':stage==='after'||(stage!=='before'&&(p.sound==='alarm'||(stage==='exact'&&p.mode!=='notification')))?'alarm':'default';
    return 'attendance-v2-'+sound+'-'+(p.vibration?'vibrate':'quiet');
}
async function ensureNativeNoticeChannels(plugin){
    const ids=new Set(['other','before','exact','after'].map(nativeNoticeChannel));
    for(const id of ids){
        const sound=id.includes('-alarm-')?'attendance_alarm.wav':id.includes('-silent-')?'attendance_silent.wav':'attendance_standard.wav';
        await plugin.createChannel({id,name:'eClockIn '+(id.includes('-alarm-')?'alarm tone':id.includes('-silent-')?'silent reminders':'reminders')+(id.endsWith('-vibrate')?' (vibration)':' (no vibration)'),importance:4,visibility:0,sound,vibration:id.endsWith('-vibrate')});
    }
}
function renderNativeNoticeSettings(){
    const p=nativeNoticeSettings,enabled=document.getElementById('native-alert-enabled');
    if(!enabled)return;
    enabled.checked=p.enabled&&nativeNoticePermission==='granted';
    const state=document.getElementById('native-alert-switch-label');if(state)state.textContent=enabled.checked?'On':'Off';
    const permissionHelp=document.getElementById('native-alert-permission-help');if(permissionHelp)permissionHelp.hidden=nativeNoticePermission==='granted';
    for(const [id,value] of [['native-alert-mode',p.mode],['native-alert-sound',p.sound],['native-alert-vibration',p.vibration],['native-alert-before',String(p.before)],['native-alert-after',String(p.after)],['native-alert-exact',p.exact]]){
        const el=document.getElementById(id);if(!el)continue;
        if(el.type==='checkbox')el.checked=value;else el.value=value;
        el.disabled=!enabled.checked;
    }
}
async function changeNativeNoticeSettings(){
    const enabled=document.getElementById('native-alert-enabled').checked;
    nativeNoticeSettings={enabled,mode:document.getElementById('native-alert-mode').value,sound:document.getElementById('native-alert-sound').value,vibration:document.getElementById('native-alert-vibration').checked,before:reminderInterval(document.getElementById('native-alert-before').value),after:reminderInterval(document.getElementById('native-alert-after').value),exact:document.getElementById('native-alert-exact').checked};
    localStorage.setItem(nativeNoticeSettingsKey,JSON.stringify(nativeNoticeSettings));
    nativeNoticeSignature='';
    if(enabled&&nativeNoticePermission!=='granted')await enableNativeNotifications();
    else {await syncNativeReminders();checkNotifications();}
    if(typeof persistNativeSnapshot==='function')persistNativeSnapshot();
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
    if(!nativeNoticeSettings.enabled)return out;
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
            if(due===null||attendanceLogs[date]?.[key]||noticeState.dismissed.includes(noticeId))continue;
            const dueAt=new Date(day);dueAt.setHours(Math.floor(due/60),due%60,0,0);
            const p=nativeNoticeSettings,stages=[];
            if(p.before)stages.push(['before',-p.before]);
            if(p.exact)stages.push(['exact',0]);
            if(p.after)stages.push(['after',p.after]);
            for(const [stage,delta] of stages){
                const stageId=noticeId+'-'+stage,at=new Date(dueAt.getTime()+delta*60000);
                if(at.getTime()<=now.getTime()+1000||noticeState.sent.includes(stageId))continue;
                const channelId=nativeNoticeChannel(stage);
                const body=stage==='before'?'Your scheduled '+label+' is in '+p.before+' minutes.':stage==='after'?'Your '+label+' is still unrecorded. Open eClockIn to review.':'It is time for your scheduled '+label+'.';
                out.push({id:nativeNoticeId(ACTIVE_PROFILE_ID+'-'+stageId+'-'+channelId+'-'+nativeSeasonSmallIcon()),title:'eClockIn — '+label+' '+(stage==='after'?'follow-up':'reminder'),body,schedule:{at,allowWhileIdle:true},channelId,smallIcon:nativeSeasonSmallIcon(),extra:{managed:true,profile:ACTIVE_PROFILE_ID,noticeId,stageId,destination:'punch'}});
            }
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
        await plugin.schedule({notifications:[{id:nativeNoticeId(ACTIVE_PROFILE_ID+'-'+n.id),title:'eClockIn — '+n.title,body:'Open eClockIn to review your reminder.',channelId:nativeNoticeChannel('other'),smallIcon:nativeSeasonSmallIcon(),extra:{profile:ACTIVE_PROFILE_ID,noticeId:n.id,destination:n.destination}}]});
        noticeState.sent=[...noticeState.sent,n.id].slice(-500);saveNoticeState();
    }catch(e){console.warn('Native notification failed',e);}finally{sendingNotices.delete(n.id);}
}
async function enableNativeNotifications(){
    const plugin=nativeNoticePlugin();if(!plugin)return;
    try{
        nativeNoticePermission=(await plugin.checkPermissions()).display;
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
            if(extra.profile===ACTIVE_PROFILE_ID&&typeof extra.noticeId==='string'){noticeState.sent=[...new Set([...noticeState.sent,extra.stageId||extra.noticeId])].slice(-500);saveNoticeState();}
        });
        await plugin.addListener('localNotificationActionPerformed',event=>{
            const extra=event.notification.extra||{};
            if(extra.profile!==ACTIVE_PROFILE_ID){openNotifications();return;}
            selectNotification({id:extra.noticeId,destination:extra.destination},undefined);
        });
        nativeNoticePermission=(await requestNativeNoticePermissionOnce(plugin)).display;
        if(typeof persistNativeSnapshot==='function')persistNativeSnapshot();
        checkNotifications();
    }catch(e){console.warn('Native notification initialization failed',e);}
}
