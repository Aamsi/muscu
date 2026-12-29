{
const $=i=>document.getElementById(i);
// step: change applied after a success. Assistance goes down as you get stronger.
const EX={
 couche:{n:'Développé couché à la barre',s:3,r:'8 à 10',top:10,u:'kg',step:2.5,note:'barre comprise'},
 rowing:{n:'Rowing à la machine',s:3,r:'10 à 12',top:12,u:'kg',step:5},
 epaules:{n:'Développé épaules à la machine',s:3,r:'8 à 10',top:10,u:'kg',step:2.5},
 lat:{n:'Élévations latérales',s:3,r:'12 à 15',top:15,u:'kg',step:2.5},
 curl:{n:'Leg curl',s:2,r:'10 à 12',top:12,u:'kg',step:5},
 pompes:{n:'Pompes',s:3,u:'reps',step:1,def:10},
 tractions:{n:'Tractions assistées',s:3,r:'6 à 8',top:8,u:'kg d’aide',step:-5},
 incline:{n:'Développé incliné',s:3,r:'8 à 10',top:10,u:'kg',step:2.5}};
const S={A:['couche','incline','rowing','curl'],B:['pompes','epaules','lat','tractions']};
const M={couche:'Pecs',incline:'Pecs',rowing:'Dos',curl:'Jambes',pompes:'Pecs',epaules:'Épaules',lat:'Épaules',tractions:'Dos'};
// Monthly body measurements, one document per date.
const MS={poids:['Poids','kg','le matin'],taille:['Tour de taille','cm','au niveau du nombril'],poitrine:['Tour de poitrine','cm','au niveau des tétons'],epaules:['Tour d’épaules','cm','au plus large'],bras:['Tour de bras','cm','contracté, toujours le même'],cuisse:['Tour de cuisse','cm','à mi-cuisse, toujours la même']};
let sub='ex',mes={},mpend={},mloaded=false,mbusy=false,draft={},mmsg='';
try{mpend=JSON.parse(localStorage.getItem('muscu-mesures'))||{}}catch{}
const mkeep=()=>{try{localStorage.setItem('muscu-mesures',JSON.stringify(mpend))}catch{}};
const mall=()=>Object.entries({...mes,...mpend}).filter(([,v])=>v).sort((a,b)=>a[0]<b[0]?-1:1);
// Monthly photos: each image is a blob in the local store, the document keeps its id.
let pics={},assets=null,aready=false,ploaded=false,pdate='',pa='',pb='',pmsg='',pbusy=false;
const KEY='muscu-pending';
let remote={},pend={},loaded=false,db=null,tab=null,day=null,busy=false,ask=null,err='';
try{pend=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(pend))}catch{}};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>iso(new Date()),D=()=>day||today();
const dt=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const fr=(s,o)=>dt(s).toLocaleDateString('fr-FR',o);
const num=x=>String(x).replace('.',',');
const light=d=>d>='2027-03-22'&&d<='2027-03-28';
const sets=(e,d)=>d<'2027-01-18'?Math.min(2,e.s):light(d)?Math.ceil(e.s/2):e.s;
const goal=(e,d,w)=>e.top?`${sets(e,d)} × ${e.top}`:`${sets(e,d)} × ${w==null?e.def:num(w)}`;
const all=()=>{const m={...remote};for(const k in pend)if(pend[k])m[k]={...pend[k],ex:{...(remote[k]?.ex||{}),...pend[k].ex}};else delete m[k];
 return Object.entries(m).filter(([,v])=>Object.values(v.ex).some(x=>x.ok!=null)).sort((a,b)=>a[0]<b[0]?-1:1)};
