import {describe,it,expect} from "vitest";
import {initialFormat,nextFormat,formatFinished,repeatedLeague,leaguePhase,promotedByPlayoff} from "./matchday-formats";
import type {DataPackCompetition} from "./datapack";
import {repairSouthAmericanCatalog} from "./south-american-catalog";
import type {Club} from "./clubs";
import {clubById,registerClubIdentities} from "./clubs";
import {phaseCalendar,annualPhaseSlots} from "./annual-calendar";
import {interleaveCalendar} from "./seasons";
import {clubNews} from "./club-news";
import {queueMoments,dismissMoment,isStar} from "./career-moments";
import {createCareer,bestEleven} from "./career";
import {parsePosition,formationSlots,roleFit,restorePosition} from "./player-positions";
import {repairPlayerValue} from "./player-economy";
import {calculateAwards,trackAnnualMatch} from "./annual-awards";
import {parseDataPack} from "./datapack";
import {verifiedPosition} from "./transfermarkt-positions";
import tmSnapshot from "./data/transfermarkt-positions.json";
import {brasil2026Squad,BRASILEIRAO_2026} from "./data/brasileirao-2026";
import {confirmedCompetitionGroups,standingZones} from "./standing-zones";
import {balancedGroupDraw,fixtureGroups,groupStandings} from "./competition-draw";
import {computeTable,type CareerV2,type Fixture} from "./career";
import {renewContinentalPlaces,directExchangeCount,championOf,accessPairs,accessPlayoffFixtures,accessExchange} from "./competition-qualification";
const comp=(name:string,size:number,type:DataPackCompetition["type"]="league"):DataPackCompetition=>({id:"test",name,type,teamIds:Array.from({length:size},(_,i)=>"team"+i),raw:{}});
describe("MATCHDAY competition formats",()=>{
 it("supports one, three and four turns with no duplicate round fixtures",()=>{const ids=comp("League",10).teamIds;for(const turns of [1,3,4]){const fs=repeatedLeague(ids,"2027","x","2027-01-01",turns);expect(fs.length).toBe(45*turns);expect(new Set(fs.map(f=>f.round)).size).toBe(9*turns);}});
 it("creates balanced continental league phases with unique opponents",()=>{const ids=comp("UEFA Champions League",36,"international").teamIds;for(const games of [6,8]){const fs=leaguePhase(ids,"x","2027-01-01",games);expect(fs.length).toBe(36*games/2);expect(new Set(fs.map(f=>f.round)).size).toBe(games);for(const round of new Set(fs.map(f=>f.round))){const rows=fs.filter(f=>f.round===round);expect(new Set(rows.flatMap(f=>[f.home,f.away])).size).toBe(36);}for(const id of ids){const home=fs.filter(f=>f.home===id),away=fs.filter(f=>f.away===id);expect(home.length).toBe(games/2);expect(away.length).toBe(games/2);expect(new Set([...home.map(f=>f.away),...away.map(f=>f.home)]).size).toBe(games);}}});
 it("advances UEFA league phase into eight two-leg ties and then round of 16",()=>{const p=comp("UEFA Champions League",36,"international");const rows=initialFormat(p,p.teamIds,"2027","2027-01-01")!;rows.forEach(f=>{f.hg=2;f.ag=1;});expect(formatFinished(p,rows)).toBe(false);const playoffs=nextFormat(p,rows,"2027","2027-04-01");expect(playoffs.length).toBe(16);playoffs.forEach(f=>{f.hg=1;f.ag=0;f.winner=f.home;});expect(nextFormat(p,[...rows,...playoffs],"2027","2027-05-01").length).toBe(16);});
 it("creates Serie C single round followed by two four-club groups",()=>{const p=comp("Brasileirão Série C",24),rows=initialFormat(p,p.teamIds,"2027","2027-04-01")!;expect(rows.length).toBe(276);rows.forEach(f=>{f.hg=1;f.ag=0;});const split=nextFormat(p,rows,"2027","2027-08-01");expect(split.length).toBe(24);expect(new Set(split.map(f=>f.formatGroup)).size).toBe(2);});
 it("creates Serie B access ties and returns four actual promoted clubs",()=>{const p=comp("Brasileirão Série B",20),rows=initialFormat(p,p.teamIds,"2027","2027-04-01")!;rows.forEach(f=>{f.hg=1;f.ag=0;});const ties=nextFormat(p,rows,"2027","2027-11-01");expect(ties.length).toBe(4);ties.forEach(f=>{f.hg=1;f.ag=0;f.winner=f.home;});expect(promotedByPlayoff(p,[...rows,...ties]).length).toBe(4);});
 it("advances Serie D through its six simulated access places",()=>{const p=comp("Brasileirão Série D",96),rows=initialFormat(p,p.teamIds,"2027","2027-04-01")!;expect(rows.length).toBe(480);for(let i=0;i<8&&!formatFinished(p,rows);i++){rows.forEach(f=>{if(f.hg==null){f.hg=1;f.ag=0;f.winner=f.home;}});rows.push(...nextFormat(p,rows,"2027","2027-08-01"));}rows.forEach(f=>{f.hg??=1;f.ag??=0;f.winner??=f.home;});expect(formatFinished(p,rows)).toBe(true);expect(new Set(promotedByPlayoff(p,rows)).size).toBe(6);});
 it("links the 47-club Libertadores and 44 direct Sul-Americana entrants through both dropouts",()=>{
 const lib=comp("Libertadores",47,"international"),sul={...comp("Copa Sul-Americana",44,"international"),id:"sul",teamIds:Array.from({length:44},(_,i)=>"sul"+i)};
 const settle=(rows:any[])=>rows.forEach(f=>{if(f.hg==null){f.hg=1;f.ag=0;f.winner=f.home;}});
 const l=initialFormat(lib,lib.teamIds,"2027","2027-02-01")!,a=initialFormat(sul,sul.teamIds,"2027","2027-03-01",true)!;
 expect(l.length).toBe(6);expect(a.length).toBe(16);settle(a);expect(nextFormat(sul,a,"2027","2027-03-02",l)).toEqual([]);
 for(const count of [16,8,96]){settle(l);const next=nextFormat(lib,l,"2027","2027-03-02");expect(next.length).toBe(count);l.push(...next);}
 const sg=nextFormat(sul,a,"2027","2027-04-01",l);expect(sg.length).toBe(96);expect(new Set(sg.flatMap(f=>[f.home,f.away])).size).toBe(32);a.push(...sg);settle(a);settle(l);
 const playoff=nextFormat(sul,a,"2027","2027-06-01",l);expect(playoff.length).toBe(16);expect(new Set(playoff.flatMap(f=>[f.home,f.away])).size).toBe(16);a.push(...playoff);settle(a);expect(nextFormat(sul,a,"2027","2027-07-01",l).length).toBe(16);
 });
 it("uses eleven first-round ties and five byes in the Concacaf Champions Cup",()=>{const p=comp("Concacaf Champions Cup",27,"international"),fs=initialFormat(p,p.teamIds,"2027","2027-02-01")!;expect(fs.length).toBe(22);fs.forEach(f=>{f.hg=1;f.ag=0;f.winner=f.home;});expect(nextFormat(p,fs,"2027","2027-03-01").length).toBe(16);});
 it("updates continental berths from completed local standings without duplicate entrants",()=>{
 const league={...comp("Brasileirão Série A",20),country:"Brasil",raw:{code:"D1"}};
 const lib={...comp("Libertadores",47,"international"),id:"lib",teamIds:[...league.teamIds.slice(10,16),...Array.from({length:41},(_,i)=>"foreign"+i)]};
 const sul={...comp("Sul-Americana",44,"international"),id:"sul",teamIds:[...league.teamIds.slice(16,20),...league.teamIds.slice(8,10),...Array.from({length:38},(_,i)=>"other"+i)]};
 const rows=repeatedLeague(league.teamIds,"2027",league.id,"2027-01-01",2);rows.forEach(f=>{f.hg=Number(f.home.slice(4))<Number(f.away.slice(4))?1:0;f.ag=1-f.hg;});
 const countries=new Map(league.teamIds.map(id=>[id,"Brasil"]));renewContinentalPlaces([lib,sul],[league,lib,sul],{[league.id]:rows},countries);
 expect(lib.teamIds.slice(0,6)).toEqual(league.teamIds.slice(0,6));expect(sul.teamIds.slice(0,6)).toEqual(league.teamIds.slice(6,12));expect(lib.teamIds.length).toBe(47);expect(sul.teamIds.length).toBe(44);expect(lib.teamIds.filter(id=>sul.teamIds.includes(id))).toEqual([]);
 });
 it("uses three relegation places for Premier League and four for League One",()=>{const lower={...comp("Championship",24),country:"Inglaterra"};expect(directExchangeCount({...comp("Premier League",20),country:"Inglaterra"},lower)).toBe(3);expect(directExchangeCount({...comp("League One",24),country:"Inglaterra"},lower)).toBe(4);});
 it("resolves aggregate champions from the second leg rather than the first",()=>{const p=comp("Cup",2,"cup"),rows=[{home:p.teamIds[0]!,away:p.teamIds[1]!,round:1,date:"2027-01-01",id:"final-ida",formatPhase:"Final",competition:"cup" as const,hg:1,ag:0,winner:p.teamIds[0]!},{home:p.teamIds[1]!,away:p.teamIds[0]!,round:2,date:"2027-01-08",id:"final-volta",formatPhase:"Final",competition:"cup" as const,hg:2,ag:0,winner:p.teamIds[1]!}];expect(championOf(rows)).toBe(p.teamIds[1]!);});
 it("plays two Argentine tournaments without ending the season after Apertura",()=>{
 const p={...comp("Primera División",30),country:"Argentina"},rows=initialFormat(p,p.teamIds,"2027","2027-01-01")!;
 expect(rows.length).toBe(210);
 for(let i=0;i<15&&!formatFinished(p,rows);i++){rows.forEach(f=>{if(f.hg==null){f.hg=1;f.ag=0;f.winner=f.home;}});rows.push(...nextFormat(p,rows,"2027","2027-01-01"));}
 rows.forEach(f=>{f.hg??=1;f.ag??=0;f.winner??=f.home;});
 expect(formatFinished(p,rows)).toBe(true);expect(rows.filter(f=>f.formatPhase==="Apertura · Final").length).toBe(1);expect(rows.filter(f=>f.formatPhase==="Clausura · Final").length).toBe(1);
 });
 it("plays both Paraguayan league tournaments with 44 games per club",()=>{const p={...comp("Primera División",12),country:"Paraguai"},rows=initialFormat(p,p.teamIds,"2027","2027-01-01")!;expect(rows.length).toBe(132);rows.forEach(f=>{f.hg=1;f.ag=0;});const second=nextFormat(p,rows,"2027","2027-06-01");expect(second.length).toBe(132);second.forEach(f=>{f.hg=1;f.ag=0;});expect(formatFinished(p,[...rows,...second])).toBe(true);});
 it("creates German relegation playoffs and exchanges only if the challenger wins",()=>{
 const upper={...comp("Bundesliga",18),id:"de1",country:"Alemanha",raw:{code:"D1"}};
 const lower={...comp("2. Bundesliga",18),id:"de2",country:"Alemanha",raw:{code:"D2"},teamIds:Array.from({length:18},(_,i)=>"lower"+i)};
 const ar=repeatedLeague(upper.teamIds,"2027",upper.id,"2027-01-01",2),br=repeatedLeague(lower.teamIds,"2027",lower.id,"2027-01-01",2);
 [...ar,...br].forEach(f=>{f.hg=1;f.ag=0;});
 const meta=[upper,lower],fixtures={[upper.id]:ar,[lower.id]:br};
 const pair=accessPairs(meta,fixtures)[0]!;expect(pair.ready).toBe(true);
 const rows=accessPlayoffFixtures(meta,fixtures,"2027-11-01")[pair.id]!;expect(rows.length).toBe(2);
 rows.forEach(f=>{f.hg=1;f.ag=0;});rows[1]!.winner=pair.b[2]!;
 expect(accessExchange(pair,rows)?.up.length).toBe(3);rows[1]!.winner=pair.a[15]!;expect(accessExchange(pair,rows)?.up.length).toBe(2);
 });
 it("plays the full EFL cup with 92 clubs, two-leg semis and a single final",()=>{
 const p=comp("Carabao Cup",92,"cup"),rows=initialFormat(p,p.teamIds,"2027","2027-01-01")!;
 expect(rows.length).toBe(28);
 for(let i=0;i<10&&!formatFinished(p,rows);i++){rows.forEach(f=>{if(f.hg==null){f.hg=1;f.ag=0;f.winner=f.home;}});rows.push(...nextFormat(p,rows,"2027","2027-01-01"));}
 rows.forEach(f=>{f.hg??=1;f.ag??=0;f.winner??=f.home;});
 expect(formatFinished(p,rows)).toBe(true);expect(rows.filter(f=>f.formatPhase==="Semifinais").length).toBe(4);expect(rows.filter(f=>f.formatPhase==="Final").length).toBe(1);expect(new Set(rows.flatMap(f=>[f.home,f.away])).size).toBe(92);
 });
 it("keeps MLS at 34 regular matches per club",()=>{const p=comp("MLS",30),rows=initialFormat(p,p.teamIds,"2027","2027-01-01")!;expect(rows.length).toBe(510);for(const id of p.teamIds)expect(rows.filter(f=>f.home===id||f.away===id).length).toBe(34);});
 it("filters competitions by current saved membership and newly qualified fixtures",()=>{
 const own={...comp("Liga",4),id:"own"},other={...comp("Other",4),id:"other",teamIds:["a","b","c","d"]};
 const cup={...comp("Cup",4,"cup"),id:"cup",teamIds:["team0","x","y","z"]};
 const make=(id:string,home:string,away:string):Fixture=>({home,away,round:1,date:"2027-01-01",competitionId:id,competition:"league"});
 const c={clubId:"team0",seasonState:{competitionMeta:[own,other,cup],divisions:{own:own.teamIds}}} as unknown as CareerV2;
 const fs=[make("own","team1","team2"),make("other","a","b"),make("cup","x","y"),make("qualified","team0","q")];
 expect(confirmedCompetitionGroups(c,fs).map(([id])=>id)).toEqual(["own","cup","qualified"]);expect(confirmedCompetitionGroups(c,fs,true).map(([id])=>id)).toEqual(["qualified"]);
 });
 it("shows Brazil A projected zones and only marks the champion after the season",()=>{
 const p={...comp("Brasileirão Série A",20),id:"1410",country:"Brasil"},rows=repeatedLeague(p.teamIds,"2027",p.id,"2027-01-01",2);
 const c={clubId:"team0",seasonState:{competitionMeta:[p],divisions:{[p.id]:p.teamIds}}} as unknown as CareerV2;
 const table=computeTable(rows,p.teamIds);let marks=standingZones(c,p.id,table,rows);
 expect(marks[table[0]!.clubId]!.map(x=>x.zone)).toEqual(["lib"]);expect(marks[table[4]!.clubId]![0]!.zone).toBe("pre");expect(marks[table[6]!.clubId]![0]!.zone).toBe("sul");expect(marks[table[16]!.clubId]![0]!.zone).toBe("reb");
 rows.forEach(f=>{f.hg=1;f.ag=0;});marks=standingZones(c,p.id,table,rows);expect(marks[table[0]!.clubId]!.map(x=>x.zone)).toEqual(["champion","lib"]);
 });
 it("does not mark non-South-American top leagues with Libertadores colors",()=>{
 const p={...comp("Premier League",20),country:"England"},rows=repeatedLeague(p.teamIds,"2027",p.id,"2027-01-01",2);
 const c={clubId:"team0",seasonState:{competitionMeta:[p]}} as unknown as CareerV2;
 expect(Object.values(standingZones(c,p.id,computeTable(rows,p.teamIds),rows)).flat().some(x=>x.zone==="lib")).toBe(false);
 });
 it("draws balanced, stable groups from strength pots without repeated clubs",()=>{
 const clubs=Array.from({length:32},(_,i)=>({id:"c"+i,rating:100-i,country:"country"+i%8}));
 const groups=balancedGroupDraw(clubs,8,"2027",true);
 expect(groups).toEqual(balancedGroupDraw(clubs,8,"2027",true));expect(groups).not.toEqual(balancedGroupDraw(clubs,8,"2028",true));
 expect(new Set(groups.flat()).size).toBe(32);for(const g of groups){expect(g.length).toBe(4);expect(new Set(g.map(id=>Math.floor(Number(id.slice(1))/8))).size).toBe(4);expect(new Set(g.map(id=>Number(id.slice(1))%8)).size).toBe(4);}
 });
 it("recovers old unlabeled groups and preserves existing scores",()=>{
 const p=comp("Brasileirão Série D",96),rows=initialFormat(p,p.teamIds,"2027","2027-01-01")!;
 expect(fixtureGroups(rows).length).toBe(16);expect(fixtureGroups(rows).every(g=>g.ids.length===6)).toBe(true);
 const legacy=rows.map(({formatGroup,...f})=>({...f,hg:2,ag:1}));
 const groups=fixtureGroups(legacy);expect(groups.length).toBe(16);expect(groups.every(g=>g.ids.length===6&&g.fixtures.every(f=>f.hg===2))).toBe(true);
 });
 it("keeps inter-group points in split league standings",()=>{
 const p=comp("Scottish Premiership",12),first=initialFormat(p,p.teamIds,"2027","2027-01-01")!;
 first.forEach(f=>{f.hg=1;f.ag=1;});const second=nextFormat(p,first,"2027","2027-06-01");second.forEach(f=>{f.hg=1;f.ag=1;});
 const g=fixtureGroups([...first,...second]).find(x=>x.name==="Título")!;
 expect(groupStandings(g,[...first,...second]).every(x=>x.p===38&&x.pts===38)).toBe(true);
 });
 it("counts cross-conference games in MLS standings",()=>{
 const p=comp("MLS",30),fs=initialFormat(p,p.teamIds,"2027","2027-01-01")!;
 fs.forEach(f=>{f.hg=1;f.ag=1;});const g=fixtureGroups(fs).find(x=>x.name==="Leste")!;
 expect(groupStandings(g,fs).every(x=>x.p===34&&x.pts===34)).toBe(true);
 });
 it("retains full international memberships and restores a missing national cup without fictional clubs",()=>{
 const countries=["Brasil","Argentina","Bolivia","Chile","Colombia","Ecuador","Paraguay","Peru","Uruguay","Venezuela"];
 const leagues=countries.map((country,n)=>({...comp("Top "+country,20),id:n===0?"1410":"league"+n,country,raw:{code:"D1"},teamIds:Array.from({length:20},(_,i)=>"nation"+n+"-"+i)}));
 const lower=[{...comp("Brasileirão Série B",20),id:"1420",country:"Brasil",raw:{code:"D2"},teamIds:Array.from({length:20},(_,i)=>"brB"+i)},{...comp("Brasileirão Série C",24),id:"1424",country:"Brasil",raw:{code:"D3"},teamIds:Array.from({length:24},(_,i)=>"brC"+i)},{...comp("Brasileirão Série D",96),id:"13200",country:"Brasil",raw:{code:"D4"},teamIds:Array.from({length:96},(_,i)=>"brD"+i)}];
 const clubs=[...leagues,...lower].flatMap(l=>l.teamIds.map((id,i)=>({id,rating:90-i%45} as Club)));
 const lib={...comp("Libertadores",8,"international"),id:"lib",teamIds:leagues[0]!.teamIds.slice(0,8)};
 const sul={...comp("Sul-Americana",6,"international"),id:"sul",teamIds:leagues[0]!.teamIds.slice(8,14)};
 const fixed=repairSouthAmericanCatalog([...leagues,...lower,lib,sul],clubs);
 const a=fixed.find(x=>x.id==="lib")!,b=fixed.find(x=>x.id==="sul")!,cup=fixed.find(x=>x.name==="Copa do Brasil")!;
 expect(a.teamIds.length).toBe(47);expect(b.teamIds.length).toBe(44);expect(a.teamIds.filter(id=>b.teamIds.includes(id))).toEqual([]);
 expect(b.teamIds.slice(0,6)).toEqual(sul.teamIds);expect(cup.teamIds.length).toBe(128);expect(cup.teamIds.every(id=>clubs.some(c=>c.id===id))).toBe(true);
 expect(cup.teamIds.includes(leagues[0]!.teamIds[0]!)).toBe(true);expect(initialFormat(cup,cup.teamIds,"2027","2027-01-01")?.length).toBe(64);
 expect(initialFormat(b,b.teamIds,"2027","2027-01-01",true)?.length).toBe(16);
 const again=repairSouthAmericanCatalog(fixed,clubs);expect(again.find(x=>x.id==="lib")?.teamIds).toEqual(a.teamIds);expect(again.find(x=>x.id==="sul")?.teamIds).toEqual(b.teamIds);
 });
 it("displays confirmed cups even before a club's fixtures have been drawn",()=>{
 const p={...comp("Copa do Brasil",128,"cup"),id:"copa"};
 const c={clubId:p.teamIds[0],seasonState:{competitionMeta:[p],divisions:{}}} as unknown as CareerV2;
 expect(confirmedCompetitionGroups(c,[])).toEqual([["copa",[]]]);
 });
 it("keeps annual continental and national knockout stages in their intended months",()=>{
 const f:Fixture={home:"a",away:"b",round:1,date:"2027-03-01",competition:"cup",competitionName:"Libertadores",formatPhase:"Oitavas"};
 expect(phaseCalendar(f,"2027")?.date).toBe("2027-08-11");expect(phaseCalendar({...f,formatPhase:"Final"},"2027")?.date).toBe("2027-11-27");
 expect(phaseCalendar({...f,competitionName:"Copa do Brasil",formatPhase:"Final"},"2027")?.date).toBe("2027-12-05");
 expect(phaseCalendar({...f,formatPhase:"Fase regular"},"2027",5)?.date).toBe("2027-05-26");
 });
 it("resolves saved numeric club IDs without displaying them as names",()=>{
 registerClubIdentities([{id:"987654",name:"Clube de Teste",short:"CT"} as Club]);
 expect(clubById("987654").name).toBe("Clube de Teste");expect(clubById("998877").name).not.toBe("998877");
 });
 it("schedules annual phases after their planned dates without changing completed matches",()=>{
 const base:Fixture={home:"a",away:"b",round:1,date:"2027-01-06",competition:"cup",competitionName:"Libertadores",competitionId:"lib",formatPhase:"Oitavas"};
 const old={...base,round:0,id:"played",formatPhase:"Fase regular",hg:2,ag:1,date:"2027-05-06"};
 const first={...base,id:"tie-ida"},second={...base,id:"tie-volta",home:"b",away:"a"};
 const rows=[old,first,second];interleaveCalendar(rows,"2027-01-01","2027");
 expect(old.date).toBe("2027-05-06");expect(first.date>="2027-08-11").toBe(true);expect(second.date>="2027-08-18").toBe(true);expect(Date.parse(second.date)-Date.parse(first.date)).toBeGreaterThanOrEqual(3*86400000);
 });
 it("queues an introductory conference once and persists its answers",()=>{
 const c=createCareer("Teste","corinthians"),opened=queueMoments(null,c);
 expect(opened.moments?.pending[0]?.kind).toBe("intro");
 const dismissed=dismissMoment(opened,"intro","Vamos trabalhar jogo a jogo.");
 expect(queueMoments(null,JSON.parse(JSON.stringify(dismissed))).moments?.pending).toEqual([]);
 expect(dismissed.news[0]?.body).toBe("Vamos trabalhar jogo a jogo.");
 expect(isStar({rating:85})).toBe(true);expect(isStar({rating:84})).toBe(false);
 });
 it("detects a confirmed title only once and a new knockout stage",()=>{
 const c=createCareer("Teste","corinthians"),p={...comp("Copa do Brasil",4,"cup"),id:"cup-test",teamIds:[c.clubId,"a","b","d"]};
 const semi:Fixture={home:c.clubId,away:"a",round:1,date:c.date,competition:"cup",competitionId:p.id,competitionName:p.name,formatPhase:"Semifinais"};
 const base={...c,fixtures:[],moments:{initialized:true,pending:[],seen:[]},seasonState:{schema:1,clubs:[],divisions:{},cup:[],history:[],competitionMeta:[p],competitionFixtures:{[p.id]:[semi]}}} as CareerV2;
 const done={...semi,hg:2,ag:0,winner:c.clubId};
 const final={...semi,round:2,away:"b",formatPhase:"Final",date:"2026-02-01"};
 const next={...base,seasonState:{...base.seasonState!,competitionFixtures:{[p.id]:[done,final]}}};
 const advanced=queueMoments(base,next);expect(advanced.moments?.pending.some(e=>e.kind==="advance")).toBe(true);
 const finished={...advanced,seasonState:{...advanced.seasonState!,competitionFixtures:{[p.id]:[done,{...final,hg:2,ag:1,winner:c.clubId}]}}};
 const won=queueMoments(advanced,finished);expect(won.moments?.pending.filter(e=>e.kind==="champion")).toHaveLength(1);
 expect(queueMoments(won,won).moments?.pending.filter(e=>e.kind==="champion")).toHaveLength(1);
 });
 it("queues a joint star presentation and an important departure only after a completed transfer",()=>{
 const c=createCareer("Teste","corinthians"),star={...c.squad[0]!,id:"new-star",name:"Estrela",rating:90,clubId:c.clubId};
 const base={...c,moments:{initialized:true,pending:[],seen:[]}};
 const tr={id:"tr1",date:c.date,player:star.name,playerId:star.id,from:"flamengo",to:c.clubId,kind:"buy" as const,fee:100,wage:10,ai:false};
 const joined=queueMoments(base,{...base,squad:[...base.squad,star],transferHistory:[tr]});
 expect(joined.moments?.pending.some(e=>e.kind==="signing"&&e.player===star.name)).toBe(true);
 const sold=queueMoments(joined,{...joined,squad:joined.squad.filter(x=>x.id!==star.id),transferHistory:[{...tr,id:"tr2",from:c.clubId,to:"flamengo"},tr]});
 expect(sold.moments?.pending.some(e=>e.kind==="sale"&&e.player===star.name)).toBe(true);
 });
 it("repairs missing and zero imported values and retains natural fullback roles",()=>{
 const pack=parseDataPack(JSON.stringify({players:[{id:"p",clubId:"c",name:"Lateral",position:"Lateral direito",rating:75,value:0,age:24},{id:"q",clubId:"c",name:"Volante",position:"Volante"}]}),"pack.json");
 expect(pack.squads["c"]![0]).toMatchObject({pos:"DEF",role:"LD"});
 expect(pack.squads["c"]![0]!.value).toBeGreaterThan(0);expect(pack.squads["c"]![1]).toMatchObject({pos:"MEI",role:"VOL",rating:60,age:24});
 expect(repairPlayerValue({...pack.squads["c"]![0]!,clubId:"livre",value:0}).value).toBe(0);
 expect(parsePosition("Left-back")).toMatchObject({pos:"DEF",role:"LE"});
 });
 it("assigns specialists to their natural slots rather than selecting eleven by reputation",()=>{
 const slots=formationSlots("4-3-3"),base=createCareer("Teste","corinthians").squad[0]!;
 const players=slots.map((s,i)=>({...base,id:"role"+i,role:s.role,pos:s.group,rating:72}));
 players.push({...base,id:"high",role:"LD",pos:"DEF",rating:99});
 const xi=bestEleven(players);expect(xi.map(p=>p.role)).toEqual(slots.map(s=>s.role));
 expect(xi[4]?.id).toBe("high");expect(xi[6]?.role).toBe("VOL");
 });
 it("selects awards from actual match statistics and does not invent keeper records",()=>{
 const c=createCareer("Teste","corinthians"),base=c.squad[0]!,keeper={...base,id:"keeper",pos:"GOL" as const,name:"Goleiro"},striker={...base,id:"striker",pos:"ATA" as const,name:"Atacante"};
 const f:Fixture={home:c.clubId,away:"flamengo",date:c.date,round:1,hg:2,ag:0,competition:"league",goals:[{clubId:c.clubId,playerId:striker.id,player:striker.name,minute:10},{clubId:c.clubId,playerId:striker.id,player:striker.name,minute:60}]};
 trackAnnualMatch(c,f,[{player:keeper,minutes:90},{player:striker,minutes:90}],[]);
 const awards=calculateAwards(c,[f]);expect(awards.boot?.id).toBe(striker.id);expect(awards.keeper?.id).toBe(keeper.id);expect(awards.keeper?.cleanSheets).toBe(1);expect(new Set(awards.team.map(p=>p.id)).size).toBe(awards.team.length);
 });
 it("preserves the real source position, alternatives and explicit numeric dictionaries",()=>{
 const pack=parseDataPack(JSON.stringify({positions:[{id:7,name:"Centre-Back"},{id:8,name:"Right Back"}],players:[{id:"a",clubId:"c",name:"Zagueiro",pos:"MEI",position:7,secondaryPositions:[8]},{id:"b",clubId:"c",name:"Incerto",position:99}]}),"roles.json");
 const z=pack.squads["c"]![0]!;expect(z.pos).toBe("DEF");expect(z.role).toBe("ZAG");expect(z.secondaryRoles).toEqual(["LD"]);
 expect(roleFit(z,formationSlots("4-3-3")[4]!)).toBe(1);
 expect(pack.squads["c"]![1]!.positionUnknown).toBe(true);
 expect(restorePosition({...z,pos:"MEI"}).pos).toBe("DEF");
 expect(parsePosition("ZAG/LE")).toMatchObject({pos:"DEF",role:"ZAG",secondaryRoles:["LE"]});
 });
 it("retains all documented roles in the built-in Brazilian roster and fixes old saves",()=>{
 const players=brasil2026Squad("flamengo");
 expect(players.find(p=>p.name==="Léo Ortiz")).toMatchObject({pos:"DEF",role:"ZAG"});
 expect(players.find(p=>p.name==="Erick Pulgar")).toMatchObject({pos:"MEI",role:"VOL"});
 expect(players.find(p=>p.name==="Alex Sandro")).toMatchObject({pos:"DEF",role:"LE"});
 for(const team of Object.values(BRASILEIRAO_2026))for(const p of team.players)if(p.role)expect(p.positionUnknown).toBe(false);
 const {role,...unknown}=players[0]!;expect(restorePosition({...unknown,positionSource:"99",pos:"MEI"}).positionUnknown).toBe(true);
 });
 it("corrects a real defender incorrectly imported as a midfielder using Transfermarkt and does not match another club's namesake",()=>{
 const c=createCareer("Teste","corinthians"),p={...c.squad[0]!,id:"test-tm",name:"Gustavo Henrique",age:33,real:true,academy:false,pos:"MEI" as const,role:"MC" as const};
 expect(verifiedPosition(p,"Corinthians")).toMatchObject({pos:"DEF",role:"ZAG",positionVerified:"transfermarkt"});
 expect(verifiedPosition(p,"Different Club")).toEqual(p);
 expect(parsePosition("Defender - Centre-Back")).toMatchObject({pos:"DEF",role:"ZAG"});
 expect(parsePosition("Lateral Dir.")).toMatchObject({pos:"DEF",role:"LD"});
 expect(verifiedPosition({...p,name:"Raniele",age:29},"SC Corinthians")).toMatchObject({role:"VOL",secondaryRoles:["ZAG","MC"]});
 });
 it("matches international snapshot positions beyond Corinthians when reference is bundled",()=>{
 const rows=tmSnapshot.rows as unknown as [string,string,string,string,string,string?][];
 if(!rows.length)return;
 const c=createCareer("Teste","corinthians");
 const distinct=rows.filter(r=>!r[2].toLowerCase().includes("corinthians")&&!!parsePosition(r[4]).role);
 expect(new Set(distinct.map(r=>r[2])).size).toBeGreaterThan(300);
 for(const row of distinct.slice(0,100)){
  const [id,name,club,birth,position]=row;
  const p={...c.squad[0]!,id:"tm-"+id,name,age:2026-Number(birth),real:true,academy:false,transfermarktId:id,pos:"MEI" as const,role:"MC" as const};
  expect(verifiedPosition(p,club).role).toBe(parsePosition(position).role);
 }
 });
 it("preserves incomplete membership rather than inventing clubs",()=>{const p=comp("UEFA Champions League",35,"international");expect(initialFormat(p,p.teamIds,"2027","2027-01-01")).toBeUndefined();});
});

