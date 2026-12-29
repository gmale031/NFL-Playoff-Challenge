import {before,after,beforeEach,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertFails,assertSucceeds,type RulesTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,collection,getDoc,getDocs,setDoc,updateDoc,writeBatch,serverTimestamp,Timestamp,type Firestore} from 'firebase/firestore';
let env:RulesTestEnvironment;
const invite='demo_invite_code_long_123';
const roster={qb:'QB',rb1:'RB',rb2:'RB',wr1:'WR',wr2:'WR',wr3:'WR',te:'TE',k:'K',def:'DEF'};
const picks=Object.keys(roster);
const fs=(uid?:string)=>uid?env.authenticatedContext(uid).firestore():env.unauthenticatedContext().firestore();
const lineup=(db:Firestore,uid='alice',round='WC')=>doc(db,'rounds',round,'lineups',uid);
const payload=(choices=picks)=>({picks:choices,updatedAt:serverTimestamp()});
const setupRound=(db:Firestore,state:string,delta:number)=>setDoc(doc(db,'rounds','WC'),{
 state,opensAt:Timestamp.fromMillis(Date.now()-60000),locksAt:Timestamp.fromMillis(Date.now()+delta)
});
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-nfl-playoff',firestore:{rules:readFileSync('firestore.rules','utf8')}})});
after(async()=>{await env?.cleanup()});
beforeEach(async()=>{
 await env.clearFirestore();
 await env.withSecurityRulesDisabled(async context=>{
  const db=context.firestore();
  const batch=writeBatch(db);
  for(const id of ['alice','bob','admin']){
   batch.set(doc(db,'memberships',id),{invite});
   batch.set(doc(db,'profiles',id),{name:id});
  }
  batch.set(doc(db,'admins','admin'),{enabled:true});
  batch.set(doc(db,'invites',invite),{enabled:true});
  batch.set(doc(db,'rounds','WC'),{state:'OPEN',opensAt:Timestamp.fromMillis(Date.now()-60000),locksAt:Timestamp.fromMillis(Date.now()+600000)});
  batch.set(doc(db,'rounds','WC','catalog','positions'),{positions:roster});
  for(const [id,position] of Object.entries(roster))batch.set(doc(db,'players',id),{name:id,team:'TEST',position});
  batch.set(lineup(db,'bob'),{picks,updatedAt:Timestamp.now()});
  await batch.commit();
 });
});
test('anonymous or non-member cannot browse competition; invite document stays private',async()=>{
 await assertFails(getDocs(collection(fs(),'profiles')));
 await assertFails(getDocs(collection(fs('stranger'),'players')));
 await assertFails(getDoc(doc(fs('alice'),'invites',invite)));
 await assertSucceeds(getDocs(collection(fs('alice'),'profiles')));
});
test('joining requires a real enabled invite and the same user; public profile contains only display name',async()=>{
 const db=fs('new-user');
 const bad=writeBatch(db);
 bad.set(doc(db,'memberships','new-user'),{invite:'totally_wrong_invite_1234'});
 bad.set(doc(db,'profiles','new-user'),{name:'New'});
 await assertFails(bad.commit());
 await assertFails(setDoc(doc(db,'profiles','new-user'),{name:'New'}));
 const good=writeBatch(db);
 good.set(doc(db,'memberships','new-user'),{invite});
 good.set(doc(db,'profiles','new-user'),{name:'New'});
 await assertSucceeds(good.commit());
 await assertSucceeds(getDocs(collection(db,'players')));
 await assertFails(getDoc(doc(fs('alice'),'memberships','new-user')));
 await assertFails(updateDoc(doc(db,'profiles','new-user'),{email:'private@sample.test'}));
});
test('user may save only own team, not another user or extra scoring fields',async()=>{
 const db=fs('alice');
 await assertSucceeds(setDoc(lineup(db),payload()));
 await assertFails(setDoc(lineup(db,'bob'),payload()));
 await assertFails(setDoc(lineup(db),{...payload(),points:9999}));
 await assertFails(setDoc(doc(db,'admins','alice'),{enabled:true}));
});
test('invalid count, duplicates, positions and unavailable players rejected',async()=>{
 const db=fs('alice');
 await assertFails(setDoc(lineup(db),payload(picks.slice(1))));
 await assertFails(setDoc(lineup(db),payload(['qb','rb1','rb1','wr1','wr2','wr3','te','k','def'])));
 await assertFails(setDoc(lineup(db),payload(['rb1','qb','rb2','wr1','wr2','wr3','te','k','def'])));
 await assertFails(setDoc(lineup(db),payload(['absent','rb1','rb2','wr1','wr2','wr3','te','k','def'])));
});
test('own team visible but not other teams until unlocked for reading',async()=>{
 const db=fs('alice');
 await assertSucceeds(setDoc(lineup(db),payload()));
 assert.equal((await assertSucceeds(getDoc(lineup(db)))).exists(),true);
 await assertFails(getDoc(lineup(db,'bob')));
 await assertFails(getDocs(collection(db,'rounds','WC','lineups')));
 // Administrator manually locks the round.
 await assertSucceeds(setupRound(fs('admin'),'LOCKED',600000));
 const result=await assertSucceeds(getDocs(collection(db,'rounds','WC','lineups')));
 assert.equal(result.size,2);
 await assertFails(setDoc(lineup(db),payload()));
});
test('server deadline releases selections and blocks writes without admin interaction',async()=>{
 await env.withSecurityRulesDisabled(context=>setupRound(context.firestore(),'OPEN',-1000));
 const db=fs('alice');
 await assertSucceeds(getDoc(lineup(db,'bob')));
 await assertSucceeds(getDocs(collection(db,'rounds','WC','lineups')));
 await assertFails(setDoc(lineup(db),payload()));
 await assertFails(setupRound(fs('admin'),'OPEN',600000));
 await assertSucceeds(setupRound(fs('admin'),'FINAL',600000));
});
test('only admin can configure rounds and players; selected position cannot change',async()=>{
 const member=fs('alice'),admin=fs('admin');
 await assertFails(setupRound(member,'LOCKED',600000));
 await assertFails(setDoc(doc(member,'players','new-player'),{name:'New',position:'QB',team:'TEST'}));
 await assertSucceeds(setDoc(doc(admin,'players','new-player'),{name:'New',position:'QB',team:'TEST'}));
 await assertFails(updateDoc(doc(admin,'players','new-player'),{position:'WR'}));
 await assertFails(setDoc(doc(admin,'rounds','OTHER'),{state:'DRAFT',opensAt:null,locksAt:null}));
});
test('admin writes valid real stats atomically with the eligibility catalog',async()=>{
 const admin=fs('admin'),member=fs('alice');
 const stats={passingYards:273,passingTD:1,interceptionsThrown:0,fumblesLost:0,twoPoint:0,rushingYards:33,rushingTD:2};
 await assertFails(setDoc(doc(member,'rounds','WC','entries','qb'),{status:'played',stats}));
 await assertFails(setDoc(doc(admin,'rounds','WC','entries','qb'),{status:'played',stats:{passingYards:273}}));
 await assertFails(setDoc(doc(admin,'rounds','WC','entries','qb'),{status:'played',stats:{...stats,passingTD:-1}}));
 await assertFails(setDoc(doc(admin,'rounds','DIV','entries','qb'),{status:'played',stats}));
 const batch=writeBatch(admin);
 batch.set(doc(admin,'rounds','DIV','catalog','positions'),{positions:{qb:'QB'}},{merge:true});
 batch.set(doc(admin,'rounds','DIV','entries','qb'),{status:'played',stats});
 await assertSucceeds(batch.commit());
 const read=await assertSucceeds(getDoc(doc(member,'rounds','DIV','entries','qb')));
 assert.equal(read.data()?.stats.rushingTD,2);
});
test('a second participant receives live stat updates after an admin write',async()=>{
 const {onSnapshot}=await import('firebase/firestore');
 const observer=fs('bob'),admin=fs('admin');
 const ref=doc(observer,'rounds','WC','entries','qb');
 let stop=()=>{};
 let initial:()=>void=()=>{};
 const receivedInitial=new Promise<void>(resolve=>{initial=resolve});
 let resolveScore:(value:unknown)=>void=()=>{};
 const score=new Promise<unknown>(resolve=>{resolveScore=resolve});
 stop=onSnapshot(ref,s=>{
  if(!s.exists())initial();
  if(s.exists())resolveScore(s.data()?.stats.passingYards);
 });
 try{
  await receivedInitial;
  await assertSucceeds(setDoc(doc(admin,'rounds','WC','entries','qb'),{status:'played',stats:{
   passingYards:295,passingTD:2,interceptionsThrown:0,fumblesLost:0,twoPoint:0,rushingYards:10,rushingTD:0
  }}));
  assert.equal(await score,295);
 }finally{stop()}
});
