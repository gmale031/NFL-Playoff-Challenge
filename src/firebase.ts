import {initializeApp} from 'firebase/app';
import {getAuth,onAuthStateChanged,createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut,sendPasswordResetEmail,type User} from 'firebase/auth';
import {getFirestore,collection,doc,onSnapshot,setDoc,writeBatch,serverTimestamp,Timestamp,type Unsubscribe,type DocumentData} from 'firebase/firestore';
import {roundIds,isHidden,fields} from '../shared/domain';
import type {Snapshot,RoundId,Round,Participant,Player,Entry,Lineup,Role} from '../shared/domain';

const config={
 apiKey:import.meta.env.VITE_FIREBASE_API_KEY as string|undefined,
 authDomain:import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string|undefined,
 projectId:import.meta.env.VITE_FIREBASE_PROJECT_ID as string|undefined,
 appId:import.meta.env.VITE_FIREBASE_APP_ID as string|undefined,
};
const supplied=Object.values(config).some(Boolean);
const complete=Object.values(config).every(Boolean);
export const configError=supplied&&!complete?'Firebase-asetukset ovat puutteelliset. Täytä kaikki neljä VITE_FIREBASE-muuttujaa.':'';
export const demoMode=!supplied;
const app=complete?initializeApp(config):null;
const auth=app?getAuth(app):null;
const db=app?getFirestore(app):null;
function services(){if(!auth||!db)throw new Error('Firebasea ei ole määritetty.');return {auth,db};}

export function messageFor(err:unknown):string{
 const code=(err as {code?:string})?.code;
 const messages:Record<string,string>={
 'auth/invalid-credential':'Sähköposti tai salasana on väärä.',
 'auth/email-already-in-use':'Sähköposti on jo käytössä. Kirjaudu olemassa olevalla tunnuksella.',
 'auth/weak-password':'Salasana on liian lyhyt.',
 'auth/too-many-requests':'Liian monta yritystä. Yritä myöhemmin.',
 'auth/network-request-failed':'Verkkoyhteys epäonnistui.',
 'auth/invalid-email':'Tarkista sähköpostiosoite.',
 'permission-denied':'Toimintoon ei ole oikeutta. Tarkista kutsukoodi, valinta-aika tai ylläpitäjäoikeus.',
 'unavailable':'Tietokantaan ei saatu yhteyttä.'
 };
 return (code&&messages[code])||(err instanceof Error?err.message:'Toiminto epäonnistui.');
}
export function watchAuth(callback:(user:User|null)=>void,onError:(e:unknown)=>void){return onAuthStateChanged(services().auth,callback,onError);}
export async function login(email:string,password:string,register:boolean){
 const {auth}=services();
 if(register){if(password.length<10)throw new Error('Salasanassa on oltava vähintään 10 merkkiä.');await createUserWithEmailAndPassword(auth,email.trim(),password);}
 else await signInWithEmailAndPassword(auth,email.trim(),password);
}
export function logout(){return signOut(services().auth);}
export function resetPassword(email:string){return sendPasswordResetEmail(services().auth,email.trim());}
export type Identity={name:string|null;role:Role};
export function watchIdentity(uid:string,callback:(identity:Identity)=>void,onError:(e:unknown)=>void){
 const {db}=services();
 let name:string|null=null,admin=false,profileReady=false,adminReady=false;
 const emit=()=>{if(profileReady&&adminReady)callback({name,role:admin?'ADMIN':'USER'})};
 const a=onSnapshot(doc(db,'profiles',uid),s=>{name=s.exists()?String(s.data().name):null;profileReady=true;emit()},onError);
 const b=onSnapshot(doc(db,'admins',uid),s=>{admin=s.exists()&&s.data().enabled===true;adminReady=true;emit()},onError);
 return ()=>{a();b()};
}
export async function joinLeague(uid:string,name:string,invite:string){
 const {db}=services();const displayName=name.trim(),code=invite.trim();
 if(!displayName||displayName.length>80)throw new Error('Näyttönimen pituus on 1–80 merkkiä.');
 if(!/^[A-Za-z0-9_-]{16,128}$/.test(code))throw new Error('Tarkista kutsukoodi.');
 const batch=writeBatch(db);
 batch.set(doc(db,'memberships',uid),{invite:code});
 batch.set(doc(db,'profiles',uid),{name:displayName});
 await batch.commit();
}
const date=(value:unknown)=>value instanceof Timestamp?value.toDate().toISOString():null;
const roundFrom=(id:RoundId,data?:DocumentData):Round=>({id,state:data?.state??'DRAFT',opensAt:date(data?.opensAt),locksAt:date(data?.locksAt)});
export const blankSnapshot=():Snapshot=>({rounds:roundIds.map(id=>roundFrom(id)),players:[],entries:[],participants:[]});
/**
 * Listen to collections independently. Before a round is released only subscribe
 * to the current user's own lineup document; after lock, replace that with the
 * round's public lineup collection. Firestore Security Rules, not local time,
 * authorize the collection read and every lineup save.
 */
