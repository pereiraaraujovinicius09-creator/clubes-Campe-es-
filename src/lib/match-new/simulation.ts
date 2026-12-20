import {passFlight,passHeight} from "./flight";
import {decideAction,pressUtility} from "./utility-ai";
import { playerAttributes } from "../game/player-traits";
import {FORMATIONS,formationSlots,normalizeFormation,roleFit} from "../game/player-positions";
import type { ClubInput, MatchAthlete, MatchClub, MatchFormation, MatchGoal, MatchLog, MatchMood, MatchNumbers, MatchSide, MatchWorld, PlayerRole, SquadInput } from "./model";

const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const opposite=(s:MatchSide):MatchSide=>s==="home"?"away":"home";
const emptyStats=():MatchNumbers=>({shots:0,target:0,possession:0,passes:0,completedPasses:0,tackles:0,fouls:0,corners:0,xg:0,saves:0,offsides:0,yellows:0,reds:0});
const first=["Lucas","Gabriel","Matheus","Rafael","Thiago","Bruno","Diego","Caio","Igor","Vitor","Pedro","André","Renan","Danilo","Felipe","Hugo","Marcos","João"];
const last=["Silva","Santos","Souza","Oliveira","Pereira","Lima","Costa","Ribeiro","Almeida","Rocha","Martins","Barbosa","Araújo","Teixeira"];
const formations=Object.fromEntries(FORMATIONS.map(f=>[f,formationSlots(f).map(s=>[s.point.x,s.point.y] as [number,number])])) as Record<MatchFormation,[number,number][]>;
function rng(w:MatchWorld){w.seed=(Math.imul(w.seed,1664525)+1013904223)>>>0;return w.seed/4294967296;}
function hash(s:string){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h;}
const highlightKinds=new Set<MatchLog["kind"]>(["goal","shot","save","miss","yellow","red","sub","injury","halftime","fulltime","tactic","penalty","corner"]);
function log(w:MatchWorld,kind:MatchLog["kind"],text:string,side?:MatchSide,detail:Partial<Pick<MatchLog,"playerId"|"assistPlayerId"|"outgoingPlayerId"|"highlight">>={}){
 const entry:MatchLog={id:w.nextEvent++,minute:w.minute,kind,text,...(side?{side}:{}),...detail};
 w.highlights??=w.events.filter(e=>highlightKinds.has(e.kind)).reverse();
 if(highlightKinds.has(kind)){entry.highlight=detail.highlight??true;w.highlights.push(entry);}
 w.events.unshift(entry);w.events=w.events.slice(0,80);
}
function posRole(s?:string):PlayerRole{const v=(s??"").toLowerCase();if(v.includes("gol")||v.includes("goal"))return"GOL";if(["def","zag","ld","le"].some(x=>v.includes(x)))return"DEF";if(["mei","mid","vol","mc"].some(x=>v.includes(x)))return"MEI";return"ATA";}
function buildAthlete(fixtureSeed:string,id:string,name:string,role:PlayerRole,rating:number,number:number,traits?:unknown,condition?:{stamina?:number;energy?:number;fatigue?:number;injured?:boolean;injuryDays?:number;role?:import("../game/player-positions").Role;secondaryRoles?:import("../game/player-positions").Role[];positionUnknown?:boolean}):MatchAthlete{
 const r=hash(id);const roll=(n:number)=>((Math.imul(r+n,1103515245)+12345)>>>0)%17-8;
 // Variation affects match-day execution only, never the saved overall.
 const consistency = (traits as {consistency?:unknown} | undefined)?.consistency;
 const spread = typeof consistency === "number" && Number.isFinite(consistency)
   ? (100-clamp(consistency,0,100))*0.07 : 0;
 const form = Math.round(((hash(fixtureSeed+":"+id+":form")%2001)/1000-1)*spread);
 const attr=playerAttributes({id,pos:role,rating:rating+form});
 return {id,name,role,...(condition?.role?{naturalRole:condition.role}:{}),secondaryRoles:condition?.secondaryRoles??[],positionUnknown:!!condition?.positionUnknown,number,rating,pace:attr.pace,passing:attr.passing,shooting:attr.finishing,tackling:attr.tackling,vision:attr.vision,reflexes:attr.reflexes,handling:attr.handling,control:attr.control,positioning:attr.positioning,composure:attr.composure,stamina:clamp(condition?.stamina??(78+roll(6)),50,99),morale:clamp((traits as {morale?:number}|undefined)?.morale??70,0,100),energy:clamp(condition?.energy??100,0,100),fatigue:clamp(condition?.fatigue??0,0,100),yellow:false,red:false,injured:condition?.injured??false,injuryDays:condition?.injuryDays??0,goals:0,assists:0,ratingMatch:6.5,traits};
}
export function buildSquad(seed:string,rating:number,input:SquadInput[]=[]):MatchAthlete[]{
 const roles:PlayerRole[]=["GOL","DEF","DEF","DEF","DEF","MEI","MEI","MEI","ATA","ATA","ATA","GOL","DEF","DEF","MEI","MEI","ATA","ATA"];
 // Career already supplies its chosen XI in order; never reorder or silently replace it.
 if(input.length>=11)return input.map((p,i)=>buildAthlete(seed,p.id,p.name,posRole(p.pos),p.rating,i+1,p.traits,p));
 const used=new Set<number>();
 return roles.map((role,i)=>{
   const idx=input.findIndex((p,k)=>!used.has(k)&&posRole(p.pos)===role);
   if(idx>=0)used.add(idx);
   const item=idx>=0?input[idx]:undefined,id=item?.id??seed+"-new-"+i;
   return buildAthlete(seed,id,item?.name??first[hash(id)%first.length]+" "+last[hash(id+":surname")%last.length],item?posRole(item.pos):role,item?.rating??clamp(rating-4+(hash(id)%9)-(i>10?3:0),35,99),i+1,item?.traits,item);
 });
}
export function buildClub(input:ClubInput,squad:MatchAthlete[],formation:MatchFormation,boost?:{energyDrainMult:number;halftimeEnergyBonus:number}):MatchClub{
 formation=normalizeFormation(formation);
 const starters=squad.slice(0,11);const anchors:Record<string,{x:number;y:number}>={};starters.forEach((p,i)=>{const [x,y]=formations[normalizeFormation(formation)][i]??[50,50];anchors[p.id]={x,y};});
 return {...(input.id?{id:input.id}:{}),name:input.name,short:input.short,color:input.color,color2:input.color2??input.color,rating:input.rating,formation,mentality:"equilibrada",pressing:1,starters,bench:squad.slice(11),substitutions:5,anchors,energyDrainMult:boost?.energyDrainMult??1,halftimeEnergyBonus:boost?.halftimeEnergyBonus??0};
}
function emptyPositions(club:MatchClub,side:MatchSide){
 const map:MatchWorld["positions"][MatchSide]={};
 club.starters.forEach((p,i)=>{const [lx,y]=formations[normalizeFormation(club.formation)][i]??[50,50];const anchor=club.anchors?.[p.id]??{x:lx,y};const x=side==="home"?anchor.x:100-anchor.x;map[p.id]={x,y:anchor.y,tx:x,ty:anchor.y,facing:side==="home"?1:-1};});
 return map;
}
export function createWorld(home:MatchClub,away:MatchClub,seed:string,managed:MatchSide):MatchWorld{
 const seedNum=hash(seed)||1;const carrier=home.starters.find(p=>p.role==="MEI")??home.starters.find(p=>p.role==="ATA")??home.starters[1];
 const w:MatchWorld={seed:seedNum,elapsed:0,minute:0,half:1,added:0,running:false,finished:false,score:{home:0,away:0},ball:{x:50,y:50,z:0,side:"home",ownerId:carrier?.id??null,targetId:null,lastPasserId:null,mode:"kickoff",vx:0,vy:0,vz:0},clubs:{home,away},positions:{home:emptyPositions(home,"home"),away:emptyPositions(away,"away")},stats:{home:emptyStats(),away:emptyStats()},events:[],goals:[],momentum:0,managed,nextEvent:1};
 log(w,"kickoff",`Bola rolando! ${home.name} x ${away.name}`);return w;
}
const local=(x:number,s:MatchSide)=>s==="home"?x:100-x;
const world=(x:number,s:MatchSide)=>s==="home"?x:100-x;
// Team-level tactical assignments: at most two support outlets, one presser
// and unique marking targets. Anchors keep players in their formation sectors.
type TeamPlan={line?:number;presserId?:string|undefined;support:Map<string,number>;marks:Map<string,string>;coverId?:string|undefined};
function teamPlan(w:MatchWorld,s:MatchSide):TeamPlan{
 const club=w.clubs[s],rival=opposite(s),ballX=local(w.ball.x,s);
 const players=club.starters.filter(p=>!p.red&&!p.injured&&p.role!=="GOL"&&w.positions[s][p.id]);
 const plan:TeamPlan={support:new Map(),marks:new Map()};
 const defending=w.ball.side!==s,loose=w.ball.mode==="loose";
 const distance=(p:MatchAthlete)=>Math.hypot(w.positions[s][p.id]!.x-w.ball.x,w.positions[s][p.id]!.y-w.ball.y);
 if(defending||loose){
  const ranked=[...players].sort((a,b)=>distance(a)-distance(b));
  plan.presserId=loose?ranked[0]?.id:players.map(p=>({p,value:pressUtility(distance(p),p.energy,p.fatigue??0,p.tackling,club.pressing)+(club.tactics?.playerInstructions?.[p.id]?.pressing==="alta"?.08:0)})).sort((a,b)=>b.value-a.value)[0]?.p.id;
  if(loose)return plan;
  plan.coverId=ranked.find(p=>p.id!==plan.presserId&&p.role!=="ATA"&&distance(p)<26)?.id;
  const available=w.clubs[rival].starters.filter(p=>!p.red&&!p.injured&&p.role!=="GOL"&&p.id!==w.ball.ownerId&&w.positions[rival][p.id]);
  const used=new Set<string>();
  for(const p of players){
   if(p.id===plan.presserId||p.id===plan.coverId)continue;
   const ins=club.tactics?.playerInstructions?.[p.id];
   if((ins?.marking??club.tactics?.marking)!=="individual")continue;
   const q=w.positions[s][p.id]!,a=club.anchors[p.id];
   const candidate=available.filter(r=>!used.has(r.id)).map(r=>{const t=w.positions[rival][r.id]!;return {id:r.id,d:Math.hypot(q.x-t.x,q.y-t.y)+.4*Math.hypot(local(t.x,s)-(a?.x??local(q.x,s)),t.y-(a?.y??q.y))};}).sort((a,b)=>a.d-b.d)[0];
   if(candidate&&candidate.d<36){used.add(candidate.id);plan.marks.set(p.id,candidate.id);}
  }
 }else if(w.ball.mode==="held"||w.ball.mode==="pass"){
  // Attackers wait just onside until release. The ball sets the line on a breakaway.
  const lastLine=w.clubs[rival].starters.filter(p=>!p.red).map(p=>local(w.positions[rival][p.id]?.x??50,s)).sort((a,b)=>b-a);
  if(lastLine.length>=2)plan.line=Math.max(50,ballX,lastLine[1]!);
  const candidates=players.filter(p=>p.id!==w.ball.ownerId&&p.id!==w.ball.targetId&&p.role!=="DEF").map(p=>{const a=club.anchors[p.id],q=w.positions[s][p.id]!;return {p,y:a?.y??q.y,d:Math.hypot((a?.x??local(q.x,s))-ballX,(a?.y??q.y)-w.ball.y)};}).sort((a,b)=>a.d-b.d);
  const left=candidates.find(c=>c.y<=w.ball.y),right=candidates.find(c=>c.y>w.ball.y);
  if(left)plan.support.set(left.p.id,-1);
  if(right)plan.support.set(right.p.id,1);
 }
 return plan;
}
function targetFor(w:MatchWorld,s:MatchSide,p:MatchAthlete,i:number,plan:TeamPlan):{x:number;y:number}{
 const presserId=plan.presserId;const club=w.clubs[s];const anchor=club.anchors?.[p.id];const [defaultX,defaultY]=formations[normalizeFormation(club.formation)][i]??[50,50];const bx=anchor?.x??defaultX,by=anchor?.y??defaultY;const attackX=local(w.ball.x,s);const has=w.ball.side===s;let x=bx,y=by;
 const carrier=w.ball.ownerId===p.id&&w.ball.side===s;
 const t=club.tactics,ins=t?.playerInstructions?.[p.id];
 if(p.role==="GOL"){x=7+clamp(attackX-65,0,20)*.12;y=50+(w.ball.y-50)*.22;}
 else if(carrier){const advance=p.role==="ATA"?13:p.role==="MEI"?9:5;x=attackX+advance;y=clamp(w.ball.y+(50-w.ball.y)*.22+(by-50)*.05,8,92);}
 else if(p.role==="DEF"){x=bx+(attackX-48)*(has?.2:.13)+(has?5:-6);y=by+(w.ball.y-by)*.2;}
 else if(p.role==="MEI"){x=bx+(attackX-48)*.3+(has?10:-6);y=by+(w.ball.y-by)*.3;}
 else{x=bx+(attackX-48)*.24+(has?15:-10);y=by+(w.ball.y-by)*.24;}
 if(w.restart){
  if(w.restart.side===s&&w.restart.takerId===p.id)return {x:w.restart.x,y:w.restart.y};
  if(w.restart.side!==s&&w.restart.kind==="freekick"&&p.role==="DEF"&&attackX<39){
   const defenders=club.starters.filter(a=>a.role==="DEF"&&!a.red&&!a.injured);
   const k=defenders.findIndex(a=>a.id===p.id);
   if(k>=0&&k<3)return {x:world(clamp(attackX-9,6,94),s),y:clamp(w.restart.y+(k-1)*3.2,7,93)};
  }
 }
 if(w.ball.mode==="loose"&&presserId===p.id)return {x:clamp(w.ball.x,1,99),y:clamp(w.ball.y,1,99)};
 if(has&&w.ball.mode==="pass"&&w.ball.targetId===p.id&&w.ball.passDestination)return w.ball.passDestination;
 if(!has&&p.role!=="GOL"){
   if(presserId===p.id){x=attackX;y=w.ball.y;}
   else x+=club.pressing*(t?.defensiveLine==="alta"?3:1.5);
 }
 if(p.role!=="GOL"&&!carrier&&t){
   y=50+(y-50)*(t.width==="ampla"?1.18:t.width==="estreita"?.78:1);
   x+=p.role==="DEF"?(t.defensiveLine==="alta"?8:t.defensiveLine==="baixa"?-7:0):0;
   x+=has?(t.depth==="alta"?5:t.depth==="baixa"?-5:0):0;
   x+=has?(ins?.attackSupport==="alta"?4:ins?.attackSupport==="baixa"?-4:0):(ins?.defensiveCover==="alta"?-4:ins?.defensiveCover==="baixa"?2:0);
   if(ins?.role==="Ponta")y=50+(y-50)*1.15;else if(ins?.role==="Volante"&&!has)x-=3;else if(ins?.role==="Centroavante"&&has)x+=3;else if(ins?.role==="Lateral"&&has)y=50+(y-50)*1.12;
 }
 if(has&&club.mentality==="ofensiva"&&p.role!=="GOL")x+=7;
 if(has&&club.mentality==="defensiva"&&p.role!=="GOL")x-=5;
 // A pressing player must approach the ball itself, not a modified formation anchor.
 if(!has&&presserId===p.id)return {x:w.ball.x,y:w.ball.y};
 if(!carrier&&p.role!=="GOL"){
  const outlet=plan.support.get(p.id);
  if(outlet!==undefined){
   const short=t?.possession||t?.buildUp==="curto";
   const ahead=t?.counterAttack&&!short?17:short?5:10;
   x=clamp(attackX+ahead,bx-14,bx+17);
   y=clamp(w.ball.y+outlet*(short?15:21),by-17,by+17);
  }else if(has&&p.role==="ATA"&&t?.counterAttack){x+=5;}
  if(!has&&plan.coverId===p.id){
   // Drop into the channel behind the presser and protect the inside shoulder.
   x=clamp(attackX-7,Math.max(5,bx-21),bx+14);
   y=clamp(w.ball.y+(50-w.ball.y)*.32,by-24,by+24);
  } else if(!has&&p.role==="DEF"&&attackX<37) {
   const danger=clamp((37-attackX)/25,0,1);
   x+= (clamp(attackX-3,6,26)-x)*danger*.58;
   y+= (50-y)*danger*.18;
  }
  if(has&&plan.line!==undefined&&!w.restart&&w.ball.mode==="held"){
   const cushion=t?.counterAttack ? .75 : 1.8;
   x=Math.min(x, plan.line-cushion);
   // Keep a cutback option rather than stacking everyone against the end line.
   if(p.role==="MEI"&&attackX>81&&Math.abs(w.ball.y-50)>16){
    x=Math.min(x,81);y=clamp(y,31,69);
   }
  }
  const markId=plan.marks.get(p.id),mark=markId?w.positions[opposite(s)][markId]:undefined;
  if(!has&&mark){x=clamp(local(mark.x,s)-3,bx-13,bx+13);y=clamp(mark.y,by-15,by+15);}
 }
 return {x:world(clamp(x,3,97),s),y:clamp(y,5,95)};
}
function movePlayers(w:MatchWorld){
 (["home","away"] as MatchSide[]).forEach(s=>{
  const club=w.clubs[s];
  // Select the pressing player once before movement. Sequential position writes
  // must not nominate multiple different pressers in the same tick.
  const plan=teamPlan(w,s);
  club.starters.forEach((p,i)=>{if(p.red)return;
   const target=targetFor(w,s,p,i,plan);const current=w.positions[s][p.id]??{...target,tx:target.x,ty:target.y,facing:1};
   current.tx=target.x;current.ty=target.y;
   const carrier=w.ball.ownerId===p.id&&w.ball.side===s;
   const speed=(carrier?.30:.19)*(0.72+p.pace/170)*(0.72+p.energy/360)*(0.92+p.stamina/1250)*(p.injured?.55:1)*(1-(p.fatigue??0)*.0012);
   const dx=current.tx-current.x,dy=current.ty-current.y,d=Math.hypot(dx,dy)||1;
   // Controlling the ball costs speed. A nearby defender can recover without
   // being allowed to teleport or exceeding his own normal sprint ceiling.
   const maxSpeed=(carrier?.52+p.pace/115+(p.control??p.rating)/1050:.75+p.pace/100)*(0.6+p.energy/250)*(p.injured?.45:1);
   const desired=Math.min(maxSpeed,d*speed);
   let vx=((current as typeof current & {vx?:number}).vx??0)*.55+dx/d*desired*.45,vy=((current as typeof current & {vy?:number}).vy??0)*.55+dy/d*desired*.45;
   for(const teammate of club.starters){if(teammate.id===p.id||teammate.red)continue;const q=w.positions[s][teammate.id];if(!q)continue;const sx=current.x-q.x,sy=current.y-q.y,sep=Math.hypot(sx,sy);if(sep>0&&sep<2.5){vx+=sx/sep*(2.5-sep)*.12;vy+=sy/sep*(2.5-sep)*.12;}}
   // Bound separation impulses so acceleration never creates a sprint beyond player attributes.
   const velocity=Math.hypot(vx,vy);if(velocity>maxSpeed){vx*=maxSpeed/velocity;vy*=maxSpeed/velocity;}
   Object.assign(current,{vx,vy,x:clamp(current.x+vx,1,99),y:clamp(current.y+vy,1,99)});
   if(Math.abs(current.tx-current.x)>.12)current.facing=Math.sign(current.tx-current.x);
   w.positions[s][p.id]=current;
  });
 });
}
function closest(w:MatchWorld,s:MatchSide,x:number,y:number,exclude?:string){
 let best:{p:MatchAthlete;pos:{x:number;y:number;tx:number;ty:number;facing:number}|undefined;d:number}|undefined;
 let bestDistance=Infinity;
 for(const p of w.clubs[s].starters){
  if(p.red||p.injured||p.id===exclude||p.role==="GOL")continue;
  const pos=w.positions[s][p.id];const dx=(pos?.x??50)-x;const dy=((pos?.y??50)-y)*.82;const d=Math.hypot(dx,dy);
  if(d<bestDistance){bestDistance=d;best={p,pos,d};}
 }
 return best;
}
function changeOwner(w:MatchWorld,s:MatchSide,p:MatchAthlete|null){
 w.ball.side=s;
 w.ball.ownerId=p?.id??null;
 w.ball.targetId=null;
 w.ball.lastPasserId=null;
 w.ball.mode=p?"held":"loose";
 delete w.ball.flight;delete w.ball.passDestination;delete w.ball.passTicks;w.ball.z=0;
 w.ball.vx=0;w.ball.vy=0;w.ball.vz=0;
 if(p){
  const pos=w.positions[s][p.id];
  if(pos){w.ball.x=pos.x+(s==="home"?1.2:-1.2);w.ball.y=pos.y+1.4;}
 }
}
type RestartKind=NonNullable<MatchWorld["restart"]>["kind"];
function keeperFor(w:MatchWorld,s:MatchSide){
 const players=w.clubs[s].starters.filter(p=>!p.red);
 return players.find(p=>p.role==="GOL"&&!p.injured)??players.find(p=>!p.injured)??players[0];
}
function restartPlay(w:MatchWorld,s:MatchSide,kind:RestartKind,x:number,y:number,preferredId?:string){
 const available=w.clubs[s].starters.filter(p=>!p.red&&!p.injured);
 const chosen=s===w.managed&&(kind==="penalty"||kind==="freekick"||kind==="corner")?w.venue?.takers?.[kind]:undefined;
 const taker=available.find(p=>p.id===chosen)??available.find(p=>p.id===preferredId)??(kind==="goalkick"?keeperFor(w,s):undefined)??(kind==="penalty"?[...available].sort((a,b)=>b.shooting-a.shooting)[0]:closest(w,s,x,y)?.p)??available[0];
 if(!taker){changeOwner(w,s,null);return;}
 x=clamp(x,1,99);y=clamp(y,1,99);
 const pos=w.positions[s][taker.id];
 if(pos)Object.assign(pos,{x,y,tx:x,ty:y,vx:0,vy:0});
 changeOwner(w,s,taker);
 Object.assign(w.ball,{x,y,z:0,vx:0,vy:0,vz:0});
 w.restart={side:s,kind,x,y,takerId:taker.id,ticks:3};
 if(kind==="corner")w.stats[s].corners++;
 const event=kind==="freekick"?"foul":kind;
 const label={freekick:"Tiro livre",penalty:"Pênalti",corner:"Escanteio",goalkick:"Tiro de meta",throwin:"Lateral"}[kind];
 log(w,event,label+" para "+w.clubs[s].short+".",s);
}
function passBall(w:MatchWorld,s:MatchSide,from:MatchAthlete):boolean{
 const club=w.clubs[s];
 const fromPos=w.positions[s][from.id];
 if(!fromPos)return false;
 const defenders=w.clubs[opposite(s)].starters.filter(p=>!p.red).map(p=>local(w.positions[opposite(s)][p.id]?.x??50,s)).sort((a,b)=>b-a);
 const exempt=["corner","goalkick","throwin"].includes(w.restart?.kind??"");
 const wide=local(fromPos.x,s)>75&&Math.abs(fromPos.y-50)>17;
 const candidates=club.starters
  .filter(p=>p.id!==from.id&&!p.red&&!p.injured&&p.role!=="GOL")
  .flatMap(p=>{
   const q=w.positions[s][p.id];
   if(!q)return [];
   const forward=s==="home"?q.x-fromPos.x:fromPos.x-q.x;
   const d=Math.hypot(q.x-fromPos.x,q.y-fromPos.y);
   const marker=closest(w,opposite(s),q.x,q.y);
   const pressure=marker?Math.max(0,10-marker.d):0;
   const dx=q.x-fromPos.x,dy=q.y-fromPos.y,den=dx*dx+dy*dy||1;
   let blocked=0;for(const rival of w.clubs[opposite(s)].starters){if(rival.red||rival.injured||rival.role==="GOL")continue;const r=w.positions[opposite(s)][rival.id];if(!r)continue;const t=((r.x-fromPos.x)*dx+(r.y-fromPos.y)*dy)/den;if(t<.08||t>.96)continue;const clearance=Math.hypot(r.x-(fromPos.x+dx*t),r.y-(fromPos.y+dy*t));blocked=Math.max(blocked,Math.max(0,4-clearance)*5); }
   const rangePenalty=Math.max(0,d-(club.tactics?.buildUp==="longo"?36:21))*1.25;
   const short=club.tactics?.possession||club.tactics?.buildUp==="curto";
   const recycling=p.id===w.ball.lastPasserId?5:0;
   const cross=wide&&local(q.x,s)>71&&Math.abs(q.y-50)<17;
   const cutback=cross?Math.max(0,17-Math.abs(local(q.x,s)-84)*.7-Math.abs(q.y-50)*.3):0;
   const score=cutback+p.vision*.32+(p.control??p.rating)*.20+forward*(club.tactics?.buildUp==="longo"?1.55:short?.65:.92)-d*(short?.65:.38)-pressure*2.2-blocked-rangePenalty-recycling+(p.role==="ATA"?5:p.role==="MEI"?8:0);
   const offside=!exempt&&defenders.length>=2&&local(q.x,s)>50&&local(q.x,s)>Math.max(local(fromPos.x,s),defenders[1]!)+.6;
   return [{p,q,cross,score:score-(offside?85:0)}];
  })
  .filter(v=>v.score>8)
  .sort((a,b)=>b.score-a.score);
 const pick=candidates[0];
 if(!pick)return false;
 if(!exempt&&defenders.length>=2&&local(pick.q.x,s)>50&&local(pick.q.x,s)>Math.max(local(fromPos.x,s),defenders[1]!)+.6){w.stats[s].offsides=(w.stats[s].offsides??0)+1;log(w,"offside",`${pick.p.name} em impedimento.`,s);changeOwner(w,opposite(s),closest(w,opposite(s),pick.q.x,pick.q.y)?.p??null);return true;}
 w.stats[s].passes++;
 w.ball.mode="pass";
 w.ball.ownerId=null;
 w.ball.targetId=pick.p.id;
 w.ball.lastPasserId=from.id;
 const travel=clamp(Math.hypot(pick.q.x-w.ball.x,pick.q.y-w.ball.y)/5,1,6);
 const roughness=1-(w.venue?.passing??1);
 const range=Math.hypot(pick.q.x-w.ball.x,pick.q.y-w.ball.y);
 const loft=passFlight(range,pick.cross||w.restart?.kind==="corner",club.tactics?.buildUp==="longo"||from.role==="GOL");
 const error=(roughness>0?(rng(w)-.5)*roughness*12:0)+(loft?(rng(w)-.5)*range*(110-from.passing)*.004:0);
 const aim={x:clamp(pick.q.x+(pick.q.vx??0)*travel*.55+error,2,98),y:clamp(pick.q.y+(pick.q.vy??0)*travel*.55-error,2,98)};
 const dx=aim.x-w.ball.x,dy=aim.y-w.ball.y,d=Math.hypot(dx,dy)||1;
 const speed=loft?clamp(3.1+d*.048,3.8,5.9):clamp(3.6+d*.065,4,6.8);
 if(loft)w.ball.flight={...loft,distance:d};else delete w.ball.flight;
 w.ball.passDestination=aim;w.ball.passTicks=0;w.ball.z=0;w.ball.vz=0;
 w.ball.vx=dx/d*speed;w.ball.vy=dy/d*speed;
 log(w,"pass",loft?`${from.name} ${pick.cross?"cruza":"lança"} para ${pick.p.name}.`:`${from.name} procura ${pick.p.name} com um passe.`,s);
 return true;
}
function shoot(w:MatchWorld,s:MatchSide,p:MatchAthlete,penalty=false){
 const def=opposite(s);const keeper=keeperFor(w,def);const d=s==="home"?100-w.ball.x:w.ball.x;
 const angle=Math.atan2(7.32*Math.max(d,1),d*d+(w.ball.y-50)**2-3.66**2);
 const pressure=closest(w,def,w.ball.x,w.ball.y);
 const quality=penalty?clamp(.76+(p.shooting-(keeper?.reflexes??keeper?.rating??35))*.002,.58,.9):clamp((.055+(p.shooting-(keeper?.reflexes??keeper?.rating??35))/440+(24-d)*.004+angle*.055-(pressure&&pressure.d<4?.025:0)+(p.morale-70)*.0004-(100-p.energy)*.0003),.018,.42);
 const preparation=s===w.managed&&(penalty||w.restart?.kind==="freekick")?1+((w.venue?.preparation??40)-40)*.0015:1;
 const adjusted=Math.min(.95,(penalty?quality:quality*(w.venue?.passing??1))*preparation);
 w.stats[s].shots++;w.stats[s].xg+=adjusted;
 const roll=rng(w);const result=roll<adjusted?"goal":roll<adjusted+.34?"save":"miss";
 if(result!=="miss")w.stats[s].target++;
 w.ball.mode="shot";w.ball.ownerId=null;w.ball.targetId=null;
 // The projected shot now actually reaches the goal line or keeper before resolution.
 const endX=s==="home"?100:0;
 const post=result==="miss"&&roll<Math.min(.99,quality+.38);
 const endY=post?(w.ball.y<50?43:57):result==="miss"?(w.ball.y<50?35:65):result==="save"?50:46+(roll/Math.max(.001,quality))*8;
 const flight=Array.from({length:7},(_,i)=>Math.pow(.98,i+1)).reduce((a,b)=>a+b,0);
 const targetX=result==="save"?(s==="home"?96:4):endX;
 w.ball.vx=(targetX-w.ball.x)/flight;w.ball.vy=(endY-w.ball.y)/flight;w.ball.vz=.7;w.ball.spin=0;
 rng(w); // preserve deterministic random sequence of existing saves
 w.ball.postShot=post;
 w.pendingShot={side:s,shooterId:p.id,keeperId:keeper?.id??"",result,ticks:0};
 (w.shotHistory??=[]).push({side:s,minute:w.minute,xg:adjusted,outcome:result==="save"?"saved":result,distance:Math.hypot(d,(w.ball.y-50)*.68),angle:angle*180/Math.PI});
 log(w,"shot",`${p.name} bate para o gol!`,s,{playerId:p.id,highlight:quality>=.18});
}
function resolveShot(w:MatchWorld){
 const shot=w.pendingShot;if(!shot)return;const s=shot.side;const def=opposite(s);
 const shooter=[...w.clubs[s].starters,...w.clubs[s].bench].find(p=>p.id===shot.shooterId);const keeper=[...w.clubs[def].starters,...w.clubs[def].bench].find(p=>p.id===shot.keeperId);
 if(shot.result==="goal"&&shooter){
  w.score[s]++;shooter.goals++;shooter.ratingMatch+=.8;
  const assist=w.ball.lastPasserId?w.clubs[s].starters.find(p=>p.id===w.ball.lastPasserId):undefined;
  if(assist&&assist.id!==shooter.id){assist.assists++;w.goals.push({side:s,playerId:shooter.id,player:shooter.name,assistId:assist.id,assist:assist.name,minute:w.minute});}
  else w.goals.push({side:s,playerId:shooter.id,player:shooter.name,minute:w.minute});
  log(w,"goal",`GOOOOL! ${shooter.name} marca! ${w.clubs.home.short} ${w.score.home} x ${w.score.away} ${w.clubs.away.short}`,s,{playerId:shooter.id,...(assist&&assist.id!==shooter.id?{assistPlayerId:assist.id}:{})});
  for(const p of w.clubs[s].starters)p.morale=clamp(p.morale+2,0,100);
  for(const p of w.clubs[def].starters)p.morale=clamp(p.morale-1.5,0,100);
  w.momentum=s==="home"?85:-85;
  w.positions={home:emptyPositions(w.clubs.home,"home"),away:emptyPositions(w.clubs.away,"away")};
  w.ball={x:50,y:50,z:0,side:def,ownerId:w.clubs[def].starters.find(a=>a.role==="ATA"&&!a.red&&!a.injured)?.id??null,targetId:null,lastPasserId:null,mode:"kickoff",vx:0,vy:0,vz:0};
 }else if(shot.result==="save"&&keeper){
  w.stats[def].saves=(w.stats[def].saves??0)+1;keeper.ratingMatch+=.4;log(w,"save",`${keeper.name} espalma a finalização!`,def);
  if(rng(w)<.28){restartPlay(w,s,"corner",s==="home"?99:1,w.ball.y<50?1:99);}
  else{w.ball.x=s==="home"?91:9;changeOwner(w,def,keeper);}
 }else if(w.ball.postShot){
  log(w,"miss",`${shooter?.name??"O atacante"} acerta a trave! A bola volta para o campo.`,s);
  changeOwner(w,s,null);w.ball.x=s==="home"?98:2;w.ball.y=clamp(w.ball.y,43,57);w.ball.vx=s==="home"?-2.8:2.8;w.ball.vy=w.ball.y<50?1:-1;
 }else{
  log(w,"miss",`${shooter?.name??"O atacante"} manda para fora.`,s);restartPlay(w,def,"goalkick",s==="home"?94:6,50);
 }
 delete w.pendingShot;delete w.ball.postShot;
}
function decideWithBall(w:MatchWorld,s:MatchSide,p:MatchAthlete){
 if(p.role==="GOL"){passBall(w,s,p);return;}
 const club=w.clubs[s],x=local(w.ball.x,s),instruction=club.tactics?.playerInstructions?.[p.id],nearest=closest(w,opposite(s),w.ball.x,w.ball.y);
 // Preserve the original action cadence; utility chooses between actions, not every animation tick.
 if(rng(w)>(x>82?.21:x>67?.145:nearest&&nearest.d<9?.23:.119))return;
 const distance=Math.hypot(100-x,(w.ball.y-50)*.68);
 const wide=Math.abs(w.ball.y-50);
 const anglePenalty=clamp((wide-13)/27,0,1)*.30;
 const rangePenalty=clamp((distance-19)/14,0,1)*.20;
 const action=decideAction({progress:x/100,centrality:1-Math.abs(w.ball.y-50)/50,pressure:nearest?clamp(1-nearest.d/12,0,1):0,passing:p.passing/100,shooting:p.shooting/100,control:(p.control??p.rating)/100,vision:p.vision/100,energy:p.energy/100,fatigue:(p.fatigue??0)/100,morale:p.morale/100,urgency:w.minute>65&&w.score[s]<w.score[opposite(s)]?1:0,shootBias:-anglePenalty-rangePenalty+(instruction?.shootFrequency==="alta"?.12:instruction?.shootFrequency==="baixa"?-.10:0)+(club.mentality==="ofensiva"?.05:club.mentality==="defensiva"?-.06:0),possession:!!club.tactics?.possession},rng(w));
 if(action==="shoot")shoot(w,s,p);else if(action==="pass")passBall(w,s,p);
}

