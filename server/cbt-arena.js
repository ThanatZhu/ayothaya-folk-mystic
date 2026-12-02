import {createHash} from 'node:crypto';
import {arenaDay} from '../arena.js';
import {CBT_REWARDS,cbtRewardTier} from '../cbt-event.js';
import {composeMail,deliverMail} from '../mailbox.js';

export const season='cbt-arena-dec26';
export const realmId='server-1';
export const start=Date.parse('2026-12-04T20:00:00+07:00'), end=Date.parse('2027-01-03T20:00:00+07:00');
export const accountKey=uid=>createHash('sha256').update(season+'|'+uid).digest('hex');
export const inSeason=(server,at)=>server===realmId&&at>=start&&at<end;

export function rankings(matches){
 const rows=new Map(), seen=new Set();
 let day, pairs, counts;
 for(const m of [...matches].sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id))){
  if(!inSeason(m.server,m.at)||m.a===m.b||seen.has(m.id))continue;
  seen.add(m.id);
  const today=arenaDay(m.at);
  if(today!==day){day=today;pairs=new Set();counts=new Map();}
  const pair=[m.a,m.b].sort().join('|');
  if(pairs.has(pair)||(counts.get(m.a)??0)>=10||(counts.get(m.b)??0)>=10)continue;
  pairs.add(pair);
  for(const [key,other,name,won] of [[m.a,m.b,m.nameA,!m.draw],[m.b,m.a,m.nameB,false]]){
   counts.set(key,(counts.get(key)??0)+1);
   const r=rows.get(key)??{key,points:0,wins:0,matches:0,opponents:new Set()};
   r.name=name;r.matches++;r.opponents.add(other);if(won){r.points+=3;r.wins++;}else if(m.draw)r.points++;
   rows.set(key,r);
  }
 }
 return [...rows.values()].map(r=>({...r,opponents:r.opponents.size})).sort((a,b)=>b.points-a.points||b.wins-a.wins||b.opponents-a.opponents||a.key.localeCompare(b.key));
}

export function decide(rows,playoff=[]){
 if(!Array.isArray(playoff)||new Set(playoff).size!==playoff.length)throw Error('invalid-playoff');
 const eligible=rows.filter(r=>r.matches>=10&&r.opponents>=5), order=new Map(playoff.map((key,i)=>[key,i]));
 const awards=[];
 for(let i=0;i<eligible.length&&i<9;){
  let j=i+1;const top=eligible[i];
  while(j<eligible.length&&eligible[j].points===top.points&&eligible[j].wins===top.wins&&eligible[j].opponents===top.opponents)j++;
  let group=eligible.slice(i,j);
  if(group.length>1){
   if(group.some(r=>!order.has(r.key)))throw Error('playoff-required');
   group.sort((a,b)=>order.get(a.key)-order.get(b.key));
  }
  for(const row of group.slice(0,9-i))awards.push({key:row.key,name:row.name,rank:awards.length+1});
  i=j;
 }
 return awards;
}

export function awardMailbox(record,rank){
 const award=CBT_REWARDS.arena[cbtRewardTier(rank)];
 if(!award)throw Error('invalid-cbt-rank');
 const mail=composeMail({id:season+'-award',serverId:realmId,title:award.title,body:'ผลจัดอันดับลานประลอง CBT ธันวาคม 2569',attachments:{goldBars:award.goldBars,items:award.items}},end);
 try{return deliverMail(record.mailbox,mail).mailbox;}catch(e){if(e.message==='mailbox-full')return null;throw e;}
}

export function createSeason(store,now=Date.now){
 const pending=new Map();let flushing=null,revision=0,cache=null;
 async function flush(){
  if(flushing)return flushing;
  flushing=(async()=>{for(const [id,m] of pending){await store.putCbtRound(m);pending.delete(id);revision++;cache=null;}})().finally(()=>{flushing=null;});
  return flushing;
 }
 async function board(){
  await flush();
  if(cache&&cache.revision===revision&&now()-cache.at<30000)return cache.rows;
  const rev=revision,rows=rankings(await store.listCbtRounds());
  cache={revision:rev,at:now(),rows};return rows;
 }
 return {flush,record(w,l,draw,id,at){
  if(!inSeason(w.serverId,at)||w.serverId!==l.serverId||w.uid===l.uid)return;
  pending.set(id,{id,at,server:w.serverId,a:accountKey(w.uid),b:accountKey(l.uid),nameA:w.character.name,nameB:l.character.name,draw:!!draw});
  return flush();
 },board,async settle(playoff){
  if(now()<end)throw Error('season-open');
  const prior=await store.getCbtDecision();if(prior)return prior;
  await flush();
  const decision={at:now(),awards:decide(rankings(await store.listCbtRounds()),playoff)};
  return store.sealCbt(decision);
 }};
}