export function watchLeague(uid:string,role:Role,callback:(snapshot:Snapshot)=>void,onError:(e:unknown)=>void){
 const {db}=services();let alive=true;
 let rounds=blankSnapshot().rounds,players:Player[]=[],profiles:{id:string,name:string}[]=[];
 const entries=new Map<RoundId,Entry[]>(),picks=new Map<RoundId,Map<string,Lineup>>();
 const unsubscribers:Unsubscribe[]=[];
 const ready=new Set<string>();
 const initialized=()=>ready.size===11; // 3 base collections, 4 entries, 4 lineup feeds
 const publish=()=>{if(!alive||!initialized())return;
  const participants:Participant[]=profiles.map(p=>({id:p.id,name:p.name,role:p.id===uid?role:'USER',lineups:Object.fromEntries(roundIds.flatMap(r=>{
   const lineup=picks.get(r)?.get(p.id);return lineup?[[r,lineup]]:[];
  }))}));
  callback({rounds,players,entries:roundIds.flatMap(r=>entries.get(r)||[]),participants});
 };
 const done=(key:string)=>{ready.add(key);publish()};
 const fail=(e:unknown)=>{if(alive)onError(e)};
 type Feed={mode:'own'|'all';unsubscribe:Unsubscribe;generation:number;retryAfter:number};
 const feeds=new Map<RoundId,Feed>();
 function setFeed(r:RoundId,mode:'own'|'all',retryAfter=0){
  const old=feeds.get(r);if(old&&old.mode===mode)return;
  old?.unsubscribe();const generation=(old?.generation??0)+1;
  const feed:Feed={mode,generation,unsubscribe:()=>{},retryAfter};feeds.set(r,feed);
  // Drop data from a collection feed before replacing it with a private feed.
  if(mode==='own'&&old?.mode==='all'){
   const own=picks.get(r)?.get(uid);picks.set(r,new Map(own?[[uid,own]]:[]));publish();
  }
  const current=()=>alive&&feeds.get(r)?.generation===generation;
  if(mode==='all'){
   feed.unsubscribe=onSnapshot(collection(db,'rounds',r,'lineups'),s=>{
    if(!current())return;
    picks.set(r,new Map(s.docs.map(d=>[d.id,d.data().picks as Lineup])));done('lineup-'+r);
   },e=>{
    if(!current())return;
    // A client clock may be slightly ahead of Firestore server time. Do not
    // show other picks; recover the own feed and retry when the deadline passes.
    if(e.code==='permission-denied'){setFeed(r,'own',Date.now()+10000);}else fail(e);
   });
  }else feed.unsubscribe=onSnapshot(doc(db,'rounds',r,'lineups',uid),s=>{
   if(!current())return;picks.set(r,new Map(s.exists()?[[uid,s.data().picks as Lineup]]:[]));done('lineup-'+r);
  },fail);
 }
 function updateFeeds(){
  for(const round of rounds){
   const current=feeds.get(round.id);
   const released=!isHidden(round);
   if(released&&(!current||current.mode!=='all')&&(!current||Date.now()>=current.retryAfter))setFeed(round.id,'all');
   else if(!released&&(!current||current.mode!=='own'))setFeed(round.id,'own');
  }
 }
 for(const r of roundIds){
  setFeed(r,'own');
  unsubscribers.push(onSnapshot(collection(db,'rounds',r,'entries'),s=>{
   entries.set(r,s.docs.map(d=>({...d.data(),playerId:d.id,roundId:r}) as Entry));done('entries-'+r);
  },fail));
 }
 unsubscribers.push(onSnapshot(collection(db,'rounds'),s=>{
  const byId=new Map(s.docs.map(d=>[d.id,d.data()]));
  rounds=roundIds.map(id=>roundFrom(id,byId.get(id)));updateFeeds();done('rounds');
 },fail));
 unsubscribers.push(onSnapshot(collection(db,'players'),s=>{players=s.docs.map(d=>({...d.data(),id:d.id}) as Player);done('players')},fail));
 unsubscribers.push(onSnapshot(collection(db,'profiles'),s=>{profiles=s.docs.map(d=>({id:d.id,name:String(d.data().name)}));done('profiles')},fail));
 const interval=setInterval(updateFeeds,2000);
 return ()=>{alive=false;clearInterval(interval);unsubscribers.forEach(u=>u());feeds.forEach(f=>f.unsubscribe())};
}
export function saveLineup(uid:string,r:RoundId,picks:Lineup){
 return setDoc(doc(services().db,'rounds',r,'lineups',uid),{picks,updatedAt:serverTimestamp()});
}
export function saveRound(round:Round){
 const value=(s:string|null)=>s?Timestamp.fromDate(new Date(s)):null;
 return setDoc(doc(services().db,'rounds',round.id),{state:round.state,opensAt:value(round.opensAt),locksAt:value(round.locksAt)});
}
export function savePlayer(p:Player){
 return setDoc(doc(services().db,'players',p.id),{name:p.name,position:p.position,team:p.team});
}
export async function saveEntry(e:Entry,player:Player){
 if(e.playerId!==player.id)throw new Error('Pelaajan tunniste ei täsmää.');
 const required=fields[player.position];
 if(e.status==='played'&&(
 required.some(f=>!Number.isInteger(e.stats[f.key])||Math.abs(e.stats[f.key])>100000||(e.stats[f.key]<0&&!['passingYards','rushingYards','receivingYards'].includes(f.key)))||
 Object.keys(e.stats).some(k=>!required.some(f=>f.key===k))
 ))throw new Error('Syötä kaikki pelipaikan tilastot kelvollisina kokonaislukuina.');
 const {db}=services();const batch=writeBatch(db);
 batch.set(doc(db,'rounds',e.roundId,'catalog','positions'),{positions:{[player.id]:player.position}},{merge:true});
 batch.set(doc(db,'rounds',e.roundId,'entries',player.id),{status:e.status,stats:e.status==='played'?e.stats:{}});
 await batch.commit();
}
