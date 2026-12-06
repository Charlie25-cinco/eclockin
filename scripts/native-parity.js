/* Native-only adapters. The web edition keeps its original browser APIs. */
const nativePlugins=()=>window.Capacitor?.Plugins||{};
function nativeLocationAvailable(){return !!nativePlugins().Geolocation;}
async function nativePosition(success,failure,options={}){
    try{
        const geo=nativePlugins().Geolocation;
        if(!geo)throw Error('Native GPS unavailable');
        let p=await geo.checkPermissions();
        if(p.location!=='granted')p=await geo.requestPermissions({permissions:['location']});
        if(p.location!=='granted')throw Error('Precise location permission is required. Enable it in Android Settings.');
        const pos=await geo.getCurrentPosition({enableHighAccuracy:true,timeout:20000,maximumAge:0,...options});
        if(!Number.isFinite(pos.coords.latitude)||!Number.isFinite(pos.coords.longitude)||!Number.isFinite(pos.coords.accuracy))throw Error('Invalid location');
        success(pos);
    }catch(e){failure(e);}
}
function nativeGetPosition(success,failure,options){if(window.Capacitor?.isNativePlatform?.())return nativePosition(success,failure,options);return navigator.geolocation.getCurrentPosition(success,failure,options);}
async function nativeSaveBlob(blob,name){
    const p=nativePlugins();
    if(!p.Documents)throw Error('Native document bridge unavailable');
    const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onerror=reject;r.onload=()=>resolve(String(r.result).split(',')[1]);r.readAsDataURL(blob);});
    const result=await p.Documents.save({name,mime:blob.type.split(';')[0]||'application/octet-stream',data});
    if(result.cancelled)return false;
    showToast('File saved: '+name,'success');
    return true;
}
async function nativeExport(blob,name){
    try{return await nativeSaveBlob(blob,name);}
    catch(e){showToast('Unable to save file: '+(e.message||'Android storage error'),'error');return false;}
}
async function nativePrint(html,paper){
    try{await nativePlugins().Documents.print({html,paper});}
    catch(e){showToast('Unable to open Android printing.','error');}
}
let nativeConnected=null;
let nativeSnapshotQueue=Promise.resolve();
function persistNativeSnapshot(){
    const p=nativePlugins().Preferences;if(!p)return;
    const entries={};
    for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k)entries[k]=localStorage.getItem(k);}
    nativeSnapshotQueue=nativeSnapshotQueue.catch(()=>{}).then(()=>p.set({key:'eclockin-local-snapshot-v1',value:JSON.stringify(entries)})).catch(e=>console.warn('Native snapshot failed',e));
}
async function restoreNativeSnapshot(){
    const p=nativePlugins().Preferences;if(!p||localStorage.length)return;
    try{const {value}=await p.get({key:'eclockin-local-snapshot-v1'});if(!value)return;const data=JSON.parse(value);for(const [k,v] of Object.entries(data))if(typeof v==='string')localStorage.setItem(k,v);}
    catch(e){console.warn('Native recovery unavailable',e);}
}
async function initNativeParity(){
    const p=nativePlugins();
    try{if(p.Network){nativeConnected=(await p.Network.getStatus()).connected;updateConnectionBadge();await p.Network.addListener('networkStatusChange',s=>{nativeConnected=s.connected;updateConnectionBadge();});}}catch(e){}
    try{if(p.App)await p.App.addListener('appStateChange',s=>{if(s.isActive){checkNotifications();updateConnectionBadge();}else persistNativeSnapshot();});}catch(e){}
    document.addEventListener('visibilitychange',()=>{if(document.hidden)persistNativeSnapshot();});
    setInterval(persistNativeSnapshot,30000);
}