it("runs a 32-club world cup with 48 group and 15 knockout matches",()=>{const p=comp("FIFA Club World Cup",32,"international");const rows=initialFormat(p,p.teamIds,"2029","2029-06-01")!;expect(rows).toHaveLength(48);for(let i=0;i<5;i++){for(const f of rows){f.hg=1;f.ag=0;if(f.competition==="cup")f.winner=f.home;}const next=nextFormat(p,rows,"2029","2029-06-01");if(!next.length)break;rows.push(...next);}expect(rows).toHaveLength(63);expect(formatFinished(p,rows)).toBe(true);});
it("requires six identified confederation champions for intercontinental bracket",()=>{const p=comp("FIFA Intercontinental Cup",6,"international");expect(initialFormat(p,p.teamIds,"2027","2027-09-01")).toEqual([]);const [afc,caf,ofc,conmebol,concacaf,uefa]=p.teamIds;p.raw["intercontinentalSlots"]={afc,caf,ofc,conmebol,concacaf,uefa};const rows=initialFormat(p,p.teamIds,"2027","2027-09-01")!;for(let i=0;i<5;i++){for(const f of rows){f.hg=1;f.ag=0;f.winner=f.home;}const next=nextFormat(p,rows,"2027","2027-09-01");if(!next.length)break;rows.push(...next);}expect(rows).toHaveLength(5);expect(rows.at(-1)?.away).toBe(uefa);expect(formatFinished(p,rows)).toBe(true);});

it("does not create a club world cup in a non-edition season",()=>{const p=comp("FIFA Club World Cup",32,"international");expect(initialFormat(p,p.teamIds,"2028","2028-01-01")).toEqual([]);});
it("alternates African and Asian champions in the Intercontinental opening",()=>{const p=comp("FIFA Intercontinental Cup",6,"international");const [afc,caf,ofc,conmebol,concacaf,uefa]=p.teamIds;p.raw["intercontinentalSlots"]={afc,caf,ofc,conmebol,concacaf,uefa};expect(initialFormat(p,p.teamIds,"2027","2027-09-01")?.[0]?.home).toBe(caf);expect(initialFormat(p,p.teamIds,"2028","2028-09-01")?.[0]?.home).toBe(afc);});