const cur=()=>{const i=D()+'-'+tab;if(i in pend)return pend[i]?{...(remote[i]?.ex||{}),...pend[i].ex}:{};return remote[i]?.ex||{}};
const hist=(id,before)=>all().filter(([k])=>!before||k<before).map(([k,v])=>({d:k.slice(0,10),...v.ex[id]})).filter(x=>x.ok!=null&&x.w!=null);
const after=(e,x)=>x.ok&&!light(x.d)?Math.max(0,x.w+e.step):x.w;
function advise(id){const e=EX[id],h=hist(id,D()+'-'+tab),l=h.at(-1);
 if(!l)return{w:e.def??null,t:e.def?'Départ conseillé, ajuste si besoin.':'Première fois : choisis un poids qui te laisse 2 ou 3 reps de marge.'};
 const last3=h.slice(-3),stuck=last3.length===3&&last3.every(x=>!x.ok&&x.w===l.w);
 if(light(D()))return{w:l.w,t:'Semaine légère : même charge, moins de séries.'};
 if(stuck){const w=Math.max(e.u==='reps'?1:0,l.w-e.step);return{w,t:`Bloqué 3 fois à ${num(l.w)} : reprends à ${num(w)} ${e.u}.`}}
 const w=after(e,l);
 if(w!==l.w)return{w,up:1,t:e.step<0?`Moins d’aide : ${num(w)} kg au lieu de ${num(l.w)}.`:`On monte : ${num(w)} ${e.u} au lieu de ${num(l.w)}.`};
 return{w,t:l.ok?'Comme la dernière fois.':'Comme la dernière fois, vise '+goal(e,D(),w)+'.'}}
function card(id){const e=EX[id],c=cur()[id]||{},a=advise(id),w=c.ok==null&&!c.w&&e.u==='kg'?a.w:c.w??a.w,d=D();let tip=a.t,up=a.up;
 if(c.ok!=null&&w!=null){const n=after(e,{ok:c.ok,w,d});up=n!==w;
  tip=c.ok?(up?`Bien joué. Prochaine fois : ${num(n)} ${e.u}.`:'Bien joué. On garde la même charge.'):`Pas grave, on garde ${num(w)} ${e.u} la prochaine fois.`}
 const dis=loaded||off?'':'disabled';
 return `<h2>${e.n}</h2><p class="goal">${sets(e,d)} séries${e.r?' de '+e.r+' reps':''}${e.note?', '+e.note:''}. Réussi = <span id="g-${id}">${goal(e,d,w)}</span></p>
<div class="row"><div class="step"><button id="m-${id}" data-id="${id}" data-a="-1" aria-label="Moins, ${e.n}" ${dis}>−</button><label><input id="w-${id}" data-id="${id}" inputmode="decimal" autocomplete="off" placeholder="?" value="${w==null?'':num(w)}" aria-label="${e.n}, ${e.u}" ${dis}>${e.u}</label><button id="q-${id}" data-id="${id}" data-a="1" aria-label="Plus, ${e.n}" ${dis}>+</button></div>
<div class="tick"><button id="y-${id}" data-id="${id}" data-a="y" aria-pressed="${c.ok===true}" ${dis}>Réussi</button><button class="no" id="n-${id}" data-id="${id}" data-a="n" aria-pressed="${c.ok===false}" ${dis}>Pas encore</button></div></div>
<p class="tip${up?' up':''}" id="t-${id}">${tip}</p>`}
let off=false,press=false,sig='';
const mark=()=>{sig=JSON.stringify(all())};
function head(){const ds=all(),t=dt(today());t.setDate(t.getDate()-(t.getDay()+6)%7);const mon=iso(t);const n=ds.filter(([k])=>k.slice(0,10)>=mon&&k.slice(0,10)<=today()).length;
 $('ttl').textContent=tab==='P'?'Mes progrès':'Séance '+(tab||'A');
 $('sub').textContent=!loaded&&!off?'Chargement…':tab==='P'?`${ds.length} séance${ds.length>1?'s':''} au total, ${n} cette semaine`:fr(D(),{weekday:'long',day:'numeric',month:'long'})+(day?' (modification)':`, ${n} sur 2 cette semaine`);
 for(const k of'ABP')$('t'+k).setAttribute('aria-pressed',k===tab);
 const done=tab==='P'?4:S[tab||'A'].filter(i=>cur()[i]?.ok!=null).length;
 const P=[['#c9201a',72,13],['#1d4fc4',72,13],['#141414',60,11],['#17804a',50,10]];let x=0,o='<rect x="10" y="43" width="380" height="6" rx="3" fill="#6b6b66"/><rect x="104" y="39" width="7" height="14" fill="#141414"/><rect x="289" y="39" width="7" height="14" fill="#141414"/>';
 P.forEach(([c,h,w],i)=>{const g=i<done;o+=`<g opacity="${g?1:.16}">`+[104-x-w,296+x].map(X=>`<rect x="${X}" y="${46-h/2}" width="${w}" height="${h}" rx="3" fill="${g?c:'#141414'}"/>`).join('')+'</g>';x+=w+2});
 o+=`<text x="200" y="34" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="24" fill="#141414">${tab==='P'?'':done===4?'Séance finie':done+' sur 4'}</text>`;$('bar').innerHTML=o;
 const m=err||(off?'Le stockage du téléphone est bloqué (navigation privée ?). Rien ne sera gardé.':'');$('msg').hidden=!m;$('msg').textContent=m}
