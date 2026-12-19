import type {CareerV2,Fixture,Player} from "./career";
import type {Participant} from "./annual-awards";
import {marketValue,MAX_PLAYER_OVERALL} from "./player-economy";

const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
export type WorldDevelopment={delta:number;xp:number;average:number;last:number;matches:number;minutes:number};

/** Ignore imported and historical potential ceilings; retain the original catalog for data integrity. */
export function withoutPotential(p:Player):Player{
 const rating=clamp(p.rating,1,MAX_PLAYER_OVERALL);
 if(p.potential===undefined&&rating===p.rating)return p;
 const {potential: _legacy,...rest}=p;
 return {...rest,rating,value:rating!==p.rating&&p.clubId!=="livre"?marketValue(rating,p.age):p.value,...(rating===MAX_PLAYER_OVERALL?{developmentXP:Math.min(0,p.developmentXP??0)}:{})};
}

/** A position-sensitive estimate from recorded match events, not a real-world player rating. */
export function matchPerformance(p:Player,f:Fixture,minutes:number,cards?:{yellow:boolean;red:boolean}):number{
 const home=p.clubId===f.home,gf=(home?f.hg:f.ag)??0,ga=(home?f.ag:f.hg)??0;
 const goals=(f.goals??[]).filter(g=>g.playerId===p.id).length;
 const assists=(f.goals??[]).filter(g=>g.assistId===p.id).length;
 let score=6.5+(gf>ga?.25:gf<ga?-.30:0);
 score+=goals*(p.pos==="DEF"?1.25:1)+assists*.75;
 if(p.pos==="GOL"||p.pos==="DEF"){
   if(minutes>=60&&ga===0)score+=.8;
   score-=Math.max(0,ga-1)*.30;
   if(p.pos==="GOL"){
     const saves=(home?f.report?.home.saves:f.report?.away.saves)??0;
     score+=Math.min(.6,saves*.10);
   }
 }else if(p.pos==="ATA"&&minutes>=60&&gf===0)score-=.35;
 if(cards?.yellow)score-=.25;if(cards?.red)score-=1.3;
 return Math.round(clamp(score,1,10)*10)/10;
}

/** Only match performances generate development points. No age or individual potential hard stop. */
export function developFromPerformance(raw:Player,performance:number,minutes:number):Player{
 const p=withoutPotential(raw);
 if(!Number.isFinite(performance)||!Number.isFinite(minutes)||minutes<=0)return p;
 const score=clamp(performance,1,10),exposure=clamp(minutes/90,0,1);
 const ageFactor=p.age<=21?1.25:p.age<=27?1:p.age<=(p.pos==="GOL"?34:31)?.75:.45;
 const pace=Math.max(.30,1-(Math.max(0,p.rating-78)/30));
 const points=(score-6.5)*(score>=6.5?11*ageFactor*pace:10)*exposure;
 let xp=(p.formMatches?(p.developmentXP??0):0)+points;
 const shift=Math.trunc(xp/100),rating=clamp(p.rating+shift,1,MAX_PLAYER_OVERALL);
 xp-=shift*100;
 if((rating===MAX_PLAYER_OVERALL&&xp>0)||(rating===1&&xp<0))xp=0;
 const count=p.formMatches??0,weight=Math.min(.28,1/(count+1)+.08)*exposure;
 const average=count?(p.formAverage??score)*(1-weight)+score*weight:score;
 return {...p,rating,developmentXP:xp,formMatches:count+1,formAverage:average,lastMatchRating:score,value:rating!==p.rating?marketValue(rating,p.age):p.value};
}

/** Sparse career state: AI squads are not all materialized in memory. */
export function applyUnstoredDevelopment(c:CareerV2,raw:Player):Player{
 const p=withoutPotential(raw),d=c.worldLife?.development?.[p.id];
 if(!d)return p;
 const rating=clamp(p.rating+d.delta,1,MAX_PLAYER_OVERALL);
 return {...p,rating,developmentXP:rating===MAX_PLAYER_OVERALL?Math.min(0,d.xp):d.xp,formAverage:d.average,lastMatchRating:d.last,formMatches:d.matches,minutesPlayed:(p.minutesPlayed??0)+d.minutes,value:rating!==p.rating?marketValue(rating,p.age):p.value};
}
export function recordAiDevelopment(c:CareerV2,f:Fixture,id:string,participants:Participant[]){
 if(id===c.clubId||id==="BYE"||f.home==="BYE"||f.away==="BYE")return;
 const state=c.worldLife??=( {commercialCursor:0,sportCursor:0,localCursor:0,clubs:{},events:[]} );
 const stored=c.otherSquads?.[id];
 const updates=new Map<string,Player>();
 for(const {player:p,minutes} of participants){
  if(minutes<=0)continue;
  const next=developFromPerformance(p,matchPerformance(p,f,minutes),minutes);
  if(stored){updates.set(p.id,next);}
  else{
   const map=state.development??={},old=map[p.id];
   map[p.id]={delta:(old?.delta??0)+next.rating-p.rating,xp:next.developmentXP??0,average:next.formAverage??6.5,last:next.lastMatchRating??6.5,matches:next.formMatches??0,minutes:(old?.minutes??0)+minutes};
  }
 }
 if(stored&&updates.size)c.otherSquads![id]=stored.map(p=>{
  const n=updates.get(p.id);if(!n)return p;
  return {...withoutPotential(p),rating:n.rating,...(n.developmentXP!=null?{developmentXP:n.developmentXP}:{}),...(n.formAverage!=null?{formAverage:n.formAverage}:{}),...(n.lastMatchRating!=null?{lastMatchRating:n.lastMatchRating}:{}),...(n.formMatches!=null?{formMatches:n.formMatches}:{}),minutesPlayed:(p.minutesPlayed??0)+(participants.find(x=>x.player.id===p.id)?.minutes??0),value:n.value};
 });
}