function tickBall(w:MatchWorld){
 const b=w.ball;const s=b.side;
 if(b.mode==="kickoff"){
  const eligible=w.clubs[s].starters.filter(p=>!p.red&&!p.injured);
  const kicker=eligible.find(p=>p.id===b.ownerId&&p.role!=="GOL")??eligible.find(p=>p.role==="ATA")??eligible.find(p=>p.role==="MEI")??eligible.find(p=>p.role!=="GOL")??eligible[0];
  if(!kicker){changeOwner(w,s,null);return;}
  const pos=w.positions[s][kicker.id];if(pos)Object.assign(pos,{x:50,y:50,tx:50,ty:50,vx:0,vy:0});
  Object.assign(b,{x:50,y:50,z:0,ownerId:kicker.id,mode:"held"});
  // Kickoff is a restart at midfield, not a teleport to the old carrier position.
  if(!passBall(w,s,kicker))changeOwner(w,s,kicker);
  return;
 }
 if(w.restart){
  const restart=w.restart;
  const taker=w.clubs[restart.side].starters.find(p=>p.id===restart.takerId&&!p.red&&!p.injured);
  if(!taker){delete w.restart;changeOwner(w,restart.side,null);return;}
  const pos=w.positions[restart.side][taker.id];if(pos)Object.assign(pos,{x:restart.x,y:restart.y,vx:0,vy:0});
  b.x=restart.x;b.y=restart.y;b.z=0;
  if(--restart.ticks>0)return;
  if(restart.kind==="penalty")shoot(w,restart.side,taker,true);
  else if(restart.kind==="freekick"&&local(restart.x,restart.side)>76&&Math.abs(restart.y-50)<22)shoot(w,restart.side,taker);
  else if(!passBall(w,restart.side,taker))changeOwner(w,restart.side,taker);
  delete w.restart;return;
 }
 if(b.mode==="pass"&&b.targetId){
  const receiver=w.clubs[s].starters.find(p=>p.id===b.targetId&&!p.red&&!p.injured);
  const target=receiver?w.positions[s][receiver.id]:undefined;
  if(!receiver||!target){b.mode="loose";b.targetId=null;delete b.flight;b.z=0;delete b.passDestination;return;}
  // Restore old saves with a fixed destination on their first tick.
  if(!b.passDestination){const dx=target.x-b.x,dy=target.y-b.y,d=Math.hypot(dx,dy)||1;b.passDestination={x:target.x,y:target.y};b.vx=dx/d*5;b.vy=dy/d*5;}
  const aim=b.passDestination,ox=b.x,oy=b.y,remaining=Math.hypot(aim.x-ox,aim.y-oy),speed=Math.hypot(b.vx,b.vy)||5;
  const fraction=Math.min(1,remaining/speed);
  const nx=ox+b.vx*fraction,ny=oy+b.vy*fraction;
  const dx=nx-ox,dy=ny-oy,len=dx*dx+dy*dy||1;
  const distanceToSegment=(x:number,y:number)=>{const t=clamp(((x-ox)*dx+(y-oy)*dy)/len,0,1);return {d:Math.hypot(x-ox-dx*t,y-oy-dy*t),t};};
  const rivals=w.clubs[opposite(s)].starters.flatMap(p=>{const pos=w.positions[opposite(s)][p.id];if(!pos||p.red||p.injured||p.role==="GOL")return [];const hit=distanceToSegment(pos.x,pos.y);return hit.d<2.0?[{p,...hit}]:[];}).sort((a,b)=>a.t-b.t);
  const reception=distanceToSegment(target.x,target.y);
  const heightAt=(t:number)=>passHeight(b.flight,remaining-speed*fraction*t);
  const canReceive=reception.d<=2.2&&heightAt(reception.t)<=2.15;
  const interceptor=rivals.find(r=>(!canReceive||r.t<=reception.t)&&heightAt(r.t)<=2.05);
  if(interceptor&&rng(w)<clamp(.18+interceptor.p.tackling/200-interceptor.d*.12,.12,.65)){w.stats[opposite(s)].tackles++;log(w,"tackle",interceptor.p.name+" intercepta o passe!",opposite(s));changeOwner(w,opposite(s),interceptor.p);return;}
  b.x=clamp(nx,1,99);b.y=clamp(ny,1,99);b.z=heightAt(1);b.passTicks=(b.passTicks??0)+1;
  if(canReceive){const passer=b.lastPasserId;w.stats[s].completedPasses++;changeOwner(w,s,receiver);w.ball.lastPasserId=passer;return;}
  if(remaining<=speed||b.passTicks>24){b.mode="loose";b.targetId=null;b.vx=0;b.vy=0;b.z=0;delete b.flight;delete b.passDestination;delete b.passTicks;}
  return;
 }
 if(b.mode==="shot"){b.vy+=(b.spin??0)*b.vx*.05;b.vx*=.98;b.vy*=.98;b.spin=(b.spin??0)*.94;b.x+=b.vx;b.y+=b.vy;b.z+=b.vz;b.vz-=.22;if(b.z<0){b.z=0;b.vz=Math.abs(b.vz)*.42;b.vx*=.85;b.vy*=.85;}if(w.pendingShot){w.pendingShot.ticks++;if(w.pendingShot.ticks>=7||b.x<0||b.x>100){b.z=0;resolveShot(w);}}return;}
 if(b.ownerId){
  const carrier=w.clubs[s].starters.find(p=>p.id===b.ownerId);const pos=carrier?w.positions[s][carrier.id]:undefined;if(!carrier||!pos||carrier.red||carrier.injured){changeOwner(w,s,closest(w,s,b.x,b.y)?.p??null);return;}
  b.x=pos.x+(s==="home"?1.2:-1.2);b.y=pos.y+1.4;b.z=.4;
  if(b.y>100||b.y<0){restartPlay(w,opposite(s),"throwin",b.x,b.y);return;}
  if(b.x>100||b.x<0){const attacking=(b.x>100&&s==="home")||(b.x<0&&s==="away");restartPlay(w,opposite(s),attacking?"goalkick":"corner",b.x>100?99:1,attacking?50:b.y<50?1:99);return;}
  const def=opposite(s);const challenger=closest(w,def,b.x,b.y);
  if(challenger){
   // A foul and a clean dispossession are distinct outcomes of a duel.
   const defending=w.clubs[def],p=challenger.p;
   const reach=7.5+defending.pressing*.6;
   const pressure=clamp(1-challenger.d/reach,0,1);
   // Close down at distance, but a penalty requires actual tackling range.
   const inBox=local(b.x,s)>84&&Math.abs(b.y-50)<29.65;
   const contact=inBox?clamp(1-challenger.d/2.75,0,1)*.64:pressure;
   const foulChance=contact*(.085+defending.pressing*.012)*(1+(75-p.tackling)*.009)*(1+(100-p.energy)*.004);
   if(pressure>0&&rng(w)<foulChance){
    w.stats[def].fouls++;
    log(w,"foul",`${p.name} comete falta em ${carrier.name}.`,def);
    if(rng(w)<.20*((w.venue?.strictness??60)/60)){
      w.stats[def].yellows=(w.stats[def].yellows??0)+1;
      if(p.yellow){p.red=true;w.stats[def].reds=(w.stats[def].reds??0)+1;log(w,"red",`Segundo amarelo! ${p.name} é expulso.`,def,{playerId:p.id});}
      else{p.yellow=true;log(w,"yellow",`Cartão amarelo para ${p.name}.`,def,{playerId:p.id});}
    }
    restartPlay(w,s,inBox?"penalty":"freekick",inBox?(s==="home"?89:11):b.x,inBox?50:b.y,inBox?undefined:carrier.id);
    return;
   }
   const duel=clamp(.12+(p.tackling-(carrier.control??carrier.rating))*.0016+(p.energy-carrier.energy)*.0005,.04,.24);
   if(challenger.d<3.4&&rng(w)<duel){
     w.stats[def].tackles++;log(w,"tackle",`${p.name} rouba a bola de ${carrier.name}.`,def);changeOwner(w,def,p);return;
   }
  }
  decideWithBall(w,s,carrier);return;
 }
 if(b.mode==="loose"&&(Math.abs(b.vx)+Math.abs(b.vy)>.08)){b.x=clamp(b.x+b.vx,1,99);b.y=clamp(b.y+b.vy,1,99);b.vx*=.76;b.vy*=.76;}
 const h=closest(w,"home",b.x,b.y),a=closest(w,"away",b.x,b.y);const side=(h?.d??999)<(a?.d??999)?"home":"away";const loose=side==="home"?h:a;if(loose&&loose.d<2.5)changeOwner(w,side,loose.p);
}
function manageCpu(w:MatchWorld,s:MatchSide){
 const c=w.clubs[s];const diff=w.score[s]-w.score[opposite(s)];const mood:MatchMood=diff<0&&w.minute>=30?"ofensiva":diff>0&&w.minute>=65?"defensiva":"equilibrada";if(s!==w.managed&&c.mentality!==mood){c.mentality=mood;log(w,"tactic",`${c.name} muda para postura ${mood}.`,s);}
 if(s===w.managed||c.substitutions<=0||!c.bench.length)return;
 const tired=[...c.starters].filter(p=>p.role!=="GOL"&&!p.red).sort((a,b)=>Number(b.injured)-Number(a.injured)||a.energy-b.energy)[0];if(!tired||(!tired.injured&&tired.energy>47))return;
 const available=c.bench.filter(p=>!p.injured&&!p.red&&!c.replacedIds?.includes(p.id));
 const incoming=available.filter(p=>p.role===tired.role).sort((a,b)=>(b.rating+b.energy*.15)-(a.rating+a.energy*.15))[0]??available.filter(p=>p.role!=="GOL").sort((a,b)=>(b.rating+b.energy*.15)-(a.rating+a.energy*.15))[0];if(!incoming)return;
 Object.assign(w,substituteMatch(w,s,tired.id,incoming.id));
}
function advanceOwnedMatch(w:MatchWorld):MatchWorld{
 if(!w.running||w.finished)return w;w.elapsed++;w.minute=Math.floor(w.elapsed/18);
 w.playingTicks??={};
 for(const player of w.clubs[w.managed].starters)if(!player.red&&!player.injured)w.playingTicks[player.id]=(w.playingTicks[player.id]??0)+1;
 movePlayers(w);tickBall(w);
 (["home","away"] as MatchSide[]).forEach(s=>{w.stats[s].possession+=w.ball.side===s?1:0;w.clubs[s].starters.forEach(p=>{if(p.red||p.injured)return;p.energy=Math.max(0,p.energy-(.009+w.clubs[s].pressing*.0025)*(1.16-p.stamina/500)*(p.role==="GOL"?.35:p.role==="DEF"?.92:1)*w.clubs[s].energyDrainMult);p.fatigue=clamp((p.fatigue??0)+.003*(1+w.clubs[s].pressing*.2),0,100);});});
 w.momentum=clamp(w.momentum*.992+(w.ball.side==="home"?.35:-.35),-100,100);
 if(w.elapsed%90===0){(["home","away"] as MatchSide[]).forEach(side=>{const club=w.clubs[side];const pool=club.starters.filter(p=>!p.injured&&!p.red&&p.role!=="GOL");if(!pool.length)return;const risk=pool.reduce((sum,p)=>sum+(Math.pow(1-p.energy/100,2)+.65*Math.pow((p.fatigue??0)/100,2))*(1.25-p.stamina/400),0)/pool.length;const chance=(0.0025+risk*0.012)*(w.venue?.risk??1);if(rng(w)<chance){const weighted=pool.map(p=>({p,weight:1+Math.pow(1-p.energy/100,2)*5+(100-p.stamina)/35+(p.fatigue??0)/35}));const total=weighted.reduce((sum,x)=>sum+x.weight,0);let roll=rng(w)*total;const hurt=weighted.find(x=>(roll-=x.weight)<=0)?.p??pool[0]!;hurt.injured=true;hurt.injuryDays=2+Math.floor(rng(w)*11);log(w,"injury",`${hurt.name} sente um problema físico e fica lesionado por ${hurt.injuryDays} dias.`,side,{playerId:hurt.id});}});}
 if(w.elapsed%180===0){manageCpu(w,"home");manageCpu(w,"away");}
 if(w.elapsed>=810&&w.half===1){if(w.pendingShot)resolveShot(w);delete w.restart;w.half=2;w.elapsed=810;w.minute=45;w.running=false;w.added=2+Math.floor(rng(w)*4);for(const side of ["home","away"] as const)for(const p of w.clubs[side].starters)p.energy=Math.min(100,p.energy+3+w.clubs[side].halftimeEnergyBonus);w.positions={home:emptyPositions(w.clubs.home,"home"),away:emptyPositions(w.clubs.away,"away")};const kicker=w.clubs.away.starters.find(p=>!p.red&&!p.injured&&p.role==="ATA")??w.clubs.away.starters.find(p=>!p.red&&!p.injured);w.ball={x:50,y:50,z:0,side:"away",ownerId:kicker?.id??null,targetId:null,lastPasserId:null,mode:"kickoff",vx:0,vy:0,vz:0};log(w,"halftime","Fim do primeiro tempo. Ajuste sua equipe.");}
 if(w.half===2&&w.elapsed>=1620+w.added*18){if(w.pendingShot)resolveShot(w);w.finished=true;w.running=false;w.minute=90+w.added;log(w,"fulltime",`Fim de jogo! ${w.clubs.home.short} ${w.score.home} x ${w.score.away} ${w.clubs.away.short}`);}
 return w;
}
// Clone once per UI batch, preserving the original deterministic tick rules.
export function advanceMatchBatch(previous:MatchWorld,count:number):MatchWorld{
 if(!previous.running||previous.finished)return previous;
 let w=structuredClone(previous) as MatchWorld;
 for(let i=0;i<count&&w.running&&!w.finished;i++)w=advanceOwnedMatch(w);
 return w;
}
export function advanceMatch(previous:MatchWorld):MatchWorld{return advanceMatchBatch(previous,1);}
export function setMatchTactic(w:MatchWorld,s:MatchSide,patch:{formation?:MatchFormation;mentality?:MatchMood;pressing?:number;tactics?:import("../game/tactics").TeamTactics}):MatchWorld{
 if(w.finished||Object.entries(patch).every(([key,value])=>w.clubs[s][key as keyof MatchClub]===value))return w;
 const next=structuredClone(w);const club=next.clubs[s];Object.assign(club,patch);if(patch.formation){club.formation=normalizeFormation(patch.formation);const slots=formationSlots(club.formation),old=[...club.starters],ordered:typeof old=[];const used=new Set<string>();for(const slot of slots){const player=old.filter(p=>!used.has(p.id)).sort((a,b)=>roleFit({pos:a.role,...(a.naturalRole?{role:a.naturalRole}:{}),secondaryRoles:a.secondaryRoles??[],positionUnknown:!!a.positionUnknown},slot)-roleFit({pos:b.role,...(b.naturalRole?{role:b.naturalRole}:{}),secondaryRoles:b.secondaryRoles??[],positionUnknown:!!b.positionUnknown},slot))[0];if(player){ordered.push(player);used.add(player.id);}}club.starters=ordered;club.anchors={};club.starters.forEach((p,i)=>{club.anchors[p.id]={...slots[i]!.point};});}log(next,"tactic",`Ajuste tático: ${next.clubs[s].name}.`,s);return next;
}
export function swapMatchSlots(w:MatchWorld,side:MatchSide,a:string,b:string):MatchWorld{
 const club=w.clubs[side],i=club.starters.findIndex(p=>p.id===a),j=club.starters.findIndex(p=>p.id===b);
 if(w.finished||i<0||j<0||i===j||club.starters[i]!.red||club.starters[j]!.red)return w;
 const next=structuredClone(w),c=next.clubs[side],slots=formationSlots(c.formation);
 [c.starters[i],c.starters[j]]=[c.starters[j]!,c.starters[i]!];
 c.anchors=Object.fromEntries(c.starters.map((p,k)=>[p.id,{...slots[k]!.point}]));
 log(next,"tactic","Troca de posições: "+c.starters[i]!.name+" / "+c.starters[j]!.name,side);
 return next;
}
export function moveMatchPlayer(w:MatchWorld,s:MatchSide,id:string,x:number,y:number):MatchWorld{
 if(w.finished||!Number.isFinite(x)||!Number.isFinite(y))return w;
 const next=structuredClone(w);next.clubs[s].anchors??={};const p=next.clubs[s].starters.find(a=>a.id===id);if(!p)return w;const nx=clamp(x,3,97),ny=clamp(y,5,95);next.clubs[s].anchors[id]={x:nx,y:ny};const pos=next.positions[s][id];if(pos){pos.tx=s==="home"?nx:100-nx;pos.ty=ny;}log(next,"tactic",`${p.name} reposicionado no campo.`,s);return next;
}
export function substituteMatch(w:MatchWorld,s:MatchSide,outId:string,inId:string):MatchWorld{
 if(w.finished)return w;
 const next=structuredClone(w);const c=next.clubs[s];c.anchors??={};if(c.substitutions<=0)return w;const outgoing=c.starters.find(p=>p.id===outId);const incoming=c.bench.find(p=>p.id===inId);if(!outgoing||!incoming||outgoing.red||incoming.injured||incoming.red||c.replacedIds?.includes(incoming.id))return w;c.replacedIds=[...(c.replacedIds??[]),outId];c.starters=c.starters.map(p=>p.id===outId?incoming:p);const anchor=c.anchors[outId]??{x:50,y:50};delete c.anchors[outId];c.anchors[inId]={...anchor};const oldPos=next.positions[s][outId];delete next.positions[s][outId];next.positions[s][inId]=oldPos?{...oldPos}:{x:s==="home"?anchor.x:100-anchor.x,y:anchor.y,tx:s==="home"?anchor.x:100-anchor.x,ty:anchor.y,facing:s==="home"?1:-1};c.bench=c.bench.filter(p=>p.id!==inId);c.bench.push(outgoing);c.substitutions--;if(next.ball.ownerId===outId)changeOwner(next,s,incoming);log(next,"sub",`${incoming.name} entra no lugar de ${outgoing.name}.`,s,{playerId:incoming.id,outgoingPlayerId:outgoing.id});return next;
}

/** Same deterministic fixed-step engine used by the match UI, no rendering needed. */
export function simulateFullMatch(initial:MatchWorld):MatchWorld {const w=structuredClone(initial);for(let i=0;i<2000&&!w.finished;i++){w.running=true;advanceOwnedMatch(w);}return w;}