function render(){if(document.activeElement?.tagName==='INPUT')return head();
 const f=document.activeElement?.id;head();const p=tab==='P';$('list').hidden=p;$('prog').hidden=!p;
 if(p)prog();else $('list').innerHTML=S[tab||'A'].map((i,j,l)=>(M[i]!==M[l[j-1]]?`<p class="mus">${M[i]}</p>`:'')+`<div class="ex" id="c-${i}">${card(i)}</div>`).join('')+`<p class="foot">Coche « Réussi » seulement si toutes les séries y sont. Tout s’enregistre tout seul.</p>`+(day?'<button id="back" data-a="back" style="background:var(--fill);padding:0 16px">Revenir à aujourd’hui</button>':'');
 if(f)$(f)?.focus({preventScroll:true})}
const spark=v=>{const lo=Math.min(...v),hi=Math.max(...v),X=i=>v.length<2?60:4+i*112/(v.length-1),Y=w=>hi===lo?20:36-(w-lo)/(hi-lo)*32;return `<svg viewBox="0 0 120 40" aria-hidden="true"><polyline points="${v.map((w,i)=>X(i)+','+Y(w)).join(' ')}" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${X(v.length-1)}" cy="${Y(v.at(-1))}" r="4.5" fill="var(--red)"/></svg>`};
const diff=x=>{const d=Math.round(x*10)/10;return d?(d>0?'+':'−')+num(Math.abs(d)):'stable'};
function mens(){const a=mall(),l=a.at(-1),day0=draft.date||today(),dis=mloaded||off?'':'disabled';let o='';
 const long={day:'numeric',month:'long',year:'numeric'};
 if(a.length){for(const k in MS){const v=a.map(([,x])=>x[k]).filter(x=>x!=null);if(!v.length)continue;const b=v.at(-1);
   o+=`<div class="p"><div><h3>${MS[k][0]}</h3><p><b>${num(b)} ${MS[k][1]}</b>${v.length>1?`, ${diff(b-v[0])} depuis le début`:', premier relevé'}${v.length>2?`, ${diff(b-v.at(-2))} depuis la dernière fois`:''}</p></div>${spark(v)}</div>`}
  const n=dt(l[0]);n.setMonth(n.getMonth()+1);o+=`<p class="foot">Prochaine mesure vers le ${fr(iso(n),{day:'numeric',month:'long'})}.</p>`}
 o+=`<h2>${draft.edit?'Modifier le '+fr(draft.edit,long):a.length?'Nouvelle mesure':'Première mesure'}</h2><p class="goal">Une fois par mois, le matin, mètre ruban bien à plat. Remplis seulement ce que tu veux suivre.</p><div class="mf">`+
  (draft.edit?'':`<label class="full">Date<input type="date" id="md" data-m="date" max="${today()}" value="${day0}"></label>`)+
  Object.entries(MS).map(([k,[n,u,h]])=>`<label>${n} (${u})<small>${h}</small><input id="m_${k}" data-m="${k}" inputmode="decimal" autocomplete="off" placeholder="?"></label>`).join('')+
  `</div><button id="msave" data-a="msave" ${dis}>Enregistrer</button>${draft.edit?'<button data-a="mcancel" style="width:100%;margin-top:8px;background:var(--fill)">Annuler</button>':''}<p class="tip" role="status" id="mmsg">${mmsg}</p>`;
 if(a.length)o+='<h2>Mesures passées</h2>'+a.slice().reverse().map(([k])=>`<div class="h"><span>${fr(k,long)}</span><button id="me-${k}" data-k="${k}" data-a="medit">Modifier</button><button id="md-${k}" data-k="${k}" data-a="mdel">${ask==='m'+k?'Confirmer ?':'Supprimer'}</button></div>`).join('');
 return o}
