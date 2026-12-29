export const roundIds = ['WC', 'DIV', 'CONF', 'SB'] as const;
export type RoundId = typeof roundIds[number];
export const roundNames: Record<RoundId,string> = { WC:'Wild Card', DIV:'Divisional', CONF:'Conference', SB:'Super Bowl' };
export const slots = ['QB','RB','RB','WR','WR','WR','TE','K','DEF'] as const;
export type Position = typeof slots[number];
export type Role = 'USER'|'ADMIN';
export type Lineup = (string|null)[];
export type StatStatus = 'pending'|'played'|'bye';
export interface Player { id:string; name:string; position:Position; team:string }
export interface Round { id:RoundId; opensAt:string|null; locksAt:string|null; state:'DRAFT'|'OPEN'|'LOCKED'|'FINAL' }
export interface Entry { roundId:RoundId; playerId:string; status:StatStatus; stats:Stats }
export interface Participant { id:string; name:string; role:Role; lineups:Partial<Record<RoundId,Lineup>> }
export interface Snapshot { rounds:Round[]; players:Player[]; entries:Entry[]; participants:Participant[] }
export type Stats = Record<string,number>;
export type StatField = { key:string; label:string; factor?:number; unit:string };
const f=(key:string,label:string,factor?:number,unit='kpl'):StatField=>({key,label,factor,unit});
const rush=[f('rushingYards','Juoksujaardit',.1,'yd'),f('rushingTD','Juoksu-TD',6)];
const rec=[f('receivingYards','Kiinniottojaardit',.1,'yd'),f('receivingTD','Kiinniotto-TD',6)];
const misc=[f('fumblesLost','Menetetyt fumblet',-2),f('twoPoint','2 pisteen onnistumiset',2)];
const skill=[...rush,...rec,...misc];
export const fields: Record<Position,StatField[]> = {
 QB:[f('passingYards','Heittojaardit',.04,'yd'),f('passingTD','Heitto-TD',6),f('interceptionsThrown','Heitetyt INT',-2),...misc,...rush],
 RB:skill, WR:skill, TE:skill,
 K:[f('patMade','PAT onnistunut',1),f('patMissed','PAT epäonnistunut',-1),f('fg0','FG 0–19 yd',3),f('fg20','FG 20–29 yd',3),f('fg30','FG 30–39 yd',3),f('fg40','FG 40–49 yd',4),f('fg50','FG 50+ yd',6)],
 DEF:[f('sacks','Säkit',1),f('interceptions','Interceptions',2),f('fumblesRecovered','Fumble recovery',2),f('safeties','Safetyt',2),f('touchdowns','Puolustuksen TD',6),f('returnTD','Potkupalautus-TD',6),f('pointsAllowed','Päästetyt pisteet',undefined,'pts'),f('yardsAllowed','Päästetyt jaardit',undefined,'yd')]
};
export function allowedPoints(n:number) { return n===0?10:n<=6?7:n<=13?4:n<=20?1:n<=27?0:n<=34?-1:-4; }
export function allowedYards(n:number) { return n<100?8:n<200?6:n<300?4:n<400?3:n<450?2:n<500?1:0; }
export function basePoints(position:Position,entry:Entry|undefined):number|null {
 if (!entry || entry.status==='pending') return null;
 if (entry.status==='bye') return 0;
 const values=entry.stats;
 if(fields[position].some(({key})=>!Number.isFinite(values[key]))) return null;
 let result=fields[position].reduce((sum,{key,factor})=>sum+(factor??0)*values[key],0);
 if(position==='DEF') result+=allowedPoints(values.pointsAllowed)+allowedYards(values.yardsAllowed);
 return result;
}
export function streak(lineups:Participant['lineups'],round:RoundId,playerId:string):number {
 let total=1;
 for(let i=roundIds.indexOf(round)-1;i>=0;i--) {
  if(lineups[roundIds[i]]?.includes(playerId)) total++; else break;
 }
 return total;
}
export function isOpen(round:Round,now=Date.now()) {
 return round.state==='OPEN' && !!round.opensAt && !!round.locksAt && now>=Date.parse(round.opensAt) && now<Date.parse(round.locksAt);
}
export function isHidden(round:Round,now=Date.now()) {
 return round.state==='DRAFT' || (round.state==='OPEN' && (!round.locksAt || now<Date.parse(round.locksAt)));
}
export function emptyLineup():Lineup { return slots.map(()=>null); }
export function validateLineup(round:RoundId,picks:Lineup,data:Pick<Snapshot,'players'|'entries'>):string|null {
 if(picks.length!==slots.length||picks.some(p=>!p))return 'Valitse pelaaja kaikkiin yhdeksään pelipaikkaan.';
 if(new Set(picks).size!==picks.length)return 'Samaa pelaajaa ei voi valita kahteen paikkaan.';
 for(let i=0;i<slots.length;i++){
  const p=data.players.find(x=>x.id===picks[i]);
  if(p?.position!==slots[i]||!data.entries.some(e=>e.playerId===p.id&&e.roundId===round))return 'Pelaaja ei ole valittavissa kyseiselle kierrokselle tai pelipaikkaan.';
 }
 return null;
}
export function lineupDetails(data:Snapshot,person:Participant,round:RoundId) {
 return slots.map((position,i)=>{
  const id=person.lineups[round]?.[i]??null;
  const player=data.players.find(p=>p.id===id);
  const entry=data.entries.find(e=>e.roundId===round&&e.playerId===id);
  const base=player?basePoints(position,entry):null;
  const multiplier=id?streak(person.lineups,round,id):1;
  return {position,player,base,multiplier,points:base===null?null:base*multiplier,status:entry?.status};
 });
}
export function leaderboard(data:Snapshot) {
 return data.participants.map(person=>{
  const rounds=roundIds.map(id=>{
   const details=lineupDetails(data,person,id);
   return {id,selected:!!person.lineups[id],scored:details.filter(d=>d.points!==null).length,points:details.reduce((s,d)=>s+(d.points??0),0)};
  });
  return {person,rounds,total:rounds.reduce((s,r)=>s+r.points,0)};
 }).sort((a,b)=>b.total-a.total||a.person.name.localeCompare(b.person.name,'fi'));
}
export const fmt=(n:number|null|undefined)=>n==null?'–':n.toLocaleString('fi-FI',{minimumFractionDigits:2,maximumFractionDigits:2});
