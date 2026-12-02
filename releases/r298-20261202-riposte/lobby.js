import {createArrivalShowcase} from './arrival-showcase186.js?v=241';
import {getLoadingScreen} from './loading-screen.js?v=39';
import {createMotionPreview} from './motion-preview.js?v=mobile2';
import {characterMotion} from './character-motion.js?v=novice174';
import {validateAppearance} from './appearance-state.js';
import {customizeAtlas} from './character-appearance.js?v=41';
import {progression,jobFor,CLASS_LEVEL,advanceReady} from './advancement.js?v=73';
import {CLASSES,getClass,className,atlasPath} from './classes.js?v=novice174';
import {lobbyPose,fetchCharacterPreviews,previewStatus} from './lobby-preview240.js';
import {createLandscapeGuard} from './mobile-layout.js?v=login158';
import {connectFirebase,deadline} from './firebase-client.js';
import {SERVERS,CHANNELS,CHANNEL_KEY,normalizeChannel,ENTRY_KEY,CHARACTER_SLOTS} from './realm-state.js?v=62';
import {createRealmStore} from './realm-store.js?v=surfaces222';
import {multiplayerURL,wakeServer} from './multiplayer-config.js?v=28';
import {ensureConsent} from './consent.js?v=1';
import {inspectGoogleSwitch,signInExistingGoogle} from './account-login296.js?v=296';
import {statPath,STATS,STAT_LABEL,STAT_HINT,statPoints,normalizeStats,normalizeGear,deriveStats} from './character-stats.js?v=tier167';
import {statTip} from './stat-tips.js?v=tips210';
wakeServer();
const $=id=>document.getElementById(id);
$('replay-login')?.addEventListener('click',()=>{document.body.classList.remove('login-new-player','login-replay');void $('login-screen').offsetWidth;document.body.classList.add('login-replay');});
createLandscapeGuard({allowPortrait:true});
let connection=null,catalog=null,owner=null,store=null,selected=null,record=null,busy=false,screen='login',selectedClass='novice',previewGender='male',previewTime=0;
let roster=[],selectedChannel=normalizeChannel(typeof sessionStorage!=='undefined'?sessionStorage.getItem(CHANNEL_KEY):1);
let currentStatusView=null,activeTipKey=null,characterPreviews=new Map(),previewRequest=0;
async function refreshPreviews(){
 const request=++previewRequest;characterPreviews=new Map();if(!store?.cloud)return;
 const requestedOwner=owner;
 try{const values=await fetchCharacterPreviews(connection,multiplayerURL());if(owner===requestedOwner&&request===previewRequest)characterPreviews=values;}catch{}
}

const say=text=>$('lobby-status').textContent=text;
const lobbyMotion=createMotionPreview($('hero-preview'),{authoredRun:true}),arrival=createArrivalShowcase($('arrival-showcase'));
$('explore-paths').onclick=()=>arrival.open();