async function mflush(){if(!db||!mloaded||mbusy)return;mbusy=true;try{for(let k;k=Object.keys(mpend)[0];){const v=mpend[k];if(v){await db.doc('mesures/'+k).set(v);mes[k]=v}else{await db.doc('mesures/'+k).delete();delete mes[k]}if(mpend[k]===v)delete mpend[k];mkeep()}err=''}catch(e){err='Pas encore enregistré, je réessaie.';setTimeout(mflush,8000)}mbusy=false;head()}
function msave(){const v={};for(const k in MS){const s=String(draft[k]??'').replace(',','.').trim();if(!s)continue;const n=Number(s);if(!(n>0&&n<400)){mmsg=MS[k][0]+' : ce chiffre ne va pas, vérifie-le.';$('mmsg').textContent=mmsg;return}v[k]=Math.round(n*10)/10}
 const d=draft.edit||draft.date||today();if(!Object.keys(v).length||!/^\d{4}-\d\d-\d\d$/.test(d)){mmsg='Remplis au moins une mesure.';$('mmsg').textContent=mmsg;return}
 const old=Object.fromEntries(mall())[d];mpend[d]=draft.edit?{...v,date:d}:{...old,...v,date:d};mkeep();draft={};mmsg='C’est noté.';mflush();render()}
function photos(){const k=Object.keys(pics).sort(),long={day:'numeric',month:'long',year:'numeric'},url=d=>window.store.photo(pics[d].id);let o='';
 if(k.length>1){const a=pics[pa]?pa:k[0],b=pics[pb]?pb:k.at(-1);o+='<h2>Avant, après</h2><div class="cmp">'+[['pa',a,'Photo de gauche'],['pb',b,'Photo de droite']].map(([i,d,n])=>`<div><select id="${i}" data-p="${i}" aria-label="${n}">${k.map(x=>`<option value="${x}"${x===d?' selected':''}>${fr(x,{day:'numeric',month:'short',year:'numeric'})}</option>`).join('')}</select><img src="${url(d)}" alt="Photo du ${fr(d,long)}"></div>`).join('')+'</div>'}
 o+=`<h2>${k.length?'Photo du mois':'Première photo'}</h2><p class="goal">Même endroit, même lumière, même distance, bras relâchés. Sinon la comparaison ne vaut rien.</p>`;
 o+=!aready||!ploaded?'<p>Chargement…</p>':!assets?'<p>Le stockage du téléphone est bloqué, les photos ne peuvent pas être gardées.</p>':`<div class="mf"><label class="full">Date<input type="date" id="pd" data-pd="1" max="${today()}" value="${pdate||today()}"></label></div><button id="padd" data-a="padd" ${pbusy?'disabled':''}>${pbusy?'Envoi…':'Ajouter une photo'}</button>`;
 o+=`<p class="tip" role="status">${pmsg}</p>`;
 if(k.length)o+='<h2>Toutes les photos</h2>'+k.reverse().map(d=>`<div class="h"><img src="${url(d)}" alt="" loading="lazy"><span>${fr(d,long)}</span><button id="pdel-${d}" data-k="${d}" data-a="pdel">${ask==='p'+d?'Confirmer ?':'Supprimer'}</button></div>`).join('');
 return o}
