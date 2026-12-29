import test from 'node:test';
import assert from 'node:assert/strict';
import {basePoints,allowedPoints,allowedYards,roundIds,streak,validateLineup,emptyLineup,isOpen,leaderboard,slots} from '../shared/domain';
import type {Entry,Snapshot,Participant,Round} from '../shared/domain';
import demo from '../src/demo.json';
const fixture=demo as unknown as Snapshot;
const entry=(stats:Entry['stats'],status:Entry['status']='played'):Entry=>({roundId:'WC',playerId:'test',status,stats});
test('QB workbook example incl 2 rushing TD and fractional points',()=>{
 assert.ok(Math.abs(basePoints('QB',entry({passingYards:273,passingTD:1,interceptionsThrown:0,fumblesLost:0,twoPoint:0,rushingYards:33,rushingTD:2}))!-32.22)<1e-8);
});
test('negative and fractional values',()=>{
 assert.equal(basePoints('RB',entry({rushingYards:-5,rushingTD:0,receivingYards:0,receivingTD:0,fumblesLost:1,twoPoint:0})),-2.5);
});
test('kicking bins incl 50+ and missed PAT',()=>assert.equal(basePoints('K',entry({patMade:1,patMissed:1,fg0:1,fg20:1,fg30:1,fg40:1,fg50:1})),19));
test('defense threshold boundaries',()=>{
 assert.deepEqual([0,1,6,7,13,14,20,21,27,28,34,35].map(allowedPoints),[10,7,7,4,4,1,1,0,0,-1,-1,-4]);
 assert.deepEqual([0,99,100,199,200,299,300,399,400,449,450,499,500].map(allowedYards),[8,8,6,6,4,4,3,3,2,2,1,1,0]);
 assert.equal(basePoints('DEF',entry({sacks:2,interceptions:1,fumblesRecovered:2,safeties:0,touchdowns:0,returnTD:1,pointsAllowed:6,yardsAllowed:236})),25);
 assert.equal(basePoints('DEF',entry({},'bye')),0);
 assert.equal(basePoints('DEF',entry({},'pending')),null);
 assert.equal(basePoints('QB',entry({passingYards:100})),null);
});
test('multiplier follows player regardless of slot; gap resets',()=>{
 const lineups:Participant['lineups']={WC:['p'],DIV:[null,'p'],CONF:[null,'p'],SB:['p']};
 assert.deepEqual(roundIds.map(r=>streak(lineups,r,'p')),[1,2,3,4]);
 assert.equal(streak({...lineups,DIV:[]},'CONF','p'),1);
});
test('lineup validates count, uniqueness, position and eligibility',()=>{
 const picks=fixture.participants[0].lineups.WC!;
 assert.equal(validateLineup('WC',picks,fixture),null);
 assert.ok(validateLineup('WC',emptyLineup(),fixture));
 assert.ok(validateLineup('WC',[...picks.slice(0,8),picks[0]],fixture));
 assert.ok(validateLineup('WC',[picks[1],picks[0],...picks.slice(2)],fixture));
 assert.ok(validateLineup('SB',picks,fixture));
 assert.equal(picks.length,slots.length);
});
test('round opens and locks at exact boundaries',()=>{
 const round:Round={id:'WC',state:'OPEN',opensAt:'2026-01-01T10:00:00Z',locksAt:'2026-01-01T12:00:00Z'};
 assert.equal(isOpen(round,Date.parse(round.opensAt!)-1),false);
 assert.equal(isOpen(round,Date.parse(round.opensAt!)),true);
 assert.equal(isOpen(round,Date.parse(round.locksAt!)),false);
 assert.equal(isOpen({...round,state:'LOCKED'},Date.parse(round.opensAt!)),false);
});
test('historical totals match corrected Excel totals',()=>{
 const result=Object.fromEntries(leaderboard(fixture).map(x=>[x.person.id,Number(x.total.toFixed(2))]));
 assert.deepEqual(result,{'demo-4':877.90,'demo-1':818.20,'demo-2':669.96,'demo-6':654.96,'demo-5':594.32,'demo-3':314.80});
});