const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
function readCharacterStatus(rec){
 if(rec&&store?.cloud){const saved=characterPreviews.get(rec.slotId);return saved?previewStatus(saved):null;}
 const classId=rec?.character?.classId??selectedClass??'novice';
 const level=rec?progression(rec.state.traveler).level:1;
 const path=statPath(rec?.character??{classId});
 let raw=null;
 if(rec){
  try{
   raw=JSON.parse(localStorage.getItem('ayothaya-status:'+(rec.serverId||selected||'server-1')+':'+rec.slotId))
    ??JSON.parse(localStorage.getItem('ayothaya-status:local:'+rec.slotId));
  }catch{}
 }
 const validPath=!raw?.path||raw.path===path;
 const stats=normalizeStats(rec?.stats??rec?.state?.stats??(validPath?raw?.stats:null));
 const gear=normalizeGear(rec?.gear??rec?.state?.gear??raw?.gear);
 const reborn=Math.max(0,(rec?.rebirth??rec?.state?.rebirth??raw?.rebirth??0)|0);
 const who={classId,level,reborn};
 const points=Math.max(0,statPoints(stats,level,reborn));
 const derived=deriveStats({...who,stats,gear});
 return {who,stats,gear,points,derived};
}
function hideLobbyTip(){
 const tip=$('lobby-stat-tip');
 if(tip)tip.hidden=true;
 activeTipKey=null;
}
function showLobbyTip(item){
 const stat=item?.dataset?.stat,tip=$('lobby-stat-tip'),card=$('lobby-character-stats');
 if(!stat||!tip||!card||!currentStatusView)return;
 const v=currentStatusView,t=statTip(stat,{who:v.who,stats:v.stats,gear:v.gear}),rules=el('ul');
 for(const line of t.rules)rules.append(el('li',line));
 const prefix=item.dataset.derivedLabel?item.dataset.derivedLabel+' · ':'';
 tip.replaceChildren(el('strong',prefix+t.title+' · '+STAT_HINT[stat]),rules);
 if(t.gains.length){
  const gains=el('p',null,'stat-tip-gains');
  gains.append(el('small','อัปอีก 1 แต้มตอนนี้ได้'),...t.gains.map(([k,n])=>el('span',k+' '+n)));
  tip.append(gains);
 }
 tip.append(el('p',t.raise,'stat-tip-cost'));
 activeTipKey=(item.dataset.derivedLabel||'')+':'+stat;
 tip.hidden=false;
 const cardRect=card.getBoundingClientRect(),itemRect=item.getBoundingClientRect();
 const lobbyRect=document.querySelector('.lobby-card')?.getBoundingClientRect()??cardRect;
 const tipHeight=tip.offsetHeight||136;
 const roomBelow=lobbyRect.bottom-itemRect.bottom-10;
 const top=roomBelow<tipHeight&&(itemRect.top-lobbyRect.top)>tipHeight
  ?(itemRect.top-cardRect.top-tipHeight-6)
  :(itemRect.bottom-cardRect.top+6);
 tip.style.top=Math.round(top)+'px';
}
function renderCharacterStats(){
 const card=$('lobby-character-stats'),statList=$('lobby-stats'),derivedList=$('lobby-derived'),pts=$('lobby-stat-points');
 if(!card||!statList||!derivedList||!pts)return;
 const targetParent=record?$('existing-character'):$('character-form');
 const anchor=record?$('existing-detail')?.nextSibling:$('create-character');
 if(targetParent&&anchor&&card.nextSibling!==anchor)targetParent.insertBefore(card,anchor);
 const v=readCharacterStatus(record);
 currentStatusView=v;
 card.querySelector('.lobby-stats-head').hidden=!v;statList.hidden=!v;derivedList.hidden=!v;
 let pending=card.querySelector('.preview-status-message');
 if(!pending){pending=el('p','โหลดข้อมูลตัวละครล่าสุดไม่ได้ กรุณาลองเลือกโลกอีกครั้ง','preview-status-message');card.append(pending);}
 pending.hidden=!!v;if(!v){hideLobbyTip();return;}
 pts.textContent='แต้มสถานะ '+v.points;
 const total=v.derived.total??v.stats,reborn=v.derived.rebirthBonus??0;
 const rebirthTag=reborn?` <em class="rebirth-bonus" title="โบนัสจุติถาวร">+${reborn}</em>`:'';
 statList.innerHTML=STATS.map(k=>{
  const bonus=Math.round(((total[k]??v.stats[k])-v.stats[k]-reborn)*100)/100;
  return `<li data-stat="${k}" tabindex="0"><b>${STAT_LABEL[k]}</b><span>${v.stats[k]+rebirthTag}${bonus?` <em>+${bonus}</em>`:''}</span><small>${STAT_HINT[k]}</small></li>`;
 }).join('');
 const d=v.derived,pct=n=>Math.round(n*100)+'%',mainAtk=d.magic?'int':v.who.classId==='hunter'?'dex':'str';
 derivedList.innerHTML=[
  ['HP สูงสุด',d.maxHp,'vit'],
  ['MP สูงสุด',d.maxMp,'int'],
  [d.magic?'MATK':'ATK',d.magic?d.matk:d.atk,mainAtk],
  ['DEF',d.def,'vit'],
  ['หลบหลีก',pct(d.flee),'agi'],
  ['คริติคอล',pct(d.crit),'luk'],
  ['ความเร็วโจมตี',Math.round(100/d.delay)+'%','agi']
 ].map(([k,n,st])=>`<div data-stat="${st}" data-derived-label="${k}" tabindex="0"><dt>${k}</dt><dd>${n}</dd></div>`).join('');
 hideLobbyTip();
}
const statsCard=$('lobby-character-stats');
if(statsCard){
 statsCard.addEventListener('pointerover',e=>{if(e.pointerType!=='touch')showLobbyTip(e.target.closest('[data-stat]'));});
 statsCard.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')hideLobbyTip();});
 statsCard.addEventListener('focusin',e=>showLobbyTip(e.target.closest('[data-stat]')));
 statsCard.addEventListener('focusout',hideLobbyTip);
 statsCard.addEventListener('click',e=>{
  const item=e.target.closest('[data-stat]');if(!item)return;
  const key=(item.dataset.derivedLabel||'')+':'+item.dataset.stat;
  if(activeTipKey===key)hideLobbyTip();else showLobbyTip(item);
 });
}

