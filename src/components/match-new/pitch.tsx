import {ButtonPitch} from "./button-pitch";
import {readGameSettings,renderScale,FrameCounter} from "@/lib/presentation/game-settings";
import { useEffect, useRef, useState } from "react";
import type { MatchSide, MatchWorld } from "@/lib/match-new/model";

type Props={world:MatchWorld;onPlayer?:(side:MatchSide,id:string)=>void;onPlay?:()=>void;onSpeed?:()=>void;onTactics?:()=>void;speed?:number;showControls?:boolean};
type Actor={id:string;side:MatchSide;x:number;y:number;phase:number};
type Hit={id:string;side:MatchSide;x:number;y:number;r:number};
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const color=(value:string,fallback:string)=>/^#[0-9a-f]{3,8}$/i.test(value)?value:fallback;
function CanvasPitch({world,onPlayer}:Props){
 const canvas=useRef<HTMLCanvasElement>(null),fpsLabel=useRef<HTMLOutputElement>(null);
 const latest=useRef(world);
 const actors=useRef(new Map<string,Actor>());
 const hit=useRef<Hit[]>([]);
 useEffect(()=>{latest.current=world;},[world]);
 useEffect(()=>{
  const el=canvas.current;if(!el)return;
  const ctx=el.getContext("2d",{alpha:false});if(!ctx)return;
  const settings=readGameSettings(),counter=new FrameCounter();let raf=0,last=0,nextDraw=0,W=1,H=1,dpr=1,pan=0;
  let bx=latest.current.ball.x,by=latest.current.ball.y,bz=0;
  const bg=document.createElement("canvas"),bc=bg.getContext("2d");if(!bc)return;
  const project=(x:number,y:number)=>{const depth=clamp(y/100,0,1);return {x:W/2+(x/100-.5)*W*(.65+.19*depth),y:H*(.22+.64*depth)};};
  const path=(c:CanvasRenderingContext2D,pts:number[][],fill?:string,stroke?:string)=>{c.beginPath();pts.forEach(([x,y],i)=>{const p=project(x!,y!);if(i)c.lineTo(p.x,p.y);else c.moveTo(p.x,p.y);});if(fill){c.closePath();c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=Math.max(1,W/580);c.stroke();}};
  const rect=(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,fill?:string,stroke?:string)=>path(c,[[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]],fill,stroke);
  const rebuild=()=>{
   const b=el.getBoundingClientRect();W=Math.max(1,b.width);H=Math.max(1,b.height);dpr=renderScale(settings.quality,window.devicePixelRatio);
   el.width=bg.width=Math.round(W*dpr);el.height=bg.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);bc.setTransform(dpr,0,0,dpr,0,0);
   bc.fillStyle="#142029";bc.fillRect(0,0,W,H);
   // Cached stands, alternating pitch stripes and projected field lines.
   for(let row=0;row<5;row++){bc.fillStyle=row%2?"#263747":"#1b2a39";bc.fillRect(0,row*H*.024,W,H*.024);for(let k=0;k<Math.ceil(W/7);k++){bc.fillStyle=["#708390","#a8b3b4","#435467","#a26c55"][(k*13+row*7)%4]!;bc.fillRect(k*7+(row%2)*3,row*H*.024+2,3,3);}}
   bc.fillStyle="#a6b6c0";bc.fillRect(W*.03,H*.125,W*.94,H*.018);bc.fillStyle="#102438";bc.fillRect(W*.08,H*.17,W*.84,H*.034);bc.fillStyle="#8ddeff";bc.font=`bold ${Math.max(7,H*.025)}px Arial`;bc.textAlign="center";bc.fillText("CLUB CHAMPIONS  •  AETHER LIVE  •  CLUB CHAMPIONS",W*.5,H*.194);
   bc.fillStyle="#123b2d";bc.fillRect(0,H*.21,W,H*.79);
   for(let i=0;i<10;i++)rect(bc,i*10,0,10,100,i%2?"#367f4e":"#2d7045");
   const line="#e4f0df";rect(bc,0,0,100,100,undefined,line);path(bc,[[50,0],[50,100]],undefined,line);
   path(bc,Array.from({length:65},(_,i)=>{const a=i/64*Math.PI*2;return [50+Math.cos(a)*8.7,50+Math.sin(a)*13.5];}),undefined,line);
   for(const x of [0,84])rect(bc,x,20,16,60,undefined,line);
   for(const x of [0,94])rect(bc,x,36,6,28,undefined,line);
   for(const x of [0,100]){
    const back=x+(x===0?-4.2:4.2),p=(xx:number,yy:number,h=0)=>{const v=project(xx,yy);return{x:v.x,y:v.y-h*H};};
    const segment=(a:{x:number;y:number},b:{x:number;y:number},width=1,stroke="#ffffff")=>{bc.beginPath();bc.moveTo(a.x,a.y);bc.lineTo(b.x,b.y);bc.lineWidth=width;bc.strokeStyle=stroke;bc.stroke();};
    const height=.048;for(let i=0;i<=8;i++){const y=43+14*i/8;segment(p(x,y,height),p(back,y,height),.7,"#ffffffa0");segment(p(back,y,height),p(back,y),.7,"#ffffffa0");}
    for(let i=0;i<=5;i++){const h=height*i/5;segment(p(back,43,h),p(back,57,h),.7,"#ffffffa0");}
    segment(p(x,43),p(x,43,height),2);segment(p(x,57),p(x,57,height),2);segment(p(x,43,height),p(x,57,height),2);
    segment(p(x,43,height),p(back,43,height));segment(p(x,57,height),p(back,57,height));segment(p(back,43,height),p(back,57,height));segment(p(back,43,height),p(back,43));segment(p(back,57,height),p(back,57));
   }
   for(const x of [11,50,89]){const p=project(x,50);bc.fillStyle=line;bc.beginPath();bc.arc(p.x,p.y,1.5,0,Math.PI*2);bc.fill();}
  };
  const observer=new ResizeObserver(rebuild);observer.observe(el);rebuild();
  const frame=(now:number)=>{
   if(document.hidden){last=0;nextDraw=0;counter.reset();raf=requestAnimationFrame(frame);return;}
   const period=1000/settings.fps;if(nextDraw&&now+0.5<nextDraw){raf=requestAnimationFrame(frame);return;}nextDraw=nextDraw?Math.max(now-period,nextDraw)+period:now+period;
   if(settings.showFps){const measured=counter.sample(now);if(measured!==null&&fpsLabel.current)fpsLabel.current.textContent=measured+" FPS";}
   const dt=Math.min(50,last?now-last:16.7);last=now;const w=latest.current;
   const blend=1-Math.exp(-dt/58);
   // Goal/restart teleports should snap rather than animate across the entire field.
   if(Math.hypot(w.ball.x-bx,w.ball.y-by)>28){bx=w.ball.x;by=w.ball.y;}else{bx+=(w.ball.x-bx)*blend;by+=(w.ball.y-by)*blend;}bz+=(w.ball.z-bz)*blend;
   pan+=(clamp((bx-50)*W*.0006,-W*.012,W*.012)-pan)*(1-Math.exp(-dt/320));
   ctx.fillStyle="#142029";ctx.fillRect(0,0,W,H);ctx.save();
   const zoom=1.015;ctx.translate(W/2-pan,H/2);ctx.scale(zoom,zoom);ctx.translate(-W/2,-H/2);ctx.drawImage(bg,0,0,W,H);
   const list:{a:Actor;p:MatchWorld["clubs"]["home"]["starters"][number];shirt:string;secondary:string;moving:boolean}[]=[];
   const active=new Set<string>();
   for(const side of ["home","away"] as const){const club=w.clubs[side];for(const p of club.starters){const pos=w.positions[side][p.id];if(!pos||p.red)continue;const key=side+":"+p.id;active.add(key);let a=actors.current.get(key);if(!a){a={id:p.id,side,x:pos.x,y:pos.y,phase:0};actors.current.set(key,a);}const dist=Math.hypot(pos.x-a.x,pos.y-a.y);if(dist>25){a.x=pos.x;a.y=pos.y;}else{a.x+=(pos.x-a.x)*blend;a.y+=(pos.y-a.y)*blend;}const moving=settings.effects&&w.running&&dist>.12;if(moving)a.phase+=dt*.014;list.push({a,p,shirt:color(club.color,side==="home"?"#eeeeee":"#ee4555"),secondary:color(club.color2,"#1b2530"),moving});}}
   for(const k of actors.current.keys())if(!active.has(k))actors.current.delete(k);
   list.sort((a,b)=>a.a.y-b.a.y);const hits:Hit[]=[];
   for(const {a,p,shirt,secondary,moving} of list){
    const point=project(a.x,a.y),scale=clamp(W/700,.65,2)*(.72+a.y*.005),x=point.x,y=point.y;
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    ctx.fillStyle="#07181066";ctx.beginPath();ctx.ellipse(3,1,6,2.5,0,0,Math.PI*2);ctx.fill();
    if(w.ball.ownerId===p.id&&w.ball.side===a.side){ctx.strokeStyle="#8ddeff";ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(0,0,8,3.5,0,0,Math.PI*2);ctx.stroke();}
    const stride=moving?Math.sin(a.phase)*3:0;
    ctx.strokeStyle=secondary;ctx.lineWidth=3;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(-2,-7);ctx.lineTo(-3+stride,-1);ctx.moveTo(2,-7);ctx.lineTo(3-stride,-1);ctx.stroke();
    ctx.fillStyle=shirt;ctx.strokeStyle="#111b24";ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(-4,-17);ctx.lineTo(-7,-13);ctx.lineTo(-5,-10);ctx.lineTo(-3,-12);ctx.lineTo(-3,-7);ctx.lineTo(3,-7);ctx.lineTo(3,-12);ctx.lineTo(5,-10);ctx.lineTo(7,-13);ctx.lineTo(4,-17);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#d7a47c";ctx.beginPath();ctx.arc(0,-20,3.4,0,Math.PI*2);ctx.fill();ctx.fillStyle="#18202a";ctx.beginPath();ctx.arc(0,-21.2,3.1,Math.PI,Math.PI*2);ctx.fill();
    ctx.font="bold 6px system-ui";ctx.textAlign="center";ctx.lineWidth=1.7;ctx.strokeStyle="#111";ctx.strokeText(String(p.number),0,-10);ctx.fillStyle="#fff";ctx.fillText(String(p.number),0,-10);ctx.restore();
    hits.push({id:a.id,side:a.side,x:(x-W/2)*zoom+W/2-pan,y:(y-10*scale-H/2)*zoom+H/2,r:Math.max(10,12*scale)});
   }
   const owner=w.ball.mode==="held"&&w.ball.ownerId?actors.current.get(w.ball.side+":"+w.ball.ownerId):undefined;
   if(owner){bx=owner.x+(w.ball.side==="home"?1.2:-1.2);by=owner.y+1.4;}
   const bp=project(bx,by),ballScale=clamp(W/700,.75,1.5);ctx.fillStyle="#06130b80";ctx.beginPath();ctx.ellipse(bp.x,bp.y+1,3.8*ballScale,1.6*ballScale,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#fff";ctx.strokeStyle="#101820";ctx.lineWidth=.8;ctx.beginPath();ctx.arc(bp.x,bp.y-clamp(bz*2.4,0,24),3.2*ballScale,0,Math.PI*2);ctx.fill();ctx.stroke();
   ctx.restore();hit.current=hits;raf=requestAnimationFrame(frame);
  };
  raf=requestAnimationFrame(frame);return()=>{cancelAnimationFrame(raf);observer.disconnect();};
 },[]);
 return <div className="ccn-pitch-frame arena-field"><canvas ref={canvas} className="arena-canvas" aria-label="Partida de futebol em perspectiva de transmissão" onPointerUp={e=>{const r=e.currentTarget.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;const p=hit.current.map(v=>({...v,d:Math.hypot(v.x-x,v.y-y)})).filter(v=>v.d<v.r).sort((a,b)=>a.d-b.d)[0];if(p)onPlayer?.(p.side,p.id);}}/><span className="arena-camera-label">● AETHER · CÂMERA TV</span>{readGameSettings().showFps&&<output ref={fpsLabel} className="ccw-render-fps">— FPS</output>}</div>;
}

// Retained character renderer for future use outside the current live match.
export function CharacterPitch(props:Props){
 const [Renderer,setRenderer]=useState<null|typeof import("./pixi-pitch").PixiPitch>(null);
 const [failed,setFailed]=useState(false);
 useEffect(()=>{let active=true;void import("./pixi-pitch").then(m=>{if(active)setRenderer(()=>m.PixiPitch);}).catch(()=>{if(active)setFailed(true);});return()=>{active=false;};},[]);
 return Renderer&&!failed?<Renderer {...props} onFailure={()=>setFailed(true)}/>:<CanvasPitch {...props}/>;
}

// Live matches use the lightweight moving-token presentation. No simulation changes.
export function NewPitch(props:Props){return <ButtonPitch world={props.world} {...(props.onPlayer?{onPlayer:props.onPlayer}:{})}/>;}
