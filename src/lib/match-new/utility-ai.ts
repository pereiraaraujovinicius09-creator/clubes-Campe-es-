export type BallDecision="pass"|"shoot"|"dribble";
export type UtilityContext={progress:number;centrality:number;pressure:number;passing:number;shooting:number;control:number;vision:number;energy:number;fatigue:number;morale:number;urgency:number;shootBias:number;possession:boolean};
const u=(v:number)=>Math.max(0,Math.min(1,v));
export function actionUtilities(c:UtilityContext):Record<BallDecision,number>{
 const condition=(.65+.35*u(c.energy))*(1-.18*u(c.fatigue))*(.85+.15*u(c.morale));
 return {pass:u(.30+.23*c.passing+.12*c.vision+.24*c.pressure+(c.possession?.12:0)-.16*c.progress),shoot:c.progress<.67?0:u((.12+.30*c.shooting+.34*c.progress+.16*c.centrality+.14*c.urgency+c.shootBias-.22*c.pressure)*condition),dribble:u((.24+.34*c.control+.12*(1-c.pressure)+.12*c.urgency-.18*c.progress)*condition)};
}
export function decideAction(c:UtilityContext,roll:number):BallDecision{const scores=actionUtilities(c);const entries=(Object.keys(scores) as BallDecision[]).map(a=>({a,w:Math.pow(scores[a],4)}));let x=u(roll)*entries.reduce((n,e)=>n+e.w,0);return entries.find(e=>(x-=e.w)<=0&&e.w>0)?.a??"dribble";}
export function pressUtility(distance:number,energy:number,fatigue:number,tackling:number,pressing:number){return (1-u(distance/35))*.55+u(energy/100)*.2+u(tackling/100)*.15+pressing*.04-u(fatigue/100)*.15;}
