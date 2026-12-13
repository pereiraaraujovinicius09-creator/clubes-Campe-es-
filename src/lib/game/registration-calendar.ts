import {CLUBS} from "./clubs";import {dataPackClubDirectory} from "./datapack";
export type Window={start:string;end:string;source:"CBF-2027"|"simulation"};
const normalize=(x:string)=>x.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
export function clubCountry(id:string){const entry=dataPackClubDirectory().find(x=>x.id===id);return entry?.country?normalize(entry.country):CLUBS.some(x=>x.id===id)?"brasil":undefined;}
const isBrazil=(country:string|undefined)=>["brasil","brazil","br","bra"].includes(country??"");
export function registrationWindows(year:number,country:string|undefined):Window[]{if(year===2027&&isBrazil(country))return [{start:"2027-01-04",end:"2027-03-02",source:"CBF-2027"},{start:"2027-07-19",end:"2027-09-10",source:"CBF-2027"}];return [{start:year+"-01-01",end:year+"-02-28",source:"simulation"},{start:year+"-07-01",end:year+"-08-31",source:"simulation"}];}
export function internationalWindowError(date:string,from:string,to:string){if(from==="livre")return undefined;const a=clubCountry(from),b=clubCountry(to);if(!a||!b||a===b||!isBrazil(b)||!date.startsWith("2027"))return undefined;if(registrationWindows(2027,b).some(w=>date>=w.start&&date<=w.end))return undefined;return "Janela internacional brasileira de 2027 fechada (CBF).";}
export function registrationBanEnd(date:string,country:string|undefined){const y=Number(date.slice(0,4)),windows=[y,y+1,y+2,y+3].flatMap(n=>registrationWindows(n,country)).filter(w=>w.start>=date);const end=windows[2]!.end;return new Date(Date.parse(end)+86400000).toISOString().slice(0,10);}
export const CBF_WINDOW_SOURCE="https://www.cbf.com.br/futebol-brasileiro/noticias/campeonato-brasileiro/a/cbf-oficializa-calendario-do-futebol-profissional-masculino-de-2027";