// Redrawing through a canvas shrinks the file and drops its metadata, location included.
async function shrink(f){const u=URL.createObjectURL(f);try{const i=new Image();i.src=u;await i.decode();const z=Math.min(1,1600/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*z);c.height=Math.round(i.naturalHeight*z);c.getContext('2d').drawImage(i,0,0,c.width,c.height);return await new Promise((y,n)=>c.toBlob(b=>b?y(b):n(new Error('image')),'image/jpeg',.86))}finally{URL.revokeObjectURL(u)}}
$('pf').addEventListener('change',async()=>{const f=$('pf').files[0];$('pf').value='';if(!f||pbusy)return;const d=pdate||today();pbusy=true;pmsg='';render();let up=null;
 try{let b;try{b=await shrink(f)}catch{throw{t:'Cette image ne s’ouvre pas. Essaie avec un JPEG ou une capture d’écran de la photo.'}}
  up=await assets.upload(b);const old=pics[d]?.id;await db.doc('photos/'+d).set({date:d,id:up.id});pics[d]={id:up.id};up=null;pdate='';pmsg='Photo ajoutée.';if(old)assets.delete(old).catch(()=>{})}
 catch(e){if(up)assets.delete(up.id).catch(()=>{});pmsg=e?.t||'La photo n’a pas été gardée. Vérifie qu’il reste de la place sur le téléphone.'}
 pbusy=false;render()});
async function pdel(d){const id=pics[d]?.id;try{await assets.delete(id);await db.doc('photos/'+d).delete();delete pics[d];pmsg='Photo supprimée.'}catch{pmsg='La suppression n’est pas passée, réessaie.'}render()}
function prog(){const f=`<div class="seg"><button id="s-ex" data-a="sub" data-v="ex" aria-pressed="${sub==='ex'}">Exercices</button><button id="s-mes" data-a="sub" data-v="mes" aria-pressed="${sub==='mes'}">Mensurations</button><button id="s-pic" data-a="sub" data-v="pic" aria-pressed="${sub==='pic'}">Photos</button></div>`;
 if(sub==='pic'){$('prog').innerHTML=f+photos();return}
 if(sub==='mes'){$('prog').innerHTML=f+mens();for(const k in MS)$('m_'+k).value=draft[k]??'';return}
 let o=f+'<h2>Par exercice</h2>',any=0;
 for(const id in EX){const e=EX[id],h=hist(id);if(!h.length)continue;any=1;const a=h[0].w,b=h.at(-1).w,v=h.map(x=>x.w),lo=Math.min(...v),hi=Math.max(...v),X=i=>h.length<2?60:4+i*112/(h.length-1),Y=w=>hi===lo?20:36-(w-lo)/(hi-lo)*32,df=Math.round((b-a)*100)/100;
  o+=`<div class="p"><div><h3>${e.n}</h3><p><b>${num(b)} ${e.u}</b>${h.length>1?`, ${df>0?'+':df<0?'−':''}${df?num(Math.abs(df)):'stable'} depuis le début`:', premier relevé'}</p></div><svg viewBox="0 0 120 40" aria-hidden="true"><polyline points="${v.map((w,i)=>X(i)+','+Y(w)).join(' ')}" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${X(h.length-1)}" cy="${Y(b)}" r="4.5" fill="var(--red)"/></svg></div>`}
 if(!any)o+='<p>Tes courbes apparaîtront ici dès ton premier exercice coché. Pour les tractions, l’aide doit descendre : c’est bon signe.</p>';
 const ds=all().reverse();if(ds.length)o+='<h2>Séances passées</h2>'+ds.map(([k,v])=>{const x=Object.values(v.ex).filter(y=>y.ok!=null);return `<div class="h"><span>${fr(k.slice(0,10),{weekday:'short',day:'numeric',month:'short'})}, séance ${k.slice(-1)} : ${x.filter(y=>y.ok).length}/${x.length} exercices réussis</span><button id="e-${k}" data-k="${k}" data-a="edit">Modifier</button><button id="d-${k}" data-k="${k}" data-a="del">${ask===k?'Confirmer ?':'Supprimer'}</button></div>`}).join('');
 let last='';try{last=localStorage.getItem('muscu-backup')||''}catch{}
 o+=`<h2>Sauvegarde</h2><p class="goal">Tout est seulement sur ce téléphone. ${last?'Dernière sauvegarde : '+fr(last,{day:'numeric',month:'long',year:'numeric'})+'.':'Pense à sauvegarder une fois par mois.'}</p><div class="seg"><button data-a="bsave">Sauvegarder</button><button data-a="bload">${ask==='bload'?'Tout remplacer ?':'Restaurer'}</button></div><p class="tip" role="status" id="bmsg">${bmsg}</p>`;
 $('prog').innerHTML=o}
