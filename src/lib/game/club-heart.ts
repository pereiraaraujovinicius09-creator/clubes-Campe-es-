import type {CareerV2,Fixture} from "./career";
import {careerClub} from "./seasons";
export const MASCOTS=[{id:"hawk",name:"Gavião",emoji:"🦅"},{id:"dog",name:"Cachorrinho",emoji:"🐶"},{id:"cat",name:"Gatinho",emoji:"🐱"},{id:"bird",name:"Passarinho",emoji:"🐦"},{id:"fox",name:"Raposinha",emoji:"🦊"}] as const;
export type MascotKind=typeof MASCOTS[number]["id"];
export type Capsule={season:string;date:string;text:string};
export type ClubHeart={mascot:{kind:MascotKind;name:string};pins:string[];replies:Record<string,string>;capsules:Capsule[]};
export const heart=(c:CareerV2):ClubHeart=>c.heart??{mascot:/\bcorinthians\b/i.test(careerClub(c,c.clubId).name)?{kind:"hawk",name:"Gavião da Fiel"}:{kind:"dog",name:""},pins:[],replies:{},capsules:[]};
export function setMascot(c:CareerV2,kind:MascotKind,name:string):CareerV2{
 if(!MASCOTS.some(m=>m.id===kind))return c;
 return {...c,heart:{...heart(c),mascot:{kind,name:name.trim().slice(0,24)}}};
}
export type Memory={id:string;year:string;date:string;title:string;detail:string;icon:string;opponent?:string;score?:string;won?:boolean};
type MatchMemory={key:string;year:string;f:Fixture;mine:number;other:number;opponent:string};
export function clubMatches(c:CareerV2):MatchMemory[]{
 const rows:MatchMemory[]=[];const seen=new Set<string>();
 function add(year:string,fs:Fixture[]){for(const f of fs){
  if(f.home==="BYE"||f.away==="BYE"||f.hg==null||f.ag==null||!Number.isFinite(f.hg)||!Number.isFinite(f.ag)||f.home!==c.clubId&&f.away!==c.clubId)continue;
  const key=JSON.stringify([year,f.id??null,f.date,f.competitionId??f.division??f.competition??"",f.round,f.home,f.away]);
  if(seen.has(key))continue;seen.add(key);const home=f.home===c.clubId;
  rows.push({key,year,f,mine:home?f.hg:f.ag,other:home?f.ag:f.hg,opponent:home?f.away:f.home});
 }}
 for(const h of c.seasonState?.history??[]) {add(h.year,h.fixtures??[]);add(h.year,h.cup??[]);}
 add(c.season,c.fixtures);add(c.season,c.seasonState?.cup??[]);
 for(const fs of Object.values(c.seasonState?.competitionFixtures??{}))add(c.season,fs);
 return rows.sort((a,b)=>a.year.localeCompare(b.year)||a.f.date.localeCompare(b.f.date)||a.key.localeCompare(b.key));
}
export function memories(c:CareerV2,rows=clubMatches(c)):Memory[]{
 const out:Memory[]=[];const first=new Set<string>();const academy=new Set(c.squad.filter(p=>p.academy).map(p=>p.id));
 for(const m of rows){
  const ownGoals=(m.f.goals??[]).filter(g=>g.clubId===c.clubId).sort((a,b)=>a.minute-b.minute);
  function add(kind:string,title:string,detail:string,icon:string,once=false){
   const mark=m.year+"|"+kind;if(once&&first.has(mark))return;first.add(mark);
   out.push({id:m.key+"|"+kind,year:m.year,date:m.f.date,title,detail,icon,opponent:m.opponent,score:m.mine+" × "+m.other,won:m.mine>m.other||m.f.winner===c.clubId});
  }
  add("first","A primeira página","O primeiro jogo registrado nesta temporada.","📸",true);
  if(m.mine>m.other)add("win","A primeira vitória","Um resultado para guardar com carinho.","🤍",true);
  if(ownGoals[0])add("goal","O primeiro gol",ownGoals[0].player+" · "+ownGoals[0].minute+"′","⚽",true);
  if(m.mine>m.other&&m.other===0)add("clean","A muralha","Primeira vitória sem sofrer gol da temporada.","🧤",true);
  if(m.mine-m.other>=3)add("big","Um dia inesquecível","Vitória por três ou mais gols de diferença.","✨");
  const last=ownGoals.at(-1);if(m.mine===m.other+1&&last&&last.minute>=85&&ownGoals.length===m.mine&&(m.f.goals??[]).filter(g=>g.clubId===m.opponent).length===m.other&&(m.f.goals??[]).filter(g=>g.clubId===m.opponent).every(g=>g.minute<last.minute))add("late","Até o último minuto",last.player+" decidiu aos "+last.minute+"′.","⏱️");
  const counts=new Map<string,{name:string;count:number}>();for(const g of ownGoals){const p=counts.get(g.playerId);counts.set(g.playerId,{name:g.player,count:(p?.count??0)+1});}
  for(const [id,p] of counts)if(p.count>=3)add("triple:"+id,"Dia de levar a bola para casa",p.name+" marcou "+p.count+" gols.","🌟");
  for(const g of ownGoals)if(academy.has(g.playerId))add("academy:"+g.playerId,"A base sorri",g.player+" marcou pelo clube.","🌱",true);
  if(m.f.penalties&&m.f.winner===c.clubId)add("penalty","Coração na mão","Vitória na disputa de pênaltis.","💫");
 }
 return out.reverse();
}
export function toggleMemory(c:CareerV2,id:string):CareerV2{
 const s=heart(c);if(!s.pins.includes(id)&&!memories(c).some(m=>m.id===id))return c;
 return {...c,heart:{...s,pins:s.pins.includes(id)?s.pins.filter(x=>x!==id):[id,...s.pins].slice(0,40)}};
}
export type FanLetter={id:string;date:string;author:string;body:string};
export function fanLetters(c:CareerV2,rows=clubMatches(c)):FanLetter[]{
 const out:FanLetter[]=[{id:"welcome",date:"",author:"Clube dos pequenos torcedores",body:"Bem-vindo, professor! A gente fez um desenho do escudo para desejar sorte. Que venham muitas histórias bonitas!"}];
 for(const m of rows.slice(-6)){
  const won=m.mine>m.other||m.f.winner===c.clubId;
  const author=won?"Lia, da arquibancada":m.mine===m.other?"Davi, torcedor mirim":"Família da arquibancada";
  const body=won?"Hoje voltei para casa contando os gols para todo mundo. Obrigado por uma tarde que vou lembrar!":m.mine===m.other?"O placar não saiu como queríamos, mas guardei meu ingresso. Já estou esperando o próximo jogo.":"Hoje foi difícil. Mesmo assim, meu cachecol vai estar comigo no próximo jogo. Força para todo o elenco!";
  out.push({id:m.key,date:m.f.date,author,body});
 }
 return out.reverse();
}
export const REPLIES=["Obrigado pelo carinho!","Vamos juntos, até o fim!","Essa história também é de vocês."] as const;
export function replyLetter(c:CareerV2,id:string,reply:string):CareerV2{
 const s=heart(c);if(s.replies[id]||!REPLIES.some(r=>r===reply)||!fanLetters(c).some(l=>l.id===id))return c;
 return {...c,heart:{...s,replies:Object.fromEntries([...Object.entries(s.replies),[id,reply]].slice(-60))}};
}
export function sealCapsule(c:CareerV2,text:string):CareerV2{
 const s=heart(c),clean=text.trim().slice(0,240);
 if(!clean||s.capsules.some(x=>x.season===c.season))return c;
 return {...c,heart:{...s,capsules:[...s.capsules,{season:c.season,date:c.date,text:clean}].slice(-20)}};
}
export const capsuleOpen=(season:string,capsule:Capsule)=>Number(season)>Number(capsule.season);
