import {useEffect,useState} from 'react';
import type {ReactNode} from 'react';
import {Alert,AppBar,Autocomplete,Avatar,Box,Button,Chip,Container,Dialog,DialogActions,DialogContent,DialogTitle,Divider,Drawer,LinearProgress,List,ListItemButton,ListItemIcon,ListItemText,MenuItem,Paper,Stack,Tab,Tabs,Table,TableBody,TableCell,TableContainer,TableHead,TableRow,TextField,Toolbar,Typography} from '@mui/material';
import { createFilterOptions } from '@mui/material/Autocomplete';
import {SportsFootball,Leaderboard as LeaderboardIcon,GroupsOutlined,QueryStats,RuleOutlined,SettingsOutlined,Menu as MenuIcon,ArrowForward,CheckCircleOutline,LockOutlined,Sync,Logout,EmojiEventsOutlined,PersonOutline,Add,Check,DoneAll} from '@mui/icons-material';
import {roundIds,roundNames,slots,fields,fmt,basePoints,lineupDetails,leaderboard,emptyLineup,validateLineup,isOpen,isHidden} from '../shared/domain';
import type {RoundId,Round,Position,Player,StatStatus,Stats,Snapshot,Participant,Lineup,Entry} from '../shared/domain';
import demoData from './demo.json';
import type {User} from 'firebase/auth';
import {demoMode,configError,blankSnapshot,watchAuth,watchIdentity,watchLeague,login,logout as firebaseLogout,resetPassword,joinLeague,saveLineup,saveRound as persistRound,savePlayer as persistPlayer,saveEntry as persistEntry,messageFor} from './firebase';
import type {Identity} from './firebase';