let bmsg='';
async function bsave(){try{const name='muscu-sauvegarde-'+today()+'.json',f=new File([await window.store.backup()],name,{type:'application/json'});let sent=false;
 if(navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f]});sent=true}catch(e){if(e.name==='AbortError')return}
 if(!sent){const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
 try{localStorage.setItem('muscu-backup',today())}catch{}bmsg='Fichier créé. Garde-le ailleurs que sur ce téléphone.'}catch{bmsg='La sauvegarde a échoué, réessaie.'}render()}
$('bf').addEventListener('change',async()=>{const f=$('bf').files[0];$('bf').value='';if(!f)return;try{await window.store.restore(await f.text());pend={};mpend={};keep();mkeep();location.reload()}catch{bmsg='Ce fichier n’est pas une sauvegarde de Ma muscu. Rien n’a changé.';render()}});
async function flush(){if(!db||!loaded||busy)return;busy=true;try{for(let k;k=Object.keys(pend)[0];){const v=pend[k];if(v){const doc={date:v.date,k:v.k,ex:{...(remote[k]?.ex||{}),...v.ex}};await db.doc('seances/'+k).set(doc);remote[k]=doc}else{await db.doc('seances/'+k).delete();delete remote[k]}
  if(pend[k]===v)delete pend[k];keep()}err=''}catch(e){err='Pas encore enregistré, je réessaie.';setTimeout(flush,8000)}busy=false;head()}
function put(id,x){const k=D()+'-'+tab;pend[k]={date:D(),k:tab,ex:{...cur(),[id]:x}};keep();mark();flush()}
const read=id=>{const s=$('w-'+id).value.replace(',','.').trim(),n=parseFloat(s);return s&&isFinite(n)&&n>=0&&n<1000?Math.round(n*100)/100:null};
function paint(id){const f=document.activeElement?.id;$('c-'+id).innerHTML=card(id);if(f&&f!=='w-'+id)$(f)?.focus({preventScroll:true});head()}
document.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;const a=b.dataset.a,id=b.dataset.id,k=b.dataset.k;
 if(/^t[ABP]$/.test(b.id)){if(tab!==b.id[1]){tab=b.id[1];day=null;ask=null;render();scrollTo(0,0)}return}
 if(a==='sub'){sub=b.dataset.v;ask=null;mmsg=pmsg='';render()}
 else if(a==='bsave')bsave();
 else if(a==='bload'){if(ask!=='bload'){ask='bload';render()}else{ask=null;render();$('bf').click()}}
 else if(a==='padd')$('pf').click();
 else if(a==='pdel'){if(ask!=='p'+k){ask='p'+k;render()}else{ask=null;pdel(k)}}
 else if(a==='msave')msave();
 else if(a==='mcancel'){draft={};mmsg='';render()}
 else if(a==='medit'){const x=Object.fromEntries(mall())[k];draft={edit:k};for(const i in MS)if(x[i]!=null)draft[i]=num(x[i]);mmsg='';render();$('msave').scrollIntoView({block:'end'})}
 else if(a==='mdel'){if(ask!=='m'+k)ask='m'+k;else{ask=null;mpend[k]=null;mkeep();if(draft.edit===k)draft={};mmsg='';mflush()}render()}
 else if(a==='back'){day=null;tab=nextTab();render();scrollTo(0,0)}
 else if(a==='edit'){day=k.slice(0,10)===today()?null:k.slice(0,10);tab=k.slice(-1);render();scrollTo(0,0)}
 else if(a==='del'){if(ask!==k)ask=k;else{ask=null;pend[k]=null;keep();flush()}render()}
 else if(id){const e=EX[id],c=cur()[id]||{};let w=read(id);if(w==null&&a==='-1')return;
  if(a==='1'||a==='-1'){const s=Math.abs(e.step);w=w==null?(a==='1'?(id==='couche'||id==='incline'?20:s):0):Math.max(0,w+ +a*s);put(id,{w,ok:c.ok??null});paint(id)}
  else{if(w==null){$('t-'+id).textContent='Mets d’abord le poids, juste cette fois.';$('w-'+id).focus();return}
   const ok=a==='y';put(id,{w,ok:c.ok===ok?null:ok});paint(id)}}});
