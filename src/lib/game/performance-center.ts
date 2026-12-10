import type {CareerV2,Fixture} from "./career";
import {allFixtures} from "./seasons";
export function ownResults(c:CareerV2){return allFixtures(c).filter(f=>f.hg!=null&&f.ag!=null&&f.home!=="BYE"&&f.away!=="BYE"&&(f.home===c.clubId||f.away===c.clubId));}
export function matchAnalysis(c:CareerV2,range:number|"all"=10){
 const results=ownResults(c),rows=range==="all"?results:results.slice(-range);
 const games=rows.map(f=>{const home=f.home===c.clubId,ours=home?f.report?.home:f.report?.away,rival=home?f.report?.away:f.report?.home;return {fixture:f,opponent:home?f.away:f.home,home,gf:home?f.hg!:f.ag!,ga:home?f.ag!:f.hg!,xg:ours?.xg,xga:rival?.xg,shots:ours?.shots,target:ours?.target};});
 const tracked=games.filter(g=>typeof g.xg==="number"&&typeof g.xga==="number");
 const sum=(values:number[])=>values.reduce((a,b)=>a+b,0);
 const gf=sum(games.map(g=>g.gf)),ga=sum(games.map(g=>g.ga)),points=sum(games.map(g=>g.gf>g.ga?3:g.gf===g.ga?1:0));
 const xg=sum(tracked.map(g=>g.xg!)),xga=sum(tracked.map(g=>g.xga!)),actualTracked=sum(tracked.map(g=>g.gf)),concededTracked=sum(tracked.map(g=>g.ga));
 const notes:string[]=[];
 if(tracked.length>=3){if(actualTracked<xg-2)notes.push("O time marcou menos do que as chances criadas indicam. Revise a finalização e a seleção dos atacantes.");if(concededTracked>xga+2)notes.push("O time sofreu mais gols do que o xG adversário sugere. Observe goleiros, defesa e desgaste.");if(xga/tracked.length>1.5)notes.push("As chances cedidas estão altas neste recorte. Avalie a organização defensiva.");if(xg/tracked.length<.9)notes.push("A criação de chances está baixa neste recorte. Revise a distribuição de funções no meio e ataque.");}
 return {games,gf,ga,points,wins:games.filter(g=>g.gf>g.ga).length,draws:games.filter(g=>g.gf===g.ga).length,losses:games.filter(g=>g.gf<g.ga).length,tracked:tracked.length,xg,xga,actualTracked,concededTracked,notes};
}
export function playerSeasonStats(c:CareerV2){const stats=c.annualStats?.year===c.season?c.annualStats.players:{};return c.squad.map(p=>({player:p,stat:stats[p.id]}));}
