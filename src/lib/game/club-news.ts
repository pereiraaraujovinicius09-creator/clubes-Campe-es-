import type {CareerV2,NewsItem,Fixture} from "./career";
import {allFixtures,careerClub,seasonTable} from "./seasons";
import {marketClubName} from "./transfers";
export function clubNews(c:CareerV2):NewsItem[]{
 const all=allFixtures(c).filter(f=>f.home===c.clubId||f.away===c.clubId).filter(f=>f.home!=="BYE"&&f.away!=="BYE");
 const games=all.filter(f=>f.hg!=null&&f.ag!=null).sort((a,b)=>b.date.localeCompare(a.date));
 const upcoming=all.find(f=>f.hg==null&&f.ag==null);
 const name=careerClub(c,c.clubId).name;
 const opponent=(f:Fixture)=>careerClub(c,f.home===c.clubId?f.away:f.home).name;
 const derived:NewsItem[]=[];
 if(upcoming){derived.push({id:"preview-"+(upcoming.id??upcoming.date+upcoming.home+upcoming.away),date:c.date,kind:"info",title:name+" encara "+opponent(upcoming),body:(upcoming.competitionName??"Campeonato")+" · "+(upcoming.formatPhase??"Rodada "+upcoming.round)+" · "+upcoming.date.split("-").reverse().join("/")+(upcoming.home===c.clubId?" · Em casa.":" · Fora de casa.")});}
 for(const f of games.slice(0,12)){
  const home=f.home===c.clubId,my=home?f.hg!:f.ag!,other=home?f.ag!:f.hg!,result=my>other?"vence":my===other?"empata com":"perde para";
  const scorers=(f.goals??[]).filter(g=>g.clubId===c.clubId).map(g=>g.player);
  derived.push({id:"recap-"+(f.id??f.date+f.home+f.away),date:f.date,kind:"result",title:name+" "+result+" "+opponent(f)+" ("+my+"–"+other+")",body:(f.competitionName??"Campeonato")+" · "+(f.formatPhase??"Rodada "+f.round)+(scorers.length?" · Gols: "+[...new Set(scorers)].join(", "):".")+(f.penalties?" Pênaltis: "+f.penalties.join("–")+".":"")});
 }
 const injured=c.squad.filter(p=>p.injured);
 if(injured.length)derived.push({id:"medical-"+c.date,date:c.date,kind:"info",title:"Departamento médico: "+injured.length+" desfalque(s)",body:injured.map(p=>p.name+" ("+(p.injuryDays??1)+" dias)").join(" · ")});
 const table=seasonTable(c),rank=table.findIndex(r=>r.clubId===c.clubId);
 if(rank>=0&&table[rank]!.p>0)derived.push({id:"standings-"+c.date,date:c.date,kind:"info",title:name+" ocupa a "+(rank+1)+"ª posição",body:table[rank]!.pts+" pontos em "+table[rank]!.p+" jogos. "+table[rank]!.w+" vitórias, "+table[rank]!.d+" empates e "+table[rank]!.l+" derrotas."});
 for(const row of c.transferHistory??[]){
  if(row.from!==c.clubId&&row.to!==c.clubId)continue;
  const p=row.player,other=row.from===c.clubId?row.to:row.from;
  const kind=row.kind==="renew"?"renova contrato":row.kind==="release"?"deixa o clube":row.kind==="return"?"retorna de empréstimo":row.kind==="loan"?"é emprestado":row.to===c.clubId?"chega ao clube":"é negociado";
  const otherName=other==="livre"?"Sem clube":careerClub(c,other).name;
  derived.push({id:"market-"+row.id,date:row.date,kind:"transfer",title:p+" "+kind,body:(other===c.clubId?"":otherName+" · ")+(row.fee>0?"Valor da operação: R$ "+row.fee.toLocaleString("pt-BR")+". ":"")+(row.until?"Contrato até "+row.until.split("-").reverse().join("/")+".":"Operação confirmada.")});
 }
 const events=(c.news??[]).filter(n=>n.kind!=="result"||!n.id.startsWith("res-"));
 return [...new Map([...derived,...events].map(n=>[n.id,n])).values()].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,45);
}

/** Worldwide simulated developments, separate from the user's club inbox. */
export function worldNews(c:CareerV2):NewsItem[]{
 const rows:NewsItem[]=(c.transferHistory??[]).filter(t=>t.ai).slice(0,120).map(t=>{
 const from=marketClubName(c,t.from),to=marketClubName(c,t.to);
 const action=t.kind==='renew'?from+' renova com '+t.player:t.kind==='release'?from+' libera '+t.player:t.kind==='return'?t.player+' retorna a '+to:to+(t.kind==='loan'?' recebe por empréstimo ':' contrata ')+t.player;
 return {id:'world-transfer-'+t.id,date:t.date,kind:'transfer',title:action,body:(t.kind==='renew'?from:from+' → '+to)+' · '+(t.fee?'R$ '+t.fee.toLocaleString('pt-BR'):'Sem taxa de transferência')+(t.until?' · Contrato até '+t.until:'')+'. Evento simulado da carreira.'};});
 return [...rows,...c.worldLife?.events??[]].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,100);
}


/** Optional fictional press feed derived from actual unresolved in-game activity.
 * No invented private conduct, external news or confirmation of a transfer. */
export function marketRumors(c:CareerV2):NewsItem[]{
 const items:NewsItem[]=[],seen=new Set<string>(),active=(c.negotiations??[]).filter(n=>["pending","counter","accepted"].includes(n.status)&&n.expires>=c.date);
 for(const n of active.slice(0,12)){
  const p=n.playerSnapshot??c.market.find(x=>x.id===n.playerId);if(!p||seen.has(p.id))continue;seen.add(p.id);
  items.push({id:"rumor-deal-"+n.id,date:n.created,kind:"info",title:"Bastidores: "+p.name+" no radar",body:"Rumor do universo simulado. Existe uma negociação ainda não concluída na carreira; não é anúncio de contratação nem notícia real."});
 }
 for(const w of (c.marketWatchlist??[]).filter(w=>w.priority==="alta").slice(0,12)){
  const age=Math.floor((Date.parse(c.date)-Date.parse(w.added))/86400000);
  if(!Number.isFinite(age)||age<0||age>21||seen.has(w.playerId)||c.squad.some(p=>p.id===w.playerId))continue;
  const p=c.market.find(x=>x.id===w.playerId);if(!p)continue;seen.add(p.id);
  items.push({id:"rumor-watch-"+w.playerId+"-"+w.added,date:w.added,kind:"info",title:"Especulação: possível interesse em "+p.name,body:"Rumor simulado baseado na lista de observação. Não há acordo confirmado; acompanhar um atleta não significa que haverá proposta."});
 }
 return items.sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id)).slice(0,12);
}
