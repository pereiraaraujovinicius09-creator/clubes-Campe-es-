import type { MatchSide, MatchWorld } from "@/lib/match-new/model";

type Props={world:MatchWorld;onPlayer?:(side:MatchSide,id:string)=>void};
function Athlete({world,side,id,onPlayer}:{world:MatchWorld;side:MatchSide;id:string;onPlayer?:Props["onPlayer"]}){
 const club=world.clubs[side];const p=club.starters.find(v=>v.id===id);const pos=world.positions[side][id];if(!p||!pos||p.red)return null;
 const carrier=world.ball.ownerId===id;const color=club.color|| (side==="home"?"#d4af37":"#e8edf5");
 return <g transform={`translate(${pos.x} ${pos.y})`} onClick={()=>onPlayer?.(side,id)} style={{cursor:onPlayer?"pointer":"default",transition:"transform 90ms linear"}}>
  {carrier&&<circle r="2.6" fill="none" stroke="#f7d774" strokeWidth=".55" opacity=".9"><animate attributeName="r" values="2.2;3.4;2.2" dur=".9s" repeatCount="indefinite"/></circle>}
  <ellipse cy="1.1" rx="1.5" ry=".7" fill="#06101d" opacity=".45"/>
  <path d="M-1.2,-1.7 L-2,-.9 L-1.5,.9 L-.7,1.15 L-.55,.2 L.55,.2 L.7,1.15 L1.5,.9 L2,-.9 L1.2,-1.7 L.65,-1.25 L-.65,-1.25 Z" fill={color} stroke="#fff" strokeWidth=".22"/>
  <path d="M-.55,-1.15 L.55,-1.15" stroke={club.color2} strokeWidth=".35"/>
  <path d="M-.55 .75 L-.7 1.65 M.55 .75 L.7 1.65" stroke="#101827" strokeWidth=".34" strokeLinecap="round"><animate attributeName="d" values="M-.55 .75 L-.7 1.65 M.55 .75 L.7 1.65;M-.55 .75 L-.25 1.65 M.55 .75 L.95 1.65;M-.55 .75 L-.7 1.65 M.55 .75 L.7 1.65" dur=".42s" repeatCount="indefinite"/></path>
  <circle cy="-2.15" r=".7" fill="#e9bc94" stroke="#182337" strokeWidth=".18"/>
  <text y=".15" textAnchor="middle" fontSize=".78" fontWeight="900" fill={side==="home"?"#111827":"#172033"}>{p.number}</text>
 </g>;
}
export function NewPitch({world,onPlayer}:Props){
 const b=world.ball;const lift=b.z*1.3;
 return <div className="ccn-pitch-frame">
  <svg className="ccn-pitch" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Campo de futebol com movimentação ao vivo">
   <defs>
    <pattern id="ccn-grass" width="10" height="100" patternUnits="userSpaceOnUse"><rect width="5" height="100" fill="#176c43"/><rect x="5" width="5" height="100" fill="#1b784b"/></pattern>
    <filter id="ccn-shadow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation=".8"/></filter>
   </defs>
   <rect width="100" height="100" fill="url(#ccn-grass)"/>
   {Array.from({length:10},(_,i)=><path key={i} d={`M${i*10} 0 V100`} stroke="#ffffff" strokeOpacity=".035" strokeWidth="5"/>)}
   <g fill="none" stroke="#eaf6ee" strokeOpacity=".8" strokeWidth=".32">
    <rect x="1.5" y="2" width="97" height="96"/><path d="M50 2V98"/><circle cx="50" cy="50" r="9.15"/>
    <rect x="1.5" y="22" width="16" height="56"/><rect x="1.5" y="36" width="6" height="28"/>
    <rect x="82.5" y="22" width="16" height="56"/><rect x="92.5" y="36" width="6" height="28"/>
    <path d="M1.5 43H0V57H1.5 M98.5 43H100V57H98.5"/>
    <path d="M17.5 42 A8 8 0 0 1 17.5 58 M82.5 42 A8 8 0 0 0 82.5 58"/>
   </g>
   <g>{(["home","away"] as MatchSide[]).flatMap(s=>world.clubs[s].starters.map(p=><Athlete key={p.id} world={world} side={s} id={p.id} onPlayer={onPlayer}/>))}</g>
   <g transform={`translate(${b.x} ${b.y-lift})`}>
    <ellipse cy={lift+1.2} rx={.95+Math.min(1,lift*.08)} ry={.38+Math.min(.2,lift*.02)} fill="#05111c" opacity=".45" filter="url(#ccn-shadow)"/>
    <circle r=".95" fill="#f7fafc" stroke="#172033" strokeWidth=".24"/>
    <path d="M-.35 -.25L.05 -.55L.48 -.22L.32 .3L-.22 .38Z" fill="#202b3d"/>
   </g>
  </svg>
 </div>;
}