document.addEventListener('change',ev=>{const id=ev.target.dataset?.id;if(!id)return;const w=read(id),c=cur()[id]||{};put(id,{w,ok:w==null?null:c.ok??null});$('g-'+id).textContent=goal(EX[id],D(),w);head()});
document.addEventListener('change',ev=>{const t=ev.target;if(t.dataset?.p){if(t.id==='pa')pa=t.value;else pb=t.value;render()}else if(t.dataset?.pd)pdate=t.value});
document.addEventListener('input',ev=>{const k=ev.target.dataset?.m;if(k)draft[k]=ev.target.value});
document.addEventListener('focusin',ev=>{if(ev.target.tagName==='INPUT'&&ev.target.type!=='date')ev.target.select()});
document.addEventListener('focusout',ev=>{if(ev.target.tagName==='INPUT')setTimeout(function f(){press?setTimeout(f,350):render()},350)});
// A redraw between press and release would swallow the tap.
addEventListener('pointerdown',()=>{press=true},true);for(const t of['pointerup','pointercancel'])addEventListener(t,()=>setTimeout(()=>{press=false},60),true);
document.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.tagName==='INPUT')ev.target.blur()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){flush();mflush();render()}});addEventListener('online',()=>{flush();mflush()});
function nextTab(){const l=all().at(-1);return !l?'A':l[0].slice(0,10)===today()?l[0].slice(-1):l[0].endsWith('A')?'B':'A'}
async function boot(st){if(st?.tab){tab=st.tab;day=st.day;sub=st.sub||'ex';draft=st.draft||{}}const own=!!tab;if(!own)tab=nextTab();render();
 const timer=setTimeout(()=>{if(!loaded){off=true;render()}},10000);
 const start=()=>db.collection('seances').onSnapshot(s=>{const m={};s.docs.forEach(d=>{const v=d.data();if(/^\d{4}-\d\d-\d\d-[AB]$/.test(d.id)&&v?.ex){const ex={};for(const i in v.ex)if(EX[i]){const y=v.ex[i]||{},w=y.w==null?null:Number(y.w);ex[i]={w:isFinite(w)?w:null,ok:y.ok===true?true:y.ok===false?false:null}}m[d.id]={date:d.id.slice(0,10),k:d.id.slice(-1),ex}}});
  remote=m;if(!s.metadata?.fromCache){const first=!loaded;loaded=true;off=false;clearTimeout(timer);if(first&&!own&&!day&&tab!=='P')tab=nextTab();flush();if(first){mark();return render()}}const old=sig;mark();if(old!==sig)render();else head()},()=>{off=!loaded;err=loaded?'Problème de stockage, relance l’appli.':'';clearTimeout(timer);render()});
 try{db=await window.store.use('db')}catch{}
 const startM=()=>db.collection('mesures').onSnapshot(s=>{const m={};s.docs.forEach(d=>{if(!/^\d{4}-\d\d-\d\d$/.test(d.id))return;const v=d.data(),x={date:d.id};for(const k in MS){const n=Number(v[k]);if(v[k]!=null&&isFinite(n))x[k]=n}m[d.id]=x});
  const was=JSON.stringify(mall()),first=!mloaded;mes=m;if(!s.metadata?.fromCache){mloaded=true;mflush()}if(tab==='P'&&sub==='mes'&&(first||was!==JSON.stringify(mall())))render()},()=>{});
 const startP=()=>db.collection('photos').onSnapshot(s=>{const m={};s.docs.forEach(d=>{const id=d.data()?.id;if(/^\d{4}-\d\d-\d\d$/.test(d.id)&&/^[\w.-]+$/.test(id||''))m[d.id]={id}});const same=ploaded&&JSON.stringify(m)===JSON.stringify(pics);pics=m;ploaded=true;if(!same&&tab==='P'&&sub==='pic')render()},()=>{ploaded=true;if(sub==='pic')render()});
 if(!db)ploaded=true;
 window.store.use('assets').catch(()=>null).then(x=>{assets=db?x:null;aready=true;if(tab==='P'&&sub==='pic')render()});
 if(db){start();startM();startP()}
else{off=true;clearTimeout(timer);render()}}
boot({});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
