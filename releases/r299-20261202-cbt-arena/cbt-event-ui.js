import {CBT_EVENT,CBT_REWARDS,CBT_IDEAS,CBT_ARENA_RULES,cbtPreviewProgress,cbtEntryKey,cbtRewardPulls} from './cbt-event.js?v=162.1';
import {ITEMS,ITEM_ATLAS,ATLASES} from './items.js?v=107';
import {multiplayerURL} from './multiplayer-config.js';
const art='assets/events-cbt162/';
export function createCbtEventUI({game,account={},loading={active:false},autoOpen=true,onOpenHub=null,autoOpenDelay=5000,storage=globalThis.sessionStorage}={}){
 const host=document.getElementById('game-shell')??document.body;
 if(document.getElementById('cbt-event'))return;
 const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('./cbt-event.css?v=cbt172',import.meta.url).href;document.head.append(css);
 const dialog=document.createElement('dialog');dialog.id='cbt-event';dialog.setAttribute('aria-labelledby','cbt-title');
 dialog.innerHTML=`<header class="cbt-header"><div><small>AYOTHAYA · CLOSED BETA TEST</small><h2 id="cbt-title">ตำนานบทแรกของอโยธยา</h2></div><button type="button" id="cbt-close" aria-label="ปิดกิจกรรม CBT">×</button></header><div class="cbt-schedule"><b>ลานประลอง CBT · เซิร์ฟเวอร์ 1</b><span>4 ธ.ค. 2569 – 3 ม.ค. 2570</span><span>เปิดและปิดเวลา 20.00 น. ตามเวลาไทย</span></div><nav class="cbt-tabs" aria-label="รายละเอียดกิจกรรม CBT"><button type="button" data-cbt-tab="overview">ภาพกิจกรรม</button><button type="button" data-cbt-tab="rebirth">จุติขั้นสุดท้าย</button><button type="button" data-cbt-tab="power">อันดับค่าพลัง</button><button type="button" data-cbt-tab="arena">ลานประลอง</button><button type="button" data-cbt-tab="ideas">กิจกรรมเสริม</button></nav><div id="cbt-content" tabindex="0"></div><footer class="cbt-footer"><p>รางวัลและกติกาเป็นข้อเสนอ · ยังไม่เริ่มนับสิทธิ์หรือแจกของ</p><button type="button" id="cbt-return">กลับสู่เกม</button></footer>`;
 host.append(dialog);
 const chip=document.createElement('button');chip.type='button';chip.id='cbt-event-chip';chip.title='กิจกรรม CBT · ดูรายละเอียดและข้อเสนอรางวัล';chip.setAttribute('aria-label',chip.title);chip.setAttribute('aria-controls','cbt-event');chip.innerHTML='<i aria-hidden="true"></i><span>กิจกรรม CBT</span><b data-timer="CBT">CBT</b>';
 const chips=document.getElementById('hud-chips');if(chips)chips.append(chip);
 let tab='overview',previousFocus=null,timer=null,shown=false;
 const content=dialog.querySelector('#cbt-content');
 const list=items=>'<ul>'+items.map(text=>'<li>'+text+'</li>').join('')+'</ul>';
 const goldReward=amount=>`<div class="cbt-gold-reward"><img src="assets/summon147/gold-bars.webp" width="58" height="58" alt="ทองแท่ง"><div><strong>${amount.toLocaleString('th-TH')} ทองแท่ง</strong><small>อัญเชิญกาชาสัตว์เลี้ยงได้ ${cbtRewardPulls(amount)} ครั้งตามราคาปัจจุบัน</small></div></div>`;
 const itemReward=x=>{const d=ITEMS[x.id],style=`background-image:url(${ATLASES[d.atlas]??ITEM_ATLAS});background-size:600% 400%;background-position:${d.icon%6*20}% ${Math.floor(d.icon/6)/3*100}%`+(d.tint==='violet'?';filter:hue-rotate(215deg) saturate(1.7)':'');return `<li class="cbt-real-item"><i style="${style}" aria-hidden="true"></i><span>${d.name} ×${x.count}</span></li>`;};
 const rewardCards=mode=>`<div class="cbt-reward-grid">${CBT_REWARDS[mode].map(r=>`<article class="cbt-reward-card" data-reward-rank="${r.rank??'complete'}"><span class="cbt-medal">${r.rank?'อันดับ '+r.rank:'จุติครบ 10 ขั้น'}</span><h3>${r.title}</h3>${goldReward(r.goldBars)}${r.items.length?'<ul class="cbt-real-items">'+r.items.map(itemReward).join('')+'</ul>':''}</article>`).join('')}</div>`;
 const draft='<p class="cbt-draft">จำนวนรางวัลยังเป็นข้อเสนอ · ใช้ทองแท่ง ยันต์กันแตก และเหล็กไหลที่ระบบเกมและจดหมายรองรับอยู่แล้ว ไม่มีไอเท็มระดับล่างในชุดรางวัลนี้</p>';
 function render(){
  dialog.dataset.cbtTab=tab;
  dialog.querySelectorAll('[data-cbt-tab]').forEach(b=>{const on=b.dataset.cbtTab===tab;b.setAttribute('aria-pressed',String(on));});
  if(tab==='overview')content.innerHTML=`<section class="cbt-poster" aria-labelledby="cbt-poster-title"><div class="cbt-poster-heading"><small>ร่วมเขียนตำนานบทแรก</small><h3 id="cbt-poster-title">CBT · ผู้บุกเบิกอโยธยา</h3><strong class="cbt-reward-callout">ได้รับรางวัล</strong><span class="cbt-reward-preview">เมื่อทำตามเงื่อนไขกิจกรรม · พรีวิวรางวัลที่เสนอ</span></div><img src="${art}poster-v2.webp" width="2004" height="785" alt="ภาพกิจกรรม CBT: นักอาคมจุติกลางวงดอกบัว แชมป์บนแท่นรางวัล และผู้เล่นประลองดาบ"><div class="cbt-poster-labels"><div><strong>จุติขั้น 10</strong><span>ทุกคนที่ทำถึงเป้าหมาย</span></div><div><strong>อันดับค่าพลัง</strong><span>1 · 2 · 3 · 4–9</span></div><div><strong>ลานประลอง</strong><span>ค้นหาคู่เท่านั้น</span></div></div></section><section class="cbt-intro"><div><small>สามเส้นทาง · หนึ่งตำนาน</small><h3>เล่นในแบบคุณ รับทองแท่งไปเลือกสุ่มเอง</h3><p>จุติให้ถึงขั้นสุดท้าย แข่งค่าพลัง หรือพิสูจน์ฝีมือในสังเวียน รางวัลหลักเป็นทองแท่ง ให้เลือกอัญเชิญกาชาเอง</p></div><img src="${art}icon.webp" width="144" height="144" alt="ตราดอกบัวผู้บุกเบิก CBT"></section><div class="cbt-overview-links"><button type="button" data-open-cbt="rebirth">ดูรางวัลจุติ</button><button type="button" data-open-cbt="power">ดูรางวัลค่าพลัง</button><button type="button" data-open-cbt="arena">ดูรางวัลประลอง</button></div><p class="cbt-note">ลานประลองเปิดตามกำหนดข้างต้น ดูกติกาและอันดับในแท็บประลอง ส่วนกิจกรรมจุติและค่าพลังอยู่ระหว่างพิจารณา</p>`;
  else if(tab==='rebirth'){
   const p=cbtPreviewProgress(game.world?.rebirth??account.data?.rebirth);
   content.innerHTML=`<section class="cbt-section"><small>เป้าหมายส่วนบุคคล · ไม่จำกัดจำนวนผู้สำเร็จ</small><h3>ก้าวข้ามวัฏสงสาร จุติครบขั้น 10</h3><p>ทุกคนที่ทำครบเงื่อนไขในช่วงกิจกรรมมีสิทธิ์รับรางวัล ไม่ได้จำกัดเฉพาะคนที่ถึงก่อน</p><div class="cbt-progress"><span>จุติปัจจุบันของตัวละคร</span><b>${p.current} / ${p.target}</b><progress value="${p.current}" max="10" aria-label="จุติปัจจุบัน ${p.current} จาก 10 ขั้น"></progress><small>แสดงเพื่อทดลองหน้าจอเท่านั้น · แม้ครบแล้วก็ยังไม่บันทึกสิทธิ์ในพรีวิวนี้</small></div>${rewardCards('rebirth')}${draft}<p class="cbt-note">ต้องตรวจเวลาไปถึงจุติขั้น 10 จากการเล่นจริงก่อนสรุประยะเวลากิจกรรม เพื่อให้เป้าหมายทำถึงได้โดยไม่บังคับให้เล่นทั้งวัน</p></section>`;
  }else if(tab==='power')content.innerHTML=`<section class="cbt-section"><small>อันดับค่าพลัง CBT</small><h3>เก้าขุนพลแห่งอโยธยา</h3><p>เสนอให้ใช้ค่าพลังจากเซิร์ฟเวอร์ ณ เวลาปิดกิจกรรม และเลือกตัวละครที่ดีที่สุดเพียง 1 ตัวต่อบัญชีในหมวดนี้ ไม่รวมบัญชีทีมงานหรือตัวละครทดสอบของทีม</p>${rewardCards('power')}${draft}<p class="cbt-note">ยังไม่กำหนดเวลาปิดกิจกรรม จึงยังไม่มีการล็อกอันดับ CBT · ไม่ใช้ตัวเลขอันดับปัจจุบันเป็นผลตัดสิน</p></section>`;
    else if(tab==='arena'){
   content.innerHTML=`<section class="cbt-section"><h3>ลานประลอง CBT · เซิร์ฟเวอร์ 1</h3><p>เข้าลานประลองแล้วเลือกค้นหาคู่ ตั้งแต่ 4 ธ.ค. 2569 เวลา 20.00 น. ถึงก่อน 3 ม.ค. 2570 เวลา 20.00 น. ตามเวลาไทย หลังทีมงานยืนยันผล ให้เข้าเซิร์ฟเวอร์ 1 อีกครั้งเพื่อรับจดหมายรางวัล</p><h4>คะแนนสะสม</h4><div data-cbt-board aria-live="polite">กำลังโหลดอันดับ…</div><h4>กติกา</h4>${list(CBT_ARENA_RULES.map(rule=>rule.replace('เสนอให้','')))}${rewardCards('arena')}</section>`;
   const board=content.querySelector('[data-cbt-board]'), url=new URL('/cbt-arena',multiplayerURL().replace(/^ws/,'http'));
   fetch(url,{cache:'no-store'}).then(async response=>{
    if(!response.ok)throw Error();
    const {rows}=await response.json();
    if(!rows.length){board.textContent='ยังไม่มีแมตช์ที่นับคะแนน';return;}
    const ranking=document.createElement('ol');
    for(const {name,points,matches,opponents} of rows){const line=document.createElement('li');line.textContent=name+' · '+points+' คะแนน · '+matches+' แมตช์ · คู่แข่ง '+opponents+' คน';ranking.append(line);}
    board.replaceChildren(ranking);
   }).catch(()=>{board.textContent='โหลดอันดับไม่ได้ ลองเปิดแท็บประลองอีกครั้ง';});
  }
  else content.innerHTML=`<section class="cbt-section"><small>ข้อเสนอเพิ่มเติม · ยังไม่ได้เปิดรับสิทธิ์</small><h3>คนไม่แข่งอันดับ ก็เป็นผู้บุกเบิกได้</h3><div class="cbt-idea-grid">${CBT_IDEAS.map((idea,i)=>`<article class="cbt-reward-card"><span class="cbt-medal">ข้อเสนอ ${i+1}</span><h3>${idea.title}</h3><p>${idea.goal}</p><strong>รางวัลที่เสนอ</strong>${goldReward(idea.goldBars)}<small>${idea.why}</small></article>`).join('')}</div><aside class="cbt-note"><strong>แนวทางรับรางวัล</strong><p>เสนอให้เก็บสิทธิ์ตามบัญชีและส่งทางจดหมายตอนเปิดจริง ให้ผู้เล่นรับทองแท่งไปเลือกสุ่มกาชาเอง วันแจกและรายการรางวัลต้องยืนยันก่อนประกาศใช้</p></aside></section>`;
  content.scrollTop=0;content.querySelectorAll('[data-open-cbt]').forEach(b=>b.onclick=()=>choose(b.dataset.openCbt));
 }
 function choose(next){tab=next;render();}
 function open(details=false){if(onOpenHub&&details!==true){onOpenHub();return;}if(dialog.open)return;previousFocus=document.activeElement;game.clearInput?.();dispatchEvent(new CustomEvent('hud-panel-opening',{detail:dialog.id}));tab='overview';render();dialog.showModal();dialog.querySelector('#cbt-close').focus({preventScroll:true});}
 function close(){dialog.close();}
 addEventListener('open-cbt-details242',()=>open(true));
 chip.onclick=open;dialog.querySelector('#cbt-close').onclick=close;dialog.querySelector('#cbt-return').onclick=close;
 dialog.querySelectorAll('[data-cbt-tab]').forEach(b=>b.onclick=()=>choose(b.dataset.cbtTab));
 dialog.addEventListener('close',()=>{game.clearInput?.();if(previousFocus?.isConnected&&!previousFocus.closest('[inert]'))previousFocus.focus({preventScroll:true});});
 for(const type of ['pointerdown','pointerup','click'])dialog.addEventListener(type,e=>e.stopPropagation());
 const entry=(()=>{try{return JSON.parse(sessionStorage.getItem('ayothaya-entry-v1'))??{};}catch{return {};}})(),key=cbtEntryKey(entry);
 let alreadySeen=false;try{alreadySeen=storage?.getItem(key)==='1';}catch{}
 // Existing login gifts open during the first four seconds. Let them finish first.
 const notBefore=performance.now()+autoOpenDelay;
 const canOpen=()=>performance.now()>=notBefore&&!loading.active&&!document.hidden&&!account.paused&&game.canUseActions!==false&&!document.querySelector('dialog[open],#account-panel[data-blocking="true"]')&&(!account.cloud||game.online)&&!host.inert;
 if(autoOpen&&!alreadySeen){timer=setInterval(()=>{if(shown||!canOpen())return;shown=true;clearInterval(timer);try{storage?.setItem(key,'1');}catch{}open();},650);}
 const dispose=()=>clearInterval(timer);addEventListener('pagehide',dispose,{once:true});
 return {open,close,dialog,chip,dispose};
}
