import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {RealmServer} from '../server/realm.js';
import {LocalStore} from '../server/storage.js';
import {ARENA_MAP} from '../server/arena-rooms166.js';
import {rankedRound} from './helpers/ranked223.mjs';
import {initialSave} from '../realm-state.js';
import {mailboxAction} from '../mailbox.js';
import {accountKey,createSeason,decide,rankings,start,end,season} from '../server/cbt-arena.js';

test('queue results reach CBT standings, sealed awards and one mailbox claim after restart',async t=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'ayothaya-cbt-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 let store=await new LocalStore(dir).init(),time=start;
 const accounts=[];for(const name of ['Manop','Somchai','Ratana','Niran','Mali','Dara'])accounts.push(await store.createLocal({name}));
 const map={id:'town',safe:true,nav:{zones:[{x:-40,z:-40,w:80,d:80}],obstacles:[],props:[]},spawn:{x:0,z:0},mobs:[]};
 const realm=new RealmServer({catalog:{capital:'town',maps:[map,{...map,id:ARENA_MAP,safe:false}]},now:()=>time});
 let event=createSeason(store,()=>time);
 realm.onCbtRound=(...args)=>event.record(...args);
 const players=accounts.map(({uid,record})=>realm.join({uid,serverId:'server-1',slotId:'slot-1',record:{...record,state:initialSave()},send:()=>{}}));
 for(let day=0;day<2;day++){
  time=start+day*86400000;
  for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){
   const result=rankedRound(realm,players[i],players[j]);players[i]=result.a;players[j]=result.b;time++;
  }
 }
 await event.flush();
 assert.deepEqual((await event.board()).map(r=>r.points),[30,24,18,12,6,0]);
 await assert.rejects(event.settle(),/season-open/);
 time=end+1;t.mock.method(Date,'now',()=>time);
 store=await new LocalStore(dir).init();event=createSeason(store,()=>time);
 const decided=await event.settle();
 assert.equal(decided.awards[0].key,accountKey(accounts[0].uid));
 assert.deepEqual(await event.settle(),decided);
 const identity={uid:accounts[0].uid,serverId:'server-1',slotId:'slot-1'};
 const session=await store.acquire(identity,'a');
 const take=r=>mailboxAction(r,{type:'mailClaim',mailId:season+'-award'},[],time);
 const received=take(session.record);assert.equal(received.petCollection.balance,2000);assert.equal(received.bag.items['lek-lai'],10);
 await store.checkpoint(session,received,{release:true});
 const next=await (await new LocalStore(dir).init()).acquire(identity,'b');
 assert.equal(next.record.mailbox.messages.length,1);assert.deepEqual(take(next.record).bag,received.bag);assert.equal(take(next.record).petCollection.balance,2000);
});
test('CBT filters date, realm, self, replay, daily pair and account cap; tied prizes require playoff',()=>{
 const base={server:'server-1',at:start,id:'one',a:'a',b:'b',nameA:'A',nameB:'B',draw:false};
 const seeds=[base,base,{...base,id:'self',b:'a'},{...base,id:'early',at:start-1},{...base,id:'late',at:end},{...base,id:'wrong',server:'server-2'},{...base,id:'repeat',at:start+1}];
 const matches=Array.from({length:10},(_,i)=>({...base,id:'m'+i,b:'b'+i,at:start+2+i,draw:true}));
 const top=rankings([...seeds,...matches]).find(r=>r.key==='a');
 assert.equal(top.matches,10);assert.equal(top.points,12);assert.equal(top.opponents,10);
 const tied=[top,{...top,key:'x'}];assert.throws(()=>decide(tied),/playoff/);assert.equal(decide(tied,['x','a'])[0].key,'x');
});
