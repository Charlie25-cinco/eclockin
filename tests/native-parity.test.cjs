const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync('scripts/native-parity.js','utf8');
function context(plugins){
  const c=vm.createContext({window:{Capacitor:{Plugins:plugins,isNativePlatform:()=>true}},console,showToast:()=>{},FileReader:class {readAsDataURL(){this.result='data:text/plain;base64,SGk=';this.onload();}}});
  vm.runInContext(source,c);return c;
}
test('native GPS rejects denied precise permission without reading location',async()=>{
  let called=false;
  const c=context({Geolocation:{checkPermissions:async()=>({location:'denied'}),requestPermissions:async()=>({location:'denied'}),getCurrentPosition:async()=>{called=true;}}});
  let error;await c.nativePosition(()=>assert.fail('unexpected location'),e=>error=e);
  assert.match(error.message,/Precise location/);assert.equal(called,false);
});
test('native GPS passes a valid position to existing geofence callback',async()=>{
  const pos={coords:{latitude:8,longitude:125,accuracy:10}};
  const c=context({Geolocation:{checkPermissions:async()=>({location:'granted'}),getCurrentPosition:async()=>pos}});
  let actual;await c.nativePosition(p=>actual=p,e=>assert.fail(e.message));
  assert.equal(actual,pos);
});
test('native document cancellation is not reported as saved',async()=>{
  const c=context({Documents:{save:async()=>({cancelled:true})}});
  assert.equal(await c.nativeSaveBlob({type:'text/plain'},'test.txt'),false);
});
test('native document save preserves filename and bytes',async()=>{
  let saved;const c=context({Documents:{save:async arg=>{saved=arg;return {cancelled:false};}}});
  assert.equal(await c.nativeSaveBlob({type:'text/plain'},'test.txt'),true);
  assert.equal(saved.name,'test.txt');assert.equal(saved.data,'SGk=');
});
