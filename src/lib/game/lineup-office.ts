import {bestEleven,eligiblePlayers,matchEleven,type CareerV2,type Player} from "@/lib/game/career";
type Point={x:number;y:number};
export function formationPoints(formation:CareerV2["formation"]):Point[]{
 const lines=formation.split("-").map(Number),points:Point[]=[{x:8,y:50}];
 lines.forEach((count,line)=>{for(let i=0;i<count;i++)points.push({x:[25,48,77][line],y:count===1?50:12+76*i/(count-1)});});
 return points;
}
export function lineupCoordinates(c:CareerV2,xi=matchEleven(c)){const points=formationPoints(c.formation);return Object.fromEntries(xi.map((p,i)=>[p.id,c.lineupPositions?.[p.id]??points[i]??{x:50,y:50}]));}
export function resetLineup(c:CareerV2,formation=c.formation):CareerV2{const xi=bestEleven(eligiblePlayers(c),formation);return {...c,formation,lineupIds:xi.map(p=>p.id),lineupPositions:lineupCoordinates({...c,formation,lineupPositions:{}},xi)};}
export function moveLineup(c:CareerV2,id:string,p:Point):CareerV2{const xi=matchEleven(c);if(!xi.some(x=>x.id===id)||!Number.isFinite(p.x)||!Number.isFinite(p.y))return c;return {...c,lineupIds:xi.map(x=>x.id),lineupPositions:{...lineupCoordinates(c,xi),[id]:{x:Math.min(97,Math.max(3,p.x)),y:Math.min(95,Math.max(5,p.y))}}};}
export function swapLineup(c:CareerV2,a:string,b:string):CareerV2{const xi=matchEleven(c),pos=lineupCoordinates(c,xi);if(a===b||!pos[a]||!pos[b])return c;return {...c,lineupIds:xi.map(p=>p.id),lineupPositions:{...pos,[a]:pos[b],[b]:pos[a]}};}
export function substituteLineup(c:CareerV2,outId:string,inId:string):CareerV2{const xi=matchEleven(c);if(!xi.some(p=>p.id===outId)||xi.some(p=>p.id===inId)||!eligiblePlayers(c).some(p=>p.id===inId))return c;const pos=lineupCoordinates(c,xi),point=pos[outId];delete pos[outId];pos[inId]=point;return {...c,lineupIds:xi.map(p=>p.id===outId?inId:p.id),lineupPositions:pos};}