// 0.113 the dressing room is off for now: new characters take the default look, saved looks still show in the preview
const atlases=new Map();let atlasToken=0;
async function drawAtlas(){
 const token=++atlasToken,id=selectedClass,src=atlasPath(id);
 const available=!record||!store?.cloud||characterPreviews.has(record.slotId);$('hero-preview').style.visibility=available?'':'hidden';if(!available)return;
 if(!atlases.has(src))atlases.set(src,new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src;}));
 try{const img=await atlases.get(src);if(token===atlasToken)lobbyMotion.setSource(customizeAtlas(img,validateAppearance(record?.character.appearance),id),previewGender,id,characterPreviews.get(record?.slotId)?.equipment??record?.equipment);}catch{atlases.delete(src);}
}
function show(next){hideLobbyTip();screen=next;arrival.setScreen(next);document.body.dataset.screen=next;for(const s of ['login','servers','character'])$(s+'-screen').hidden=s!==next;document.querySelectorAll('[data-step]').forEach(el=>next===el.dataset.step?el.setAttribute('aria-current','step'):el.removeAttribute('aria-current'));$(next+'-screen').querySelector('h2').focus();say('');}
function lock(value){busy=value;document.querySelectorAll('#profession-options input,[name=gender],.server,#create-character,#enter-world,#back-servers,#back-login,#login-google,#login-guest,#login-quick,#link-google,#identity-link,#switch-account,#continue-account,#change-class,#delete-character,.character-slot').forEach(b=>b.disabled=value);}
function report(error){
 const code=error.code||error.message;
 const messages={'world-reset':'กำลังรีเซ็ตโลกก่อนเปิด CBT · กรุณารอแล้วลองอีกครั้ง','slots-full':'ครบ 5 ตัวละครแล้ว','class-locked':'ต้องให้ Job ผู้ฝึกตนตัน (Job 10) ก่อนเลือกอาชีพ','class-final':'เลือกอาชีพแล้ว ไม่สามารถเปลี่ยนสายได้','job-locked':'ต้องให้ Job อาชีพตัน (Job 40) ก่อนเป็น Master','job-final':'เลือกสาย Master แล้ว','save-conflict':'มีข้อมูลใหม่จากอีกหน้าต่าง กรุณาโหลดหน้าใหม่','player-online':'ตัวละครในบัญชีนี้ยังอยู่ในเกม ออกจากเกมแล้วรอสักครู่ค่อยลบ','character-not-found':'ไม่พบตัวละครนี้แล้ว ลองโหลดหน้าใหม่','bad-token':'การล็อกอินหมดอายุ กรุณาโหลดหน้าใหม่'};if(messages[code]){say(messages[code]);return;}
 say(code==='character-exists'?'มีตัวละครในเซิร์ฟเวอร์นี้แล้ว กดเปลี่ยนเซิร์ฟเวอร์แล้วเลือกอีกครั้ง':code==='auth/popup-blocked'?'กรุณาอนุญาตป๊อปอัป แล้วกด Google อีกครั้ง':code==='auth/popup-closed-by-user'?'ยังไม่ได้ล็อกอิน ลองใหม่ได้ครับ':code==='permission-denied'?'ยังเข้าถึงเซฟไม่ได้ กรุณาลองอีกครั้ง':String(code).startsWith('ชื่อ')||String(code).startsWith('กรุณา')?code:'เชื่อมต่อไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง');
}
const catalogReady=fetch('./maps/world.json?v=108.3').then(r=>{if(!r.ok)throw new Error('catalog');return r.json();}).then(v=>catalog=v);
catalogReady.catch(()=>say('โหลดข้อมูลโลกไม่ได้ กรุณาโหลดหน้าใหม่'));
// 0.112.7 quick play: a Firebase anonymous account plays online like a Google one (same saves, same server). Linking
// Google later keeps the same uid, so every character stays. Signing out of an unlinked account loses it for good.
const anon=()=>!!connection?.auth.currentUser?.isAnonymous;
function showIdentity(){
 const u=connection?.auth.currentUser;
 $('identity').textContent=owner==='guest'?'โหมดออฟไลน์ · เซฟบนเครื่องนี้':anon()?'ผู้เล่นใหม่ · ยังไม่ผูก Google':u?.displayName||'นักเดินทาง';
 $('identity-link').hidden=!(owner&&owner!=='guest'&&anon());
}
async function linkGoogle(){
 if(!connection||busy||!anon())return;const provider=new connection.sdk.GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});lock(true);
 try{const r=await connection.sdk.linkWithPopup(connection.auth.currentUser,provider);say('ผูกบัญชี Google แล้ว · '+(r.user.displayName||r.user.email||'')+' · ตัวละครทั้งหมดอยู่ครบ');showIdentity();setButtons();}
 catch(e){if(e.code==='auth/credential-already-in-use'||e.code==='auth/email-already-in-use')say('บัญชี Google นี้เคยใช้กับเกมแล้ว · กลับหน้าบัญชีแล้วกด เข้าสู่บัญชี Google เดิม เพื่อโหลดตัวละครของบัญชีนั้น');else report(e);}
 finally{lock(false);}
}
function setButtons(){
 const u=connection?.auth.currentUser;$('continue-account').hidden=!u;$('switch-account').hidden=!u||u.isAnonymous;$('login-google').hidden=!!u&&!u.isAnonymous;
 $('login-quick').hidden=!!u;$('link-google').hidden=!(u&&u.isAnonymous);
 $('google-account-help').hidden=!!u&&!u.isAnonymous;
}
async function selectIdentity(id){
 // 0.117 online accounts (Google or quick play) accept the terms and privacy policy once per version
 if(id!=='guest'){lock(true);const ok=await ensureConsent(connection?.auth.currentUser).catch(()=>false);lock(false);if(!ok){say('ต้องยอมรับข้อกำหนดและนโยบายความเป็นส่วนตัวก่อนเล่นออนไลน์ · หรือเลือกเล่นออฟไลน์บนเครื่องนี้');return;}}
 lock(true);say('กำลังเตรียมรายชื่อเซิร์ฟเวอร์…');
 try{await catalogReady;owner=id;characterPreviews=new Map();store=createRealmStore({connection,owner,catalog});showIdentity();show('servers');}
 catch(e){report(e);}finally{lock(false);}
 // one world only: skip the world picker (it comes back when a second server is listed)
 if(screen==='servers'&&worlds.length===1)await openWorld(worlds[0]);
}
async function setup(){
 try{
  connection=await deadline(connectFirebase());$('login-google').disabled=false;$('retry-connection').hidden=true;
  const user=connection.auth.currentUser;$('login-quick').disabled=false;setButtons();
  document.body.classList.toggle('login-new-player',!user);
  if(screen==='login')say(user?(user.isAnonymous?'ยินดีต้อนรับกลับ · บัญชีนี้ยังไม่ผูก Google':'ยินดีต้อนรับกลับ '+(user.displayName||'นักเดินทาง')):'');
  connection.sdk.onAuthStateChanged(connection.auth,u=>{if(owner&&owner!=='guest'&&u?.uid!==owner)location.replace('./play.html');});
 }catch(e){if(screen==='login'){report(e);$('retry-connection').hidden=false;}}
}
$('retry-connection').onclick=()=>location.reload();setup();
async function enterExistingGoogle(approval){
 if(!connection||busy)return;lock(true);
 try{const result=await signInExistingGoogle(connection,approval);setButtons();await selectIdentity(result.user.uid);}
 catch(e){if(e.message==='check-expired'||e.message==='account-changed')say('บัญชีมีการเปลี่ยนแปลงหรือผลตรวจหมดอายุ · กดเข้าสู่บัญชี Google เดิมอีกครั้ง');else report(e);}
 finally{lock(false);setButtons();}
}
let googleApproval=null,googleCheck=0;
const googleDialog=$('google-switch-dialog');
function endGoogleCheck(){googleCheck++;googleApproval=null;lock(false);}
googleDialog.addEventListener('cancel',endGoogleCheck);
$('google-switch-cancel').onclick=()=>{endGoogleCheck();googleDialog.close();};
$('google-switch-confirm').onclick=()=>{const approval=googleApproval;if(!approval?.allowed)return;endGoogleCheck();googleDialog.close();enterExistingGoogle(approval);};
async function checkGoogleSwitch(){
 const check=++googleCheck;googleApproval=null;lock(true);
 $('google-switch-confirm').hidden=true;$('google-switch-retry').hidden=true;
 $('google-switch-status').textContent='กำลังตรวจตัวละครของบัญชีชั่วคราว…';
 try{
  const approval=await inspectGoogleSwitch(connection);
  if(check!==googleCheck||!googleDialog.open)return;
  googleApproval=approval;
  $('google-switch-status').textContent=approval.allowed
   ?'บัญชีชั่วคราวนี้ยังไม่มีตัวละคร · เลือก Google ที่เคยเล่นเพื่อโหลดตัวละครเดิม หากยกเลิกจะยังอยู่บัญชีปัจจุบัน'
   :'บัญชีชั่วคราวนี้มีตัวละครอยู่ · กรุณาผูก Google ที่ยังไม่เคยใช้กับเกมให้บัญชีนี้ก่อนสลับ เพื่อรักษาการเข้าถึงตัวละคร';
  $('google-switch-confirm').hidden=!approval.allowed;
 }catch{
  if(check!==googleCheck||!googleDialog.open)return;
  $('google-switch-status').textContent='ยังตรวจตัวละครไม่ได้ จึงยังไม่สลับบัญชี · ลองตรวจอีกครั้งหรือกลับไปเล่นบัญชีปัจจุบัน';
  $('google-switch-retry').hidden=false;
 }
}
$('google-switch-retry').onclick=checkGoogleSwitch;
$('login-google').onclick=()=>{if(!connection||busy)return;if(!anon()){enterExistingGoogle();return;}googleDialog.showModal();checkGoogleSwitch();};
$('continue-account').onclick=()=>selectIdentity(connection.auth.currentUser.uid);
$('login-guest').onclick=()=>selectIdentity('guest');
$('login-quick').onclick=async()=>{
 if(!connection||busy)return;lock(true);
 try{const r=await connection.sdk.signInAnonymously(connection.auth);setButtons();await selectIdentity(r.user.uid);}
 catch(e){if(e.code==='auth/operation-not-allowed'||e.code==='auth/admin-restricted-operation')say('ยังเปิดโหมดเล่นทันทีไม่ได้ · ใช้ Google หรือเล่นออฟไลน์ไปก่อน');else report(e);}
 finally{lock(false);}
};
$('link-google').onclick=linkGoogle;$('identity-link').onclick=linkGoogle;
$('switch-account').onclick=async()=>{if(busy)return;if(anon()&&!confirm('บัญชีนี้ยังไม่ได้ผูก Google · ถ้าออกตอนนี้ ตัวละครทั้งหมดในบัญชีนี้จะหายถาวร · กด ยกเลิก แล้วผูก Google ก่อน หรือกด ตกลง เพื่อออกเลย'))return;lock(true);try{await connection.sdk.signOut(connection.auth);sessionStorage.removeItem(ENTRY_KEY);location.replace('./play.html');}catch(e){report(e);lock(false);}};
$('back-login').onclick=()=>{if(!busy){owner=null;show('login');setup();}};
$('back-servers').onclick=()=>{if(!busy)worlds.length===1?$('back-login').onclick():show('servers');};
function preview(gender=previewGender){
 previewGender=gender;const c=getClass(selectedClass),art=$('hero-preview');
 art.className='hero-art rig-preview '+gender;art.style.backgroundImage='url("'+atlasPath(c.id)+'")';art.style.setProperty('--row',gender==='female'?'100%':'0%');art.setAttribute('aria-label',className(c.id,gender)+' · '+(gender==='female'?'หญิง':'ชาย'));
 $('class-name').textContent=c.icon+' '+className(c.id,gender);$('class-description').textContent=c.description;$('class-badge').textContent=c.role;
 const canChoose=false; // Class changes now belong to the teachers' in-world trials.
 $('profession-options').hidden=!canChoose;
 $('change-class').hidden=!canChoose||selectedClass===record.character.classId;$('enter-world').hidden=!!record&&selectedClass!==record.character.classId;
 document.querySelectorAll('[name=profession]').forEach(el=>el.checked=el.value===selectedClass);
 renderCharacterStats();
 drawAtlas();previewTime=0;
}
for(const c of CLASSES){const label=document.createElement('label');label.className='class-option';const radio=document.createElement('input');radio.type='radio';radio.name='profession';radio.value=c.id;radio.checked=c.id===selectedClass;radio.addEventListener('change',()=>{selectedClass=c.id;preview();});const text=document.createElement('span');text.textContent=c.name;const icon=document.createElement('b');icon.textContent=c.icon;label.append(radio,icon,text);$('class-options').append(label);}