const demo=demoMode;
const KEY='nfl-challenge-demo-v1';
const initial=demoData as unknown as Snapshot;
const labels:Record<string,string>={DRAFT:'Valmistelussa',OPEN:'Avoinna',LOCKED:'Lukittu',FINAL:'Päättynyt'};
const positionColors:Record<Position,string>={QB:'#805800',RB:'#474747',WR:'#755832',TE:'#8b6206',K:'#66615b',DEF:'#232323'};
const nav=[{id:'home',label:'Pistetilanne',icon:<LeaderboardIcon/>},{id:'team',label:'Oma joukkue',icon:<GroupsOutlined/>},{id:'stats',label:'Pelaajatilastot',icon:<QueryStats/>},{id:'rules',label:'Säännöt',icon:<RuleOutlined/>},{id:'admin',label:'Hallinta',icon:<SettingsOutlined/>}];
const blank:Snapshot=blankSnapshot();
function restore():Snapshot {try{return JSON.parse(localStorage.getItem(KEY)||'null')||initial;}catch{return initial;}}
function avatar(name:string){return name.replace('Osallistuja ','').slice(0,2).toUpperCase();}
function Panel({children,sx={}}:{children:ReactNode,sx?:object}){return <Paper elevation={0} sx={{border:'1px solid var(--steel-border)',borderRadius:3,...sx}}>{children}</Paper>}
function Heading({eyebrow,title,description,action}:{eyebrow?:string,title:string,description:string,action?:ReactNode}){return <Stack direction={{xs:'column',sm:'row'}} justifyContent="space-between" alignItems={{sm:'center'}} gap={2} mb={3}><Box>{eyebrow&&<Typography className="eyebrow" mb={.7}>{eyebrow}</Typography>}<Typography variant="h4" component="h1">{title}</Typography><Typography color="text.secondary" mt={.7}>{description}</Typography></Box>{action}</Stack>}
function RoundTabs({value,onChange,data}:{value:RoundId,onChange:(r:RoundId)=>void,data:Snapshot}){return <Panel sx={{mb:3}}><Tabs value={value} onChange={(_,v)=>onChange(v)} variant="scrollable" scrollButtons="auto" sx={{'& .MuiTabs-indicator':{height:3},'& .MuiTab-root':{flex:1,minWidth:132,minHeight:72,alignItems:'flex-start',px:2.5,textTransform:'none'}}}>{roundIds.map((id,i)=><Tab key={id} value={id} label={<Box textAlign="left"><Typography variant="caption" color="text.secondary" fontWeight={650}>KIERROS {i+1} {data.rounds.find(r=>r.id===id)?.state==='FINAL'?' • valmis':''}</Typography><Typography fontWeight={750}>{roundNames[id]}</Typography></Box>}/>)}</Tabs></Panel>}
function Login(){
 const [register,setRegister]=useState(false),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState(''),[info,setInfo]=useState(''),[busy,setBusy]=useState(false);
 const submit=async(e:React.FormEvent)=>{e.preventDefault();setBusy(true);setError('');setInfo('');try{await login(email,password,register);}catch(err){setError(messageFor(err))}finally{setBusy(false)}};
 const reset=async()=>{if(!email.trim()){setError('Syötä sähköpostiosoite ensin.');return}try{await resetPassword(email);setInfo('Jos sähköpostilla on tunnus, saat salasanan palautusviestin.');setError('')}catch(err){setError(messageFor(err))}};
 return <Box className="login-bg"><Paper elevation={0} sx={{width:'100%',maxWidth:460,p:4,borderRadius:4}}><Stack direction="row" alignItems="center" gap={1.5} mb={4}><Avatar sx={{bgcolor:'var(--steel-gold)',color:'var(--steel-ink)',width:48,height:48}}><SportsFootball/></Avatar><Box><Typography fontWeight={850}>PLAYOFF CHALLENGE</Typography><Typography variant="caption" color="text.secondary">NFL Fantasy</Typography></Box></Stack><Typography variant="h4">{register?'Luo tunnus':'Tervetuloa takaisin'}</Typography><Typography color="text.secondary" mt={1} mb={3}>{register?'Tarvitset myös kilpailun kutsukoodin seuraavassa vaiheessa.':'Kirjaudu luodaksesi joukkueesi.'}</Typography><Stack component="form" gap={2} onSubmit={submit}>{error&&<Alert severity="error">{error}</Alert>}{info&&<Alert severity="info">{info}</Alert>}<TextField label="Sähköposti" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/><TextField label="Salasana" type="password" autoComplete={register?'new-password':'current-password'} required value={password} onChange={e=>setPassword(e.target.value)} inputProps={{minLength:register?10:1}}/><Button type="submit" variant="contained" size="large" disabled={busy}>{register?'Luo tunnus':'Kirjaudu'}</Button><Button onClick={()=>{setRegister(!register);setError('');setInfo('')}}>{register?'Minulla on jo tunnus':'Luo uusi tunnus'}</Button>{!register&&<Button onClick={()=>void reset()}>Unohditko salasanan?</Button>}</Stack></Paper></Box>
}
function JoinLeague({uid,onLogout}:{uid:string,onLogout:()=>void}){
 const [name,setName]=useState(''),[code,setCode]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const submit=async(e:React.FormEvent)=>{e.preventDefault();setBusy(true);setError('');try{await joinLeague(uid,name,code)}catch(err){setError(messageFor(err))}finally{setBusy(false)}};
 return <Box className="login-bg"><Paper elevation={0} sx={{width:'100%',maxWidth:460,p:4,borderRadius:4}}><Typography variant="h4">Liity kilpailuun</Typography><Typography color="text.secondary" mt={1} mb={3}>Syötä järjestäjältä saamasi kutsukoodi ja nimi, joka näkyy muille osallistujille.</Typography><Stack component="form" gap={2} onSubmit={submit}>{error&&<Alert severity="error">{error}</Alert>}<TextField label="Näyttönimi" required value={name} onChange={e=>setName(e.target.value)} inputProps={{maxLength:80}}/><TextField label="Kutsukoodi" required type="password" value={code} onChange={e=>setCode(e.target.value)} autoComplete="off"/><Button type="submit" variant="contained" size="large" disabled={busy}>Liity kilpailuun</Button><Button onClick={onLogout}>Kirjaudu ulos</Button></Stack></Paper></Box>
}
function Dashboard({data,person,onTeam,onView}:{data:Snapshot,person:Participant,onTeam:()=>void,onView:(id:string)=>void}){
 const board=leaderboard(data);const me=board.find(b=>b.person.id===person.id);const rank=board.findIndex(b=>b.person.id===person.id)+1;
 const top=board[0]; const open=data.rounds.find(r=>isOpen(r)); const latest=open||[...data.rounds].reverse().find(r=>r.state!=='DRAFT')||data.rounds[0];
 return <>
 <Heading eyebrow={demo?'HISTORIALLINEN DEMO • 2026':'NFL PLAYOFF CHALLENGE'} title="Pistetilanne" description="Seuraa kisasi sijoituksia ja kaikkien kierrosten pisteitä." action={<Button variant="contained" endIcon={<ArrowForward/>} onClick={onTeam}>Oma joukkue</Button>}/>
 <Box className="hero"><Box className="field-art" aria-hidden="true"/><Box position="relative"><Stack direction="row" alignItems="center" gap={1} mb={1.2}><Chip label={demo?'Päättynyt esimerkkikausi':open?'Valintakierros avoinna':'Kilpailu'} size="small" sx={{bgcolor:'var(--steel-gold)',color:'var(--steel-ink)',fontWeight:800}}/><Typography variant="caption" sx={{color:'var(--steel-on-dark-dim)'}}>{roundNames[latest.id]}</Typography></Stack><Typography variant="h4" color="white" sx={{maxWidth:600,fontSize:{xs:28,sm:36}}}>{top?top.person.name+' johtaa kilpailua':'Kokoa oma playoff-joukkue'}</Typography><Typography sx={{color:'var(--steel-on-dark-muted)',mt:1,maxWidth:540}}>{top?fmt(top.total)+' pistettä yhteensä. Jokainen kierros vaikuttaa lopputulokseen.':'Valitse yhdeksän pelaajaa jokaiselle playoff-kierrokselle.'}</Typography><Button size="small" sx={{mt:2,color:'var(--steel-gold)'}} endIcon={<ArrowForward/>} onClick={onTeam}>Siirry valintoihin</Button></Box><SportsFootball className="hero-ball"/></Box>
 <Box className="metric-grid" my={3}>{[{label:'Oma sijoitus',v:rank?'#'+rank:'–',detail:board.length+' osallistujaa',icon:<EmojiEventsOutlined/>},{label:'Omat pisteet',v:fmt(me?.total),detail:'Kokonaispisteet',icon:<QueryStats/>},{label:'Suoritetut kierrokset',v:data.rounds.filter(r=>r.state==='FINAL').length+'/4',detail:'Playoffit',icon:<CheckCircleOutline/>}].map(m=><Panel key={m.label} sx={{p:2.5}}><Stack direction="row" justifyContent="space-between" alignItems="center"><Typography color="text.secondary" fontSize={13} fontWeight={700}>{m.label}</Typography><Avatar variant="rounded" sx={{bgcolor:'var(--steel-gold-soft)',color:'var(--steel-gold-text)',width:36,height:36}}>{m.icon}</Avatar></Stack><Typography variant="h4" mt={1}>{m.v}</Typography><Typography color="text.secondary" variant="caption">{m.detail}</Typography></Panel>)}</Box>
 <Panel><Stack direction={{xs:'column',sm:'row'}} justifyContent="space-between" alignItems={{sm:'center'}} px={2.5} py={2}><Box><Typography variant="h6">Kokonaispistetilanne</Typography><Typography variant="body2" color="text.secondary">Pisteet sisältävät pelaajakohtaiset kertoimet.</Typography></Box><Chip label={board.length+' osallistujaa'} size="small" variant="outlined"/></Stack><TableContainer><Table sx={{minWidth:680}}><TableHead><TableRow><TableCell width={60}>Sija</TableCell><TableCell>Osallistuja</TableCell>{roundIds.map(r=><TableCell key={r} align="right">{roundNames[r]}</TableCell>)}<TableCell align="right">Yhteensä</TableCell></TableRow></TableHead><TableBody>{board.map((row,i)=><TableRow hover key={row.person.id} onClick={()=>onView(row.person.id)} sx={{cursor:'pointer',bgcolor:row.person.id===person.id?'var(--steel-gold-soft)':undefined}}><TableCell><Typography fontWeight={800} color={i===0?'var(--steel-gold-text)':'text.secondary'}>{i+1}</Typography></TableCell><TableCell><Stack direction="row" alignItems="center" gap={1.2}><Avatar sx={{width:32,height:32,bgcolor:i===0?'var(--steel-gold)':'var(--steel-neutral)',color:'var(--steel-ink)',fontSize:13,fontWeight:800}}>{avatar(row.person.name)}</Avatar><Typography fontWeight={700} fontSize={14}>{row.person.name}{row.person.id===person.id&&<Typography component="span" variant="caption" ml={1} color="text.secondary">(sinä)</Typography>}</Typography></Stack></TableCell>{row.rounds.map(r=><TableCell key={r.id} align="right" sx={{fontVariantNumeric:'tabular-nums'}}>{r.selected&&r.scored?fmt(r.points):'–'}</TableCell>)}<TableCell align="right"><Typography fontWeight={850} color="primary">{fmt(row.total)}</Typography></TableCell></TableRow>)}</TableBody></Table></TableContainer></Panel>
 </>
}
function Team({data,person,round,setRound,editable,onSave}:{data:Snapshot,person:Participant,round:RoundId,setRound:(r:RoundId)=>void,editable:boolean,onSave:(r:RoundId,p:Lineup)=>Promise<void>}){
 const [picks,setPicks]=useState<Lineup>(person.lineups[round]||emptyLineup());const [message,setMessage]=useState<{type:'success'|'error',text:string}|null>(null);const[busy,setBusy]=useState(false);
 const persisted=JSON.stringify(person.lineups[round]||emptyLineup());
 useEffect(()=>{setPicks(JSON.parse(persisted));setMessage(null)},[person.id,persisted,round]);
 const current=data.rounds.find(r=>r.id===round)!; const canEdit=editable&&(demo||isOpen(current));
 const draft={...person,lineups:{...person.lineups,[round]:picks}};
 const details=lineupDetails(data,draft,round);const count=picks.filter(Boolean).length;const points=details.reduce((s,d)=>s+(d.points??0),0);
 const save=async()=>{const invalid=validateLineup(round,picks,data);if(invalid){setMessage({type:'error',text:invalid});return}setBusy(true);try{await onSave(round,picks);setMessage({type:'success',text:'Joukkue tallennettu.'})}catch(e){setMessage({type:'error',text:(e as Error).message})}finally{setBusy(false)}};
 return <><Heading title={editable?'Oma joukkue':person.name+' – joukkue'} description={editable?'Valitse pelaajat jokaiselle kierrokselle. Peräkkäiset valinnat kasvattavat kerrointa.':'Osallistujan valinnat näkyvät vasta kierroksen sulkeuduttua.'}/><RoundTabs data={data} value={round} onChange={setRound}/><Box className="team-grid"><Panel><Box p={2.5}><Stack direction="row" alignItems="center" justifyContent="space-between"><Box><Typography variant="h6">{roundNames[round]}</Typography><Typography variant="body2" color="text.secondary">{count}/9 pelipaikkaa täytetty</Typography></Box><Chip size="small" icon={canEdit?<CheckCircleOutline/>:<LockOutlined/>} label={demo&&editable?'Demo: muokattavissa':current.state==='OPEN'&&!isHidden(current)?'Lukittu':labels[current.state]} color={canEdit?'success':'default'}/></Stack><LinearProgress variant="determinate" value={count/9*100} sx={{mt:2,height:6,borderRadius:3,bgcolor:'var(--steel-neutral-strong)'}}/>{current.locksAt&&<Typography mt={1.5} variant="caption" color="text.secondary">Valinnat sulkeutuvat {new Date(current.locksAt).toLocaleString('fi-FI')}</Typography>}</Box><Divider/>{slots.map((position,i)=>{
 const options=data.players.filter(p=>p.position===position&&data.entries.some(e=>e.roundId===round&&e.playerId===p.id));
 const d=details[i];return <Box key={i} className="slot-row"><Chip label={position} size="small" sx={{bgcolor:positionColors[position]+'20',color:positionColors[position],fontWeight:850,minWidth:46}}/><Autocomplete size="small" disabled={!canEdit} options={options} value={d.player||null} isOptionEqualToValue={(a,b)=>a.id===b.id} getOptionLabel={p=>p.name+(p.team&&p.position!=='DEF'?' · '+p.team:'')} getOptionDisabled={p=>picks.some((x,j)=>j!==i&&x===p.id)} onChange={(_,value)=>{setPicks(p=>p.map((x,j)=>j===i?value?.id||null:x));setMessage(null)}} renderInput={params=><TextField {...params} placeholder="Valitse pelaaja" inputProps={{...params.inputProps,'aria-label':position+' pelaaja '+(i+1)}}/>}/><Chip size="small" label={d.multiplier+'×'} sx={{bgcolor:d.multiplier>1?'var(--steel-gold-tint)':'var(--steel-neutral)',color:'var(--steel-ink)',fontWeight:800}}/><Typography textAlign="right" fontWeight={750} sx={{fontVariantNumeric:'tabular-nums'}}>{fmt(d.points)}</Typography></Box>
 })}<Box p={2.5}>{message&&<Alert severity={message.type} sx={{mb:2}}>{message.text}</Alert>}{canEdit?<Stack direction="row" justifyContent="space-between" alignItems="center" gap={1}><Button onClick={()=>setPicks(person.lineups[round]||emptyLineup())}>Peru muutokset</Button><Button variant="contained" disabled={busy||count!==9} onClick={save}>Tallenna joukkue</Button></Stack>:<Alert severity="info">Kierroksen valinnat eivät ole muokattavissa.</Alert>}</Box></Panel><Stack gap={2}><Panel sx={{p:2.5,background:'var(--steel-charcoal)',color:'white',border:0}}><Typography color="var(--steel-on-dark-muted)" fontSize={13}>KIERROKSEN PISTEET</Typography><Typography variant="h4" color="var(--steel-gold)" mt={1}>{fmt(points)}</Typography><Typography color="var(--steel-on-dark-muted)" variant="body2" mt={1}>{details.filter(d=>d.points!==null).length}/9 pelaajalla tulos</Typography></Panel><Panel sx={{p:2.5}}><Typography variant="h6">Kerroin</Typography><Typography color="text.secondary" variant="body2" mt={1}>Säilytä sama pelaaja seuraavalle kierrokselle ja kerroin kasvaa yhdellä. Jos pelaaja jää pois yhdeltä kierrokselta, kerroin palautuu yhteen.</Typography><Stack direction="row" gap={.7} mt={2}>{[1,2,3,4].map(x=><Chip key={x} label={x+'×'} sx={{bgcolor:'var(--steel-gold-tint)',fontWeight:800}}/>)}</Stack></Panel></Stack></Box></>
}
function PlayerStats({data,round,setRound}:{data:Snapshot,round:RoundId,setRound:(v:RoundId)=>void}){
 const [search,setSearch]=useState(''),[position,setPosition]=useState('ALL'),[selected,setSelected]=useState<{player:Player,entry:Entry}|null>(null);
 const rows=data.entries.filter(e=>e.roundId===round).flatMap(entry=>{const player=data.players.find(p=>p.id===entry.playerId);return player?[{player,entry,points:basePoints(player.position,entry)}]:[]}).filter(({player})=>(position==='ALL'||player.position===position)&&(player.name+' '+player.team).toLowerCase().includes(search.toLowerCase())).sort((a,b)=>(b.points??-Infinity)-(a.points??-Infinity));
 return <><Heading title="Pelaajatilastot" description="Kierroksen toteutuneet tilastot ja peruspisteet ennen kerrointa."/><RoundTabs value={round} onChange={setRound} data={data}/><Panel><Stack direction={{xs:'column',sm:'row'}} gap={2} p={2.5}><TextField size="small" label="Hae pelaajaa" value={search} onChange={e=>setSearch(e.target.value)} fullWidth/><TextField select size="small" label="Pelipaikka" value={position} onChange={e=>setPosition(e.target.value)} sx={{minWidth:150}}><MenuItem value="ALL">Kaikki</MenuItem>{[...new Set(slots)].map(p=><MenuItem key={p} value={p}>{p}</MenuItem>)}</TextField></Stack><TableContainer><Table sx={{minWidth:460}}><TableHead><TableRow><TableCell>Pelaaja</TableCell><TableCell>Pelipaikka</TableCell><TableCell>Tilanne</TableCell><TableCell align="right">Peruspisteet</TableCell></TableRow></TableHead><TableBody>{rows.map(({player,entry,points})=><TableRow hover key={player.id} onClick={()=>setSelected({player,entry})} sx={{cursor:'pointer'}}><TableCell><Typography fontWeight={700}>{player.name}</Typography>{player.team&&<Typography variant="caption" color="text.secondary">{player.team}</Typography>}</TableCell><TableCell><Chip size="small" label={player.position} sx={{bgcolor:positionColors[player.position]+'20',color:positionColors[player.position],fontWeight:800}}/></TableCell><TableCell>{entry.status==='played'?'Tilastot syötetty':entry.status==='bye'?'Ei ottelua':'Odottaa tilastoja'}</TableCell><TableCell align="right" sx={{fontWeight:800}}>{fmt(points)}</TableCell></TableRow>)}</TableBody></Table></TableContainer>{rows.length===0&&<Typography p={3} color="text.secondary">Ei hakua vastaavia pelaajia.</Typography>}</Panel><Dialog open={!!selected} onClose={()=>setSelected(null)} fullWidth maxWidth="xs"><DialogTitle>{selected?.player.name}</DialogTitle><DialogContent>{selected&&<><Typography color="text.secondary" mb={2}>{roundNames[round]} • {selected.player.position}</Typography>{selected.entry.status==='played'?fields[selected.player.position].map(f=><Stack key={f.key} direction="row" justifyContent="space-between" py={.8}><Typography>{f.label}</Typography><Typography fontWeight={700}>{selected.entry.stats[f.key]??'–'}</Typography></Stack>):<Alert severity="info">Ei ottelutilastoja.</Alert>}<Divider sx={{my:2}}/><Stack direction="row" justifyContent="space-between"><Typography fontWeight={800}>Peruspisteet</Typography><Typography fontWeight={800}>{fmt(basePoints(selected.player.position,selected.entry))}</Typography></Stack></>}</DialogContent><DialogActions><Button onClick={()=>setSelected(null)}>Sulje</Button></DialogActions></Dialog></>
}
function Rules(){return <><Heading title="Kilpailun säännöt" description="Pisteytys Excelin Pisteet-välilehden mukaisesti."/><Panel sx={{p:3,mb:2}}><Typography variant="h6">Joukkue ja kerroin</Typography><Typography mt={1} color="text.secondary">Valitse 1 QB, 2 RB, 3 WR, 1 TE, 1 K ja 1 DEF jokaiselle kierrokselle. Sama pelaaja voi olla vain yhdessä pelipaikassa, mutta muut osallistujat voivat valita hänet. Peräkkäisillä kierroksilla säilytetyn pelaajan kerroin on 1–4. Bye-kierroksella valittu pelaaja saa nolla pistettä mutta valinta lasketaan putkeen. Pisteet voivat olla negatiivisia ja desimaaleja. Kiinniotoista ei anneta PPR-pisteitä.</Typography></Panel><Box className="rules-grid">{(['QB','RB','K','DEF'] as Position[]).map(pos=><Panel sx={{p:2.5}} key={pos}><Typography variant="h6" mb={1}>{pos==='RB'?'RB / WR / TE':pos}</Typography>{fields[pos].filter(f=>f.factor!==undefined).map(f=><Stack direction="row" justifyContent="space-between" key={f.key} py={1} borderBottom="1px solid var(--steel-border-light)"><Typography variant="body2">{f.label}</Typography><Typography variant="body2" fontWeight={750}>{f.factor===.04?'1 / 25 yd':f.factor===.1?'1 / 10 yd':f.factor}</Typography></Stack>)}{pos==='DEF'&&<><Typography fontWeight={800} mt={2}>Päästetyt pisteet</Typography>{['0: 10','1–6: 7','7–13: 4','14–20: 1','21–27: 0','28–34: −1','35+: −4'].map(x=><Typography key={x} variant="body2" py={.5}>{x} p</Typography>)}<Typography fontWeight={800} mt={2}>Päästetyt jaardit</Typography>{['0–99: 8','100–199: 6','200–299: 4','300–399: 3','400–449: 2','450–499: 1','500+: 0'].map(x=><Typography key={x} variant="body2" py={.5}>{x} p</Typography>)}</>}</Panel>)}</Box></>}
// Only persisted entries for this round determine the player's progress.
// A draft in the stats form must not change the colour or the counters.
type AdminPlayerState = 'missing'|'pending'|'played'|'bye';
const adminStatusStyles:Record<AdminPlayerState,{label:string;bg:string;fg:string;edge:string}> = {
 missing:{label:'Ei lisätty',bg:'#ffffff',fg:'#62605b',edge:'#dedcd5'},
 pending:{label:'Odottaa tilastoja',bg:'#fff0c2',fg:'#795600',edge:'#ffb612'},
 played:{label:'Tilastot syötetty',bg:'#ddf1e1',fg:'#24643a',edge:'#4c9560'},
 bye:{label:'Ei ottelua',bg:'#ddf1e1',fg:'#24643a',edge:'#4c9560'},
};
const adminPlayerFilter=createFilterOptions<Player>({
 stringify:p=>p.name+' ('+p.position+') '+(p.team||''),
});
function adminPlayerState(entry:Entry|undefined):AdminPlayerState {
 if(!entry)return 'missing';
 if(entry.status==='played'||entry.status==='bye')return entry.status;
 return 'pending';
}
function AdminPlayerStatusIcon({state}:{state:AdminPlayerState}){
 if(state==='missing')return null;
 return state==='pending'?<Check fontSize="small" aria-hidden="true"/>:<DoneAll fontSize="small" aria-hidden="true"/>;
}
function AdminPlayerPicker({data,round,player,onChange}:{
 data:Snapshot;round:RoundId;player:Player|undefined;onChange:(p:Player|null)=>void;
}){
 const [positionFilter,setPositionFilter]=useState<Position|'ALL'>('ALL');
 const roundEntries=new Map(data.entries.filter(e=>e.roundId===round).map(e=>[e.playerId,e]));
 const getState=(p:Player)=>adminPlayerState(roundEntries.get(p.id));
 const sortedPlayers=[...data.players].sort((a,b)=>a.name.localeCompare(b.name,'fi',{sensitivity:'base'})||a.id.localeCompare(b.id));
 const scopedPlayers=sortedPlayers.filter(p=>positionFilter==='ALL'||p.position===positionFilter);
 const counts:Record<AdminPlayerState,number>={missing:0,pending:0,played:0,bye:0};
 for(const p of scopedPlayers)counts[getState(p)]++;
 const done=counts.played+counts.bye;
 const added=counts.pending+done;
 const totalAdded=sortedPlayers.filter(p=>getState(p)!=='missing').length;
 const summary=[{label:'Pelaajia',value:scopedPlayers.length,bg:'#f4f3ef',fg:'#232323'},
  {label:'Lisäämättä',value:counts.missing,bg:adminStatusStyles.missing.bg,fg:'#232323'},
  {label:'Odottaa tilastoja',value:counts.pending,bg:adminStatusStyles.pending.bg,fg:adminStatusStyles.pending.fg},
  {label:'Valmiit',value:done,bg:adminStatusStyles.played.bg,fg:adminStatusStyles.played.fg}];
 return <Stack gap={2}>
  <Stack direction={{xs:'column',sm:'row'}} justifyContent="space-between" alignItems={{sm:'center'}} gap={1.5}>
   <Box>
    <Typography fontWeight={800}>{roundNames[round]} – pelaajien tilanne</Typography>
    <Typography variant="body2" color="text.secondary">{totalAdded}/{sortedPlayers.length} luettelon pelaajaa lisätty kierrokselle</Typography>
   </Box>
   <TextField select size="small" label="Pelipaikkasuodatus" value={positionFilter}
    onChange={e=>setPositionFilter(e.target.value as Position|'ALL')} sx={{minWidth:185}}>
    <MenuItem value="ALL">Kaikki pelipaikat</MenuItem>
    {[...new Set(slots)].map(p=><MenuItem key={p} value={p}>{p}</MenuItem>)}
   </TextField>
  </Stack>
  <Box>
   <Typography variant="caption" color="text.secondary" display="block" mb={1}>{positionFilter==='ALL'?'Kaikki pelipaikat':positionFilter+' – suodatettu pelipaikka'}</Typography>
   <Box sx={{display:'grid',gridTemplateColumns:{xs:'repeat(2, minmax(0, 1fr))',sm:'repeat(4, minmax(0, 1fr))'},gap:1}}>
    {summary.map(item=><Box key={item.label} sx={{p:1.5,backgroundColor:item.bg,color:item.fg,border:'1px solid var(--steel-border)',borderRadius:1}}>
     <Typography variant="h5" sx={{fontVariantNumeric:'tabular-nums'}} data-testid={'admin-count-'+item.label}>{item.value}</Typography>
     <Typography variant="caption" fontWeight={700}>{item.label}</Typography>
    </Box>)}
   </Box>
   <Typography variant="caption" color="text.secondary" component="p" mt={.8}>
    {added}/{scopedPlayers.length} lisätty · {counts.played} tilastot syötetty · {counts.bye} ei ottelua
   </Typography>
  </Box>
  <Stack direction="row" flexWrap="wrap" gap={1} alignItems="center" aria-label="Pelaajan tilan värien selite">
   {(['missing','pending','played'] as const).map(s=><Stack key={s} direction="row" alignItems="center" gap={.7} sx={{color:adminStatusStyles[s].fg}}>
    <Box sx={{width:16,height:16,bgcolor:adminStatusStyles[s].bg,border:'1px solid '+adminStatusStyles[s].edge,borderRadius:'4px'}}/>
    <AdminPlayerStatusIcon state={s}/>
    <Typography variant="caption" fontWeight={650}>{s==='played'?'Tilastot syötetty / ei ottelua':adminStatusStyles[s].label}</Typography>
   </Stack>)}
  </Stack>
  <Autocomplete options={sortedPlayers} value={player||null}
   onChange={(_,p)=>onChange(p)} isOptionEqualToValue={(a,b)=>a.id===b.id}
   getOptionLabel={p=>p.name+' ('+p.position+')'}
   filterOptions={(options,params)=>adminPlayerFilter(options.filter(p=>positionFilter==='ALL'||p.position===positionFilter),params)}
   noOptionsText="Ei hakua vastaavia pelaajia"
   renderOption={(props,p)=>{
    const {key,...liProps}=props;
    const savedState=getState(p);
    const style=adminStatusStyles[savedState];
    return <Box component="li" key={key} {...liProps} data-player-status={savedState}
     sx={{'&&':{display:'flex',flexWrap:'wrap',justifyContent:'space-between',alignItems:'center',gap:1,
      backgroundColor:style.bg,color:'#232323',borderBottom:'1px solid #e8e5de',
      borderLeft:'3px solid '+(savedState==='missing'?'transparent':style.edge),minHeight:45,px:1.5,py:1},
      '&&.Mui-focused, &&[aria-selected="true"]':{backgroundColor:style.bg,boxShadow:'inset 0 0 0 2px '+style.edge},
      '&&.Mui-focusVisible':{outline:'2px solid #232323',outlineOffset:-2}}}>
      <Typography variant="body2" fontWeight={600} sx={{overflowWrap:'anywhere'}}>{p.name} ({p.position})</Typography>
      <Stack direction="row" gap={.5} alignItems="center" sx={{color:style.fg,ml:'auto'}}>
       <AdminPlayerStatusIcon state={savedState}/>
       <Typography variant="caption" fontWeight={700}>{style.label}</Typography>
      </Stack>
    </Box>;
   }}
   renderInput={params=><TextField {...params} label="Pelaaja"/>}
  />
  {player&&<Stack direction="row" alignItems="center" gap={.8} sx={{color:adminStatusStyles[getState(player)].fg}}>
   <Box sx={{width:14,height:14,bgcolor:adminStatusStyles[getState(player)].bg,border:'1px solid '+adminStatusStyles[getState(player)].edge,borderRadius:'4px'}}/>
   <AdminPlayerStatusIcon state={getState(player)}/>
   <Typography variant="caption" fontWeight={700}>Tallennettu tila: {adminStatusStyles[getState(player)].label}</Typography>
  </Stack>}
 </Stack>
}
function Admin({data,round,setRound,saveRound,saveEntry,savePlayer}:{data:Snapshot,round:RoundId,setRound:(v:RoundId)=>void,saveRound:(r:Round)=>Promise<void>,saveEntry:(e:Entry)=>Promise<void>,savePlayer:(p:Player)=>Promise<void>}){
 const current=data.rounds.find(r=>r.id===round)!;
 const [state,setState]=useState<Round['state']>(current.state),[opens,setOpens]=useState(''),[locks,setLocks]=useState(''),[playerId,setPlayerId]=useState(''),[status,setStatus]=useState<StatStatus>('pending'),[stats,setStats]=useState<Stats>({}),[name,setName]=useState(''),[position,setPosition]=useState<Position>('QB'),[team,setTeam]=useState(''),[message,setMessage]=useState<{type:'error'|'success',text:string}|null>(null);
 const local=(date:string|null)=>{if(!date)return '';const d=new Date(date);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)};
 useEffect(()=>{setState(current.state);setOpens(local(current.opensAt));setLocks(local(current.locksAt));},[current.id,current.state,current.opensAt,current.locksAt]);
 const entryJson=JSON.stringify(data.entries.find(e=>e.roundId===round&&e.playerId===playerId)||null);
 useEffect(()=>{const e=JSON.parse(entryJson) as Entry|null;setStatus(e?.status||'pending');setStats(e?.stats||{});},[entryJson,round,playerId]);
 const player=data.players.find(p=>p.id===playerId);
 const run=async(fn:()=>Promise<void>)=>{try{await fn();setMessage({type:'success',text:'Tallennettu.'})}catch(e){setMessage({type:'error',text:(e as Error).message})}};
 return <><Heading title="Hallinta" description="Hallitse kierroksia, pelaajaluetteloa ja otteluiden tilastoja."/><RoundTabs value={round} onChange={setRound} data={data}/>{message&&<Alert severity={message.type} sx={{mb:2}}>{message.text}</Alert>}<Box className="rules-grid"><Panel sx={{p:2.5}}><Typography variant="h6" mb={2}>Kierroksen aikataulu</Typography><Stack gap={2}><TextField select label="Tila" value={state} onChange={e=>setState(e.target.value as Round['state'])}>{Object.entries(labels).map(([v,l])=><MenuItem key={v} value={v}>{l}</MenuItem>)}</TextField><TextField type="datetime-local" label="Avautuu" slotProps={{inputLabel:{shrink:true}}} value={opens} onChange={e=>setOpens(e.target.value)}/><TextField type="datetime-local" label="Sulkeutuu" slotProps={{inputLabel:{shrink:true}}} value={locks} onChange={e=>setLocks(e.target.value)}/><Button variant="contained" onClick={()=>run(async()=>{if(state==='OPEN'&&(!opens||!locks||opens>=locks))throw new Error('Aseta kelvollinen avaus- ja sulkemisaika.');await saveRound({id:round,state,opensAt:opens?new Date(opens).toISOString():null,locksAt:locks?new Date(locks).toISOString():null})})}>Tallenna kierros</Button></Stack></Panel><Panel sx={{p:2.5}}><Typography variant="h6" mb={2}>Lisää pelaaja</Typography><Stack gap={2}><TextField label="Pelaajan nimi" value={name} onChange={e=>setName(e.target.value)}/><TextField label="NFL-joukkue" value={team} onChange={e=>setTeam(e.target.value)}/><TextField select label="Pelipaikka" value={position} onChange={e=>setPosition(e.target.value as Position)}>{[...new Set(slots)].map(p=><MenuItem value={p} key={p}>{p}</MenuItem>)}</TextField><Button variant="contained" startIcon={<Add/>} disabled={!name.trim()||!team.trim()} onClick={()=>run(async()=>{const id=crypto.randomUUID();await savePlayer({id,name:name.trim(),position,team:team.trim()});setPlayerId(id);setName('');setTeam('')})}>Lisää luetteloon</Button></Stack></Panel></Box><Panel sx={{p:2.5,mt:2}}><Typography variant="h6">Kierroksen pelaajat ja tilastot</Typography><Typography color="text.secondary" variant="body2" mb={2}>Tallentaminen lisää valitun pelaajan tämän kierroksen valintalistalle. Odottaa = ei laskettua tulosta, ei ottelua = 0 pistettä.</Typography><Stack gap={2}><AdminPlayerPicker data={data} round={round} player={player} onChange={p=>setPlayerId(p?.id||'')}/><TextField select label="Ottelutilanne" value={status} onChange={e=>setStatus(e.target.value as StatStatus)}><MenuItem value="pending">Odottaa tilastoja</MenuItem><MenuItem value="played">Tilastot syötetty</MenuItem><MenuItem value="bye">Ei ottelua</MenuItem></TextField>{player&&status==='played'&&<Box className="stats-fields">{fields[player.position].map(f=><TextField key={f.key} type="number" label={f.label} value={stats[f.key]??''} onChange={e=>setStats(old=>{const next={...old};if(e.target.value==='')delete next[f.key];else next[f.key]=Number(e.target.value);return next;})}/>)}</Box>}<Button variant="contained" disabled={!player} onClick={()=>run(async()=>{if(!player)return;if(status==='played'&&fields[player.position].some(f=>!Number.isFinite(stats[f.key])))throw new Error('Syötä kaikki tilastot, myös nollat.');await saveEntry({roundId:round,playerId:player.id,status,stats:status==='played'?stats:{}})})}>Tallenna pelaaja kierrokselle</Button></Stack></Panel></>
}

