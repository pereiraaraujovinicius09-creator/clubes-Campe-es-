import {type CareerV2,type Player} from "./career";
export type Priority="alta"|"media"|"baixa";
export function watchPlayer(c:CareerV2,id:string,priority:Priority="media"):CareerV2{
 if(!c.market.some(p=>p.id===id&&p.clubId!==c.clubId))return c;
 const previous=c.marketWatchlist??[];
 return {...c,marketWatchlist:[...previous.filter(x=>x.playerId!==id),{playerId:id,priority,added:previous.find(x=>x.playerId===id)?.added??c.date}]};
}
export function removeWatch(c:CareerV2,id:string):CareerV2{return {...c,marketWatchlist:(c.marketWatchlist??[]).filter(x=>x.playerId!==id)};}
export function listForSale(c:CareerV2,id:string,asking:number):{career:CareerV2;error?:string}{
 if(!c.squad.some(p=>p.id===id)||c.loans?.some(l=>l.playerId===id))return {career:c,error:"Atleta indisponível para venda."};
 if(!Number.isFinite(asking)||asking<=0)return {career:c,error:"Informe um preço positivo."};
 return {career:{...c,marketSaleList:[...(c.marketSaleList??[]).filter(x=>x.playerId!==id),{playerId:id,asking:Math.round(asking)}]}};
}
export function removeSale(c:CareerV2,id:string):CareerV2{return {...c,marketSaleList:(c.marketSaleList??[]).filter(x=>x.playerId!==id)};}
export function marketPage(players:Player[],page:number,size=30):Player[]{return players.slice(Math.max(0,page)*size,Math.max(0,page)*size+size);}