let previewLast=0;const reduced=matchMedia('(prefers-reduced-motion:reduce)');
let lastRigDraw=0;
function animatePreview(ms){const dt=Math.min(.05,(ms-previewLast)/1000);previewLast=ms;
 if(!document.hidden&&screen==='character'){
 previewTime+=dt;
 const state=lobbyPose(previewTime,selectedClass,reduced.matches);
 if(ms-lastRigDraw>=1000/30){lastRigDraw=ms;lobbyMotion.draw(characterMotion({...state,classId:selectedClass,reduced:reduced.matches}));}
 $('hero-preview').dataset.pose=state.mode;
 }requestAnimationFrame(animatePreview);
}requestAnimationFrame(animatePreview);
preview();
document.querySelectorAll('[name=gender]').forEach(input=>input.addEventListener('change',()=>preview(input.value)));
function drawRoster(){
 $('slot-count').textContent=roster.length+' / 5';$('character-slots').replaceChildren();
 for(const id of CHARACTER_SLOTS){
  let row=roster.find(r=>r.slotId===id),button=document.createElement('button');button.type='button';button.className='character-slot';button.setAttribute('aria-pressed',String(row?.slotId===record?.slotId&&!!row));
  if(row){row={...row,character:characterPreviews.get(row.slotId)?.character??row.character};const image=document.createElement('span');image.className='slot-portrait';image.style.backgroundImage='url('+atlasPath(row.character.classId)+')';image.style.backgroundPosition='0 '+(row.character.gender==='female'?'100%':'0%');const name=document.createElement('strong');name.textContent=characterPreviews.get(row.slotId)?.character.name??row.character.name;const detail=document.createElement('small');detail.textContent='Lv. '+(characterPreviews.get(row.slotId)?.level??progression(row.state.traveler).level)+' · '+className(row.character.classId,row.character.gender);button.append(image,name,detail);button.setAttribute('aria-label','เลือก '+row.character.name+' '+detail.textContent);}
  else{button.textContent='+ สร้างตัวละคร';button.setAttribute('aria-label','สร้างตัวละครช่อง '+id.slice(-1));}
  button.onclick=()=>{if(busy)return;record=row??null;selected=row?row.serverId:'server-1';displayCharacter();};$('character-slots').append(button);
 }
}
function displayCharacter(){
 if(record){const fresh=characterPreviews.get(record.slotId);if(fresh)record={...record,character:fresh.character,state:{...record.state,mapId:fresh.mapId}};}
 const srv=SERVERS[0];$('realm-caption').textContent=srv.name+' · '+srv.subtitle;
 document.body.dataset.characterMode=record?'select':'create';$('character-form').hidden=!!record;$('existing-character').hidden=!record;$('character-title').textContent=record?'เลือกตัวละคร':'สร้างผู้ฝึกตน';drawRoster();
 $('character-form').hidden=!!record||roster.length>=5;
 $('progression-hint').textContent=!record?'ผู้ฝึกตน → อาชีพที่ Job 10 → Master ที่ Job 40':record.character.jobId?'Master · '+jobFor(record.character.classId,record.character.jobId).name:record.character.classId==='novice'?(advanceReady(record.state.traveler,'novice').ok?'พร้อมรับบททดสอบอาชีพที่ลานครูแห่งอโยธยา':'ฝึก Job ผู้ฝึกตนให้ตัน (Job 10) เพื่อเปลี่ยนอาชีพ'):'อาชีพ '+className(record.character.classId,record.character.gender)+'ฝึก Job ให้ตัน (Job 40) เพื่อรับ Master';
 if(record){selectedClass=record.character.classId;preview(record.character.gender);$('existing-name').textContent=record.character.name+' · Lv. '+(characterPreviews.get(record.slotId)?.level??progression(record.state.traveler).level);$('existing-detail').textContent=(jobFor(record.character.classId,record.character.jobId)?.name??className(record.character.classId,record.character.gender))+' · '+(record.character.gender==='female'?'หญิง':'ชาย')+' · '+(catalog.maps.find(m=>m.id===record.state.mapId)??catalog.maps.find(m=>m.id===catalog.capital)).name;}
 else{$('character-form').reset();selectedClass='novice';preview('male');}
 $('stage-name').textContent=record?.character.name??'';
 renderCharacterStats();
 show('character');
}
$('hero-name').addEventListener('input',()=>{if(!record)$('stage-name').textContent=$('hero-name').value.trim();});
const worlds=document.querySelectorAll('[data-server]');
worlds.forEach(button=>button.onclick=()=>openWorld(button));
async function openWorld(button){
 if(busy)return;lock(true);selected=button.dataset.server||'server-1';selectedChannel=normalizeChannel(button.dataset.channel);try{sessionStorage.setItem(CHANNEL_KEY,String(selectedChannel));}catch{}say('กำลังโหลดตัวละคร…');
 try{await checkWorldReady();roster=await store.list();await refreshPreviews();record=roster[0]??null;if(record)selected=record.serverId;displayCharacter();}catch(e){record=null;report(e);}finally{lock(false);}
}
$('character-form').onsubmit=async event=>{
 event.preventDefault();if(busy)return;lock(true);say('กำลังสร้างตัวละคร…');
 try{await checkWorldReady();record=await store.create(selected,{name:$('hero-name').value,gender:document.querySelector('[name=gender]:checked').value,classId:'novice',appearance:validateAppearance(),jobId:''});roster=await store.list();await refreshPreviews();displayCharacter();say('สร้างตัวละครแล้ว พร้อมออกเดินทาง');}catch(e){report(e);}finally{lock(false);}
};
$('change-class').onclick=async()=>{
 if(!record||busy||selectedClass===record.character.classId)return;lock(true);say('กำลังบันทึกอาชีพ…');
 try{record=await store.changeClass(selected,record,selectedClass);roster=await store.list();await refreshPreviews();displayCharacter();say('เปลี่ยนอาชีพแล้ว · ความคืบหน้าเดิมยังอยู่');}catch(e){report(e);}finally{lock(false);}
};
$('delete-character').onclick=()=>{if(!record||busy)return;$('delete-name').textContent=record.character.name;$('delete-confirm').value='';$('delete-go').disabled=true;$('delete-dialog').showModal();$('delete-confirm').focus();};
$('delete-confirm').oninput=()=>{$('delete-go').disabled=$('delete-confirm').value.trim()!==record?.character.name;};
$('delete-dialog').addEventListener('close',async()=>{
 if($('delete-dialog').returnValue!=='ok'||!record||busy)return;lock(true);say('กำลังลบตัวละคร…');
 try{const name=record.character.name;await store.remove(record);record=null;roster=await store.list();await refreshPreviews();displayCharacter();say('ลบ '+name+' แล้ว');}catch(e){report(e);}finally{lock(false);}
});
$('enter-world').onclick=()=>{
 if(!record||busy)return;
 try{const srv=record.serverId||selected||'server-1';sessionStorage.setItem(CHANNEL_KEY,String(selectedChannel));sessionStorage.setItem(ENTRY_KEY,JSON.stringify({owner,serverId:srv,slotId:record.slotId,channel:selectedChannel}));getLoadingScreen().show(record.state.mapId,{travel:true,message:'กำลังเข้าสู่โลกอโยธยา…'});requestAnimationFrame(()=>location.assign('./game.html?server='+srv+'&channel='+selectedChannel+'&map='+record.state.mapId));}catch{say('กรุณาเปิดอนุญาตพื้นที่เก็บข้อมูลของเบราว์เซอร์เพื่อเข้าเกม');}
};
for(let i=0;i<14;i++){const p=document.createElement('i');p.className='ember';p.style.left=((i*37)%100)+'%';p.style.top=(25+(i*23)%75)+'%';p.style.animationDelay=(-i*.71)+'s';p.style.animationDuration=(7+i%8)+'s';$('embers').append(p);}

addEventListener('pageshow',e=>{if(e.persisted)getLoadingScreen().hide();});
addEventListener('pagehide',e=>{if(!e.persisted)arrival.dispose();});

// Updated lobbies pause creation during the server reset. Existing save transactions also
// reject missing characters; the reset removes legacy migration sources before their slots.
async function checkWorldReady(){
 if(owner==='guest')return;
 const url=multiplayerURL().replace(/^ws/,'http').replace(/\/realtime$/,'/game-status');
 let state;try{const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(3500)});if(r.ok)state=await r.json();}catch{}
 if(state?.maintenance)throw Error('world-reset');
}

addEventListener('focus',async()=>{if(screen!=='character'||busy||!store?.cloud)return;await refreshPreviews();if(screen==='character')displayCharacter();});