export default function App(){
 const [authUser,setAuthUser]=useState<User|null>(null),[authReady,setAuthReady]=useState(demo),[identity,setIdentity]=useState<Identity|null>(null);
 const [demoPerson,setDemoPerson]=useState(()=>demo?localStorage.getItem('nfl-demo-person')||'demo-1':'');
 const me=demo?demoPerson:authUser?.uid||'';
 const [data,setData]=useState<Snapshot>(()=>demo?restore():blank);const [page,setPage]=useState('home'),[round,setRound]=useState<RoundId>('WC'),[mobile,setMobile]=useState(false),[viewId,setViewId]=useState<string|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(!demo),[newName,setNewName]=useState(''),[newUser,setNewUser]=useState(false),[retry,setRetry]=useState(0);
 // Refresh local deadline-based UI even when no document changes.
 const [,setClock]=useState(0);
 useEffect(()=>{const timer=setInterval(()=>setClock(c=>c+1),2000);return()=>clearInterval(timer)},[]);
 const logout=()=>{void firebaseLogout().catch(e=>setError(messageFor(e)))};
 useEffect(()=>{if(demo||configError)return;return watchAuth(user=>{
  setAuthUser(user);setAuthReady(true);setIdentity(null);setData(blank);setLoading(true);setError('');setPage('home');setViewId(null);
 },e=>{setError(messageFor(e));setAuthReady(true)})},[]);
 useEffect(()=>{if(demo||!authUser)return;setIdentity(null);return watchIdentity(authUser.uid,i=>{setIdentity(i);setError('')},e=>setError(messageFor(e)))},[authUser?.uid,retry]);
 useEffect(()=>{if(demo||!authUser||!identity?.name)return;
  setLoading(true);setError('');
  return watchLeague(authUser.uid,identity.role,s=>{setData(s);setLoading(false);setError('')},e=>{setError(messageFor(e));setLoading(false)});
 },[authUser?.uid,identity?.name,identity?.role,retry]);
 useEffect(()=>{if(demo)localStorage.setItem(KEY,JSON.stringify(data))},[data]);
 const person=data.participants.find(p=>p.id===me);const canAdmin=demo||identity?.role==='ADMIN';
 const navigate=(id:string)=>{setPage(id);setMobile(false);setViewId(null)};
 const save=async(r:RoundId,p:Lineup)=>{if(demo)setData(old=>({...old,participants:old.participants.map(x=>x.id===me?{...x,lineups:{...x.lineups,[r]:p}}:x)}));else{try{await saveLineup(me,r,p)}catch(e){throw new Error(messageFor(e))}}};
 const saveRound=async(r:Round)=>{if(demo)setData(d=>({...d,rounds:d.rounds.map(x=>x.id===r.id?r:x)}));else{try{await persistRound(r)}catch(e){throw new Error(messageFor(e))}}};
 const savePlayer=async(p:Player)=>{if(demo)setData(d=>({...d,players:[...d.players,p]}));else{try{await persistPlayer(p)}catch(e){throw new Error(messageFor(e))}}};
 const saveEntry=async(e:Entry)=>{if(demo)setData(d=>({...d,entries:[...d.entries.filter(x=>!(x.roundId===e.roundId&&x.playerId===e.playerId)),e]}));else{const p=data.players.find(x=>x.id===e.playerId);if(!p)throw new Error('Pelaajaa ei löytynyt. Odota tietojen päivittymistä.');try{await persistEntry(e,p)}catch(err){throw new Error(messageFor(err))}}};
 const actualPerson=demo?(person||data.participants[0]):person;
 if(configError)return <Box p={4}><Alert severity="error">{configError}</Alert></Box>;
 if(!demo&&!authReady)return <Box p={4}><LinearProgress/><Typography mt={2}>Tarkistetaan kirjautumista…</Typography></Box>;
 if(!demo&&!authUser)return <Login/>;
 if(!demo&&identity&&identity.name===null)return <JoinLeague uid={me} onLogout={logout}/>;
 if(!actualPerson)return <Box p={4}><Typography variant="h5">{loading?'Ladataan kilpailua…':'Kilpailun tietoja ei voitu ladata.'}</Typography>{error&&<Alert severity="error" sx={{my:2}}>{error}</Alert>}<Button onClick={()=>setRetry(r=>r+1)}>Yritä uudelleen</Button><Button onClick={logout}>Kirjaudu ulos</Button></Box>;
 const navBody=<Box className="sidebar"><Stack direction="row" alignItems="center" gap={1.4} p={2.5} mb={2}><Avatar variant="rounded" sx={{width:44,height:44,bgcolor:'var(--steel-gold)',color:'var(--steel-ink)'}}><SportsFootball/></Avatar><Box><Typography fontFamily={'Barlow Condensed, system-ui, sans-serif'} fontSize={19} lineHeight={1} fontWeight={800} letterSpacing={.5}>PLAYOFF</Typography><Typography fontFamily={'Barlow Condensed, system-ui, sans-serif'} fontSize={15} lineHeight={1.2} letterSpacing={1} color="var(--steel-gold)" fontWeight={700}>CHALLENGE</Typography></Box></Stack><Typography className="nav-caption">KILPAILU</Typography><List sx={{px:1.5,py:1}}>{nav.filter(n=>n.id!=='admin'||canAdmin).map(n=><ListItemButton key={n.id} selected={page===n.id} onClick={()=>navigate(n.id)} sx={{borderRadius:2,mb:.5,'&.Mui-selected':{bgcolor:'var(--steel-gold)',color:'var(--steel-ink)'},'&.Mui-selected:hover':{bgcolor:'var(--steel-gold-hover)'},'&:hover':{bgcolor:'var(--steel-charcoal-hover)'}}}><ListItemIcon sx={{color:'inherit',minWidth:37}}>{n.icon}</ListItemIcon><ListItemText primary={n.label} primaryTypographyProps={{fontWeight:650,fontSize:14}}/></ListItemButton>)}</List><Box flex={1}/><Box p={2.5}><Divider sx={{borderColor:'var(--steel-dark-border)',mb:2}}/><Stack direction="row" alignItems="center" gap={1.2}><Avatar sx={{bgcolor:'var(--steel-charcoal-hover)',width:35,height:35,fontWeight:800,fontSize:14}}>{avatar(actualPerson.name)}</Avatar><Box flex={1}><Typography fontWeight={750} fontSize={14}>{actualPerson.name}</Typography><Typography fontSize={12} color="var(--steel-on-dark-dim)">{demo?'Demo-osallistuja':actualPerson.role==='ADMIN'?'Ylläpitäjä':'Osallistuja'}</Typography></Box></Stack>{demo?<Button sx={{mt:2,color:'var(--steel-gold)'}} startIcon={<Add/>} onClick={()=>setNewUser(true)}>Uusi demojoukkue</Button>:<Button sx={{mt:2,color:'var(--steel-on-dark-muted)'}} startIcon={<Logout/>} onClick={logout}>Kirjaudu ulos</Button>}</Box></Box>;
 return <Box className="shell"><Box className="desktop-nav">{navBody}</Box><Drawer open={mobile} onClose={()=>setMobile(false)} sx={{display:{md:'none'},'& .MuiDrawer-paper':{width:242}}}>{navBody}</Drawer><Box className="workspace"><AppBar position="sticky" elevation={0} color="inherit" sx={{borderBottom:'1px solid var(--steel-border)',bgcolor:'#fff'}}><Toolbar sx={{gap:1.5}}><Button sx={{display:{md:'none'},minWidth:0,p:1}} aria-label="Valikko" onClick={()=>setMobile(true)}><MenuIcon/></Button><Typography fontWeight={750} fontSize={14}>NFL Playoff Challenge</Typography><Box flex={1}/>{demo?<Chip size="small" label="Demotila" sx={{bgcolor:'var(--steel-gold-tint)',color:'var(--steel-gold-text)',fontWeight:800}}/>:<Chip size="small" icon={<Sync/>} label={error?"Yhteysvirhe":"Firebase"} variant="outlined" color={error?"error":"success"}/>}<Avatar sx={{width:32,height:32,bgcolor:'var(--steel-neutral)',color:'var(--steel-ink)',fontWeight:800,fontSize:12}}><PersonOutline fontSize="small"/></Avatar></Toolbar></AppBar><Container maxWidth="lg" sx={{py:{xs:3,md:4}}}>{demo&&<Alert severity="info" sx={{mb:2.5}} action={<Button color="inherit" size="small" onClick={()=>{setData(initial);setDemoPerson('demo-1');localStorage.setItem('nfl-demo-person','demo-1');setViewId(null)}}>Palauta demo</Button>}>Excelin 2026-esimerkkidata. Muutokset tallentuvat vain tähän selaimeen, eivät muille osallistujille.</Alert>}{error&&<Alert severity="error" sx={{mb:2}} action={<Button color="inherit" size="small" onClick={()=>setRetry(r=>r+1)}>Yritä uudelleen</Button>}>{error}</Alert>}{page==='home'&&<Dashboard person={actualPerson} data={data} onTeam={()=>navigate('team')} onView={id=>{setViewId(id);setPage('team')}}/>}{page==='team'&&<Team data={data} person={data.participants.find(p=>p.id===viewId)||actualPerson} round={round} setRound={setRound} editable={!viewId||viewId===actualPerson.id} onSave={save}/>} {page==='stats'&&<PlayerStats data={data} round={round} setRound={setRound}/>} {page==='rules'&&<Rules/>}{page==='admin'&&canAdmin&&<Admin data={data} round={round} setRound={setRound} saveRound={saveRound} saveEntry={saveEntry} savePlayer={savePlayer}/>}<Typography variant="caption" color="text.secondary" display="block" mt={4}>Playoff Challenge • 4 kierrosta · 9 pelipaikkaa</Typography></Container></Box><Dialog open={newUser} onClose={()=>setNewUser(false)} maxWidth="xs" fullWidth><DialogTitle>Uusi demojoukkue</DialogTitle><DialogContent><TextField autoFocus fullWidth label="Näyttönimi" value={newName} onChange={e=>setNewName(e.target.value)} sx={{mt:1}}/></DialogContent><DialogActions><Button onClick={()=>setNewUser(false)}>Peruuta</Button><Button variant="contained" disabled={!newName.trim()} onClick={()=>{const id=crypto.randomUUID();setData(d=>({...d,participants:[...d.participants,{id,name:newName.trim(),role:'USER',lineups:{}}]}));setDemoPerson(id);localStorage.setItem('nfl-demo-person',id);setNewName('');setNewUser(false);navigate('team')}}>Luo joukkue</Button></DialogActions></Dialog></Box>
}
