// Local storage layer. Everything lives in this browser's IndexedDB: nothing is ever uploaded.
{
const wrap=r=>new Promise((y,n)=>{r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
const opening=new Promise((y,n)=>{const r=indexedDB.open('muscu',1);r.onupgradeneeded=()=>{r.result.createObjectStore('docs');r.result.createObjectStore('blobs')};r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
const run=async(name,mode,fn)=>{const d=await opening,t=d.transaction(name,mode),done=new Promise((y,n)=>{t.oncomplete=y;t.onabort=t.onerror=()=>n(t.error)}),out=await wrap(fn(t.objectStore(name)));await done;return out};
const entries=async name=>{const d=await opening,s=d.transaction(name).objectStore(name),[k,v]=await Promise.all([wrap(s.getAllKeys()),wrap(s.getAll())]);return k.map((x,i)=>[x,v[i]])};
const listeners={},urls=new Map();
async function emit(c){const docs=(await entries('docs')).filter(([k])=>k.startsWith(c+'/')).map(([k,v])=>({id:k.slice(c.length+1),data:()=>v}));listeners[c]?.({docs,metadata:{fromCache:false}})}
const ready=entries('blobs').then(l=>l.forEach(([k,b])=>urls.set(k,URL.createObjectURL(b))));
const db={collection:c=>({onSnapshot(ok,fail){listeners[c]=ok;ready.then(()=>emit(c)).catch(fail)}}),
 doc:p=>{const c=p.split('/')[0];return{set:async v=>{await run('docs','readwrite',s=>s.put(v,p));await emit(c)},delete:async()=>{await run('docs','readwrite',s=>s.delete(p));await emit(c)}}}};
const assets={async upload(b){const id=crypto.randomUUID();await run('blobs','readwrite',s=>s.put(b,id));urls.set(id,URL.createObjectURL(b));return{id}},
 async delete(id){await run('blobs','readwrite',s=>s.delete(id));URL.revokeObjectURL(urls.get(id));urls.delete(id)}};
const toData=b=>new Promise((y,n)=>{const r=new FileReader();r.onload=()=>y(r.result);r.onerror=()=>n(r.error);r.readAsDataURL(b)});
const toBlob=u=>{const s=atob(u.slice(u.indexOf(',')+1)),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return new Blob([a],{type:'image/jpeg'})};
window.store={use:async n=>{await ready;return n==='db'?db:n==='assets'?assets:null},photo:id=>urls.get(id)||'',
 async backup(){const blobs={};for(const[k,b]of await entries('blobs'))blobs[k]=await toData(b);return JSON.stringify({app:'muscu',version:1,docs:Object.fromEntries(await entries('docs')),blobs})},
 // Replaces everything in one transaction, so a bad file never leaves half a restore.
 async restore(text){const j=JSON.parse(text);if(j?.app!=='muscu'||!j.docs||!j.blobs)throw new Error('format');
  const docs=Object.entries(j.docs).filter(([k,v])=>/^(seances|mesures|photos)\/[\w-]+$/.test(k)&&v&&typeof v==='object'),blobs=Object.entries(j.blobs).filter(([k,v])=>/^[\w-]+$/.test(k)&&String(v).startsWith('data:image/jpeg;base64,')).map(([k,v])=>[k,toBlob(v)]);
  const d=await opening,t=d.transaction(['docs','blobs'],'readwrite'),done=new Promise((y,n)=>{t.oncomplete=y;t.onabort=t.onerror=()=>n(t.error)});
  for(const[n,l]of[['docs',docs],['blobs',blobs]]){const s=t.objectStore(n);s.clear();l.forEach(([k,v])=>s.put(v,k))}await done}};
navigator.storage?.persist?.().catch(()=>{});
}
