import { ballSample, pitchSamples, interpolatePosition } from "@/lib/match-new/playback";
export { interpolatePosition } from "@/lib/match-new/playback";
import {useEffect,useRef,type PointerEvent} from "react";
import type {MatchWorld,MatchSide} from "@/lib/match-new/model";
import {readGameSettings,renderScale,FrameCounter} from "@/lib/presentation/game-settings";

type Props={world:MatchWorld;onPlayer?:(side:MatchSide,id:string)=>void};
type Actor={id:string;side:MatchSide;x:number;y:number;number:number};
type Hit={id:string;side:MatchSide;x:number;y:number;r:number};
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
export function discColor(value:string,fallback:string){return /^#[0-9a-f]{6}$/i.test(value)?value:fallback;}
const rgb=(c:string):[number,number,number]=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];
const brightness=(c:string)=>{const [r,g,b]=rgb(c);return .299*r+.587*g+.114*b;};
export function discPalette(home:string,away:string,awaySecondary:string){
 const h=discColor(home,"#eeeeee"),a=discColor(away,"#a100ff"),b=discColor(awaySecondary,"#a100ff");
 const distance=(x:string,y:string)=>Math.hypot(...rgb(x).map((v,i)=>v-rgb(y)[i]!));
 return {home:h,away:distance(h,a)>105?a:distance(h,b)>105?b:brightness(h)>140?"#59249a":"#f0f0f0"};
}
// Fixed broadcast perspective. The football engine still uses its original 0–100 coordinates.
export function stadiumProjection(width:number,height:number,x:number,y:number){
 const W=Math.max(1,width),H=Math.max(1,height),depth=y/100,span=Math.min(W*.88,H*2.08),near=.72+.28*depth;
 return {x:W/2+(x/100-.5)*span*near,y:H*(.31+.62*depth),scale:.74+.26*clamp(depth,0,1)};
}
const shade=(c:string,k:number)=>"#"+rgb(c).map(v=>Math.round(clamp(v*k,0,255)).toString(16).padStart(2,"0")).join("");
export function ButtonPitch({world,onPlayer}:Props){
 const canvas=useRef<HTMLCanvasElement>(null),fps=useRef<HTMLOutputElement>(null),latest=useRef(world),hits=useRef<Hit[]>([]);
 const wake=useRef<(()=>void)|null>(null);
 latest.current=world;
 useEffect(()=>{wake.current?.();},[world]);
 useEffect(()=>{
  const el=canvas.current;if(!el)return;const ctx=el.getContext("2d",{alpha:false});if(!ctx)return;
  const bg=document.createElement("canvas"),bc=bg.getContext("2d");if(!bc)return;
  const settings=readGameSettings(),counter=new FrameCounter(),actors=new Map<string,Actor>(),sprites=new Map<string,HTMLCanvasElement>();
  let W=1,H=1,dpr=1,radius=8,raf=0,nextDraw=0,disposed=false,score=latest.current.score.home+latest.current.score.away,goalUntil=0;
  const sample=pitchSamples(latest.current);
  // Reuse the pitch geometry and kit colors until the view is rebuilt.
  let kit=discPalette(world.clubs.home.color,world.clubs.away.color,world.clubs.away.color2);
  const project=(x:number,y:number)=>stadiumProjection(W,H,x,y);
  type Point={x:number;y:number};
  function polygon(c:CanvasRenderingContext2D,points:Point[],fill?:string,stroke?:string,width=1){if(!points.length)return;c.beginPath();c.moveTo(points[0]!.x,points[0]!.y);for(const a of points.slice(1))c.lineTo(a.x,a.y);c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
  const corners=(x:number,y:number,w:number,h:number)=>[project(x,y),project(x+w,y),project(x+w,y+h),project(x,y+h)];
  function line(c:CanvasRenderingContext2D,points:Point[],stroke:string,width=1){if(!points.length)return;c.beginPath();c.moveTo(points[0]!.x,points[0]!.y);for(const a of points.slice(1))c.lineTo(a.x,a.y);c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  function ellipse(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,fill:string,stroke?:string,width=1){c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
  const ledPoints=()=>[project(-5,-7),project(105,-7),project(105,-2),project(-5,-2)];
  function led(c:CanvasRenderingContext2D,accent:string,message:string){
   const p=ledPoints(),border=shade(accent,.4);polygon(c,p,accent,border,1.5);
   const left=p[0]!.x,right=p[1]!.x,top=p[0]!.y,bottom=p[3]!.y,contrast=brightness(accent)>145?"#07131e":"#fff";
   c.save();c.beginPath();c.moveTo(p[0]!.x,p[0]!.y);for(const q of p.slice(1))c.lineTo(q.x,q.y);c.closePath();c.clip();
   c.fillStyle=contrast;c.font="900 "+Math.max(6,Math.min(12,H*.032))+"px system-ui";c.textAlign="center";c.textBaseline="middle";
   for(let i=0;i<3;i++)c.fillText(message,left+(i+.5)*(right-left)/3,(top+bottom)/2,Math.max(10,(right-left)/3-6));c.restore();
  }
  function drawGoal(side:number){
   const frontA=project(side,44.62),frontB=project(side,55.38),back=side===0?-4.7:104.7,backA=project(back,44.62),backB=project(back,55.38),height=Math.max(5,H*.045);
   const raised=(p:Point)=>({x:p.x,y:p.y-height});
   polygon(bc!,[raised(frontA),raised(backA),raised(backB),raised(frontB)],"#b8e0e315","#a8c7d577",.65);
   polygon(bc!,[raised(backA),raised(backB),backB,backA],"#b8e0e31a","#a8c7d577",.65);
   for(let i=0;i<=7;i++){const y=44.62+10.76*i/7,a=project(side,y),b=project(back,y);line(bc!,[raised(a),raised(b),b],"#d0e3e978",.55);}
   for(let i=1;i<4;i++){const t=i/4;line(bc!,[{x:backA.x,y:backA.y-height*t},{x:backB.x,y:backB.y-height*t}],"#c8dce080",.6);}
   line(bc!,[frontA,raised(frontA),raised(frontB),frontB],"#f0f5ef",Math.max(1,H*.007));
   line(bc!,[raised(frontA),raised(backA),raised(backB),raised(frontB)],"#d0e1e8",1.1);
  }
  function rebuild(){
   wake.current?.();
   const rect=el!.getBoundingClientRect();W=Math.max(1,rect.width);H=Math.max(1,rect.height);
   dpr=renderScale(settings.quality,window.devicePixelRatio);el!.width=bg.width=Math.max(1,Math.round(W*dpr));el!.height=bg.height=Math.max(1,Math.round(H*dpr));
   ctx!.setTransform(dpr,0,0,dpr,0,0);bc!.setTransform(dpr,0,0,dpr,0,0);
   radius=clamp(Math.min(W*.88,H*2.08)*.018,4,13);sprites.clear();
   const w=latest.current,palette=discPalette(w.clubs.home.color,w.clubs.away.color,w.clubs.away.color2),homeSecondary=discColor(w.clubs.home.color2,"#111111"),awaySecondary=discColor(w.clubs.away.color2,"#eeeeee");
   kit=palette;
   const sky=bc!.createLinearGradient(0,0,0,H);sky.addColorStop(0,"#070b13");sky.addColorStop(.52,"#19263a");sky.addColorStop(1,"#080f17");bc!.fillStyle=sky;bc!.fillRect(0,0,W,H);
   const rows=settings.quality==="low"?5:7,columns=Math.min(settings.quality==="low"?48:92,Math.max(24,Math.floor(W/8)));
   // Stadium tiers are cached. Crowd colors follow the two clubs, not the match disc fallback.
   for(let row=0;row<rows;row++){
    const y=H*(.015+row*.033),step=H*.033;
    bc!.fillStyle=row%2?"#111c2c":"#19273a";bc!.fillRect(0,y,W,step*.92);
    bc!.fillStyle="#2c3d50";bc!.fillRect(0,y+step*.81,W,Math.max(1,step*.15));
    for(let i=0;i<columns;i++){
     if((i*13+row*7)%19===0)continue;const x=(i+.5)*W/columns+((row%2)*W/columns*.28),r=clamp(H*.0063,1.1,3.2),h=i<columns*.73;
     const shirt=(i+row)%4===0?(h?homeSecondary:awaySecondary):(h?palette.home:palette.away);
     ellipse(bc!,x,y+step*.28,r*.55,r*.65,["#f0c49b","#b78362","#774d36"][(i+row)%3]!);
     bc!.fillStyle=shirt;bc!.fillRect(x-r*.8,y+step*.43,r*1.6,r*1.6);
    }
   }
   // Side stands and dark apron frame the pitch.
   polygon(bc!,[{x:0,y:H*.22},project(-8,-9),project(-8,106),{x:0,y:H}],"#182536");
   polygon(bc!,[{x:W,y:H*.22},project(108,-9),project(108,106),{x:W,y:H}],"#182536");
   for(const side of [0,100]){
    const sign=side===0?-1:1;
    for(let row=0;row<4;row++){const x=side+sign*(7+row*3);line(bc!,[project(x,-5),project(x,105)],row%2?"#36495c":"#0b1523",Math.max(1,H*.012));}
   }
   polygon(bc!,corners(-6,-8,112,114),"#101a25","#44566b",1.5);
   polygon(bc!,corners(-2,-1.7,104,103.4),"#075238");
   for(let i=0;i<12;i++)polygon(bc!,corners(i*100/12,0,100/12+.05,100),i%2?"#087c52":"#086747");
   const paint="#c6f0da",lw=Math.max(.85,H*.0045);
   polygon(bc!,corners(0,0,100,100),undefined,paint,lw);
   line(bc!,[project(50,0),project(50,100)],paint,lw);
   line(bc!,Array.from({length:65},(_,i)=>{const a=i/64*Math.PI*2;return project(50+Math.cos(a)*9.15/105*100,50+Math.sin(a)*9.15/68*100);}),paint,lw);
   for(const x of [0,84.2857])polygon(bc!,corners(x,20.35,15.7143,59.3),undefined,paint,lw);
   for(const x of [0,94.76])polygon(bc!,corners(x,36.53,5.24,26.94),undefined,paint,lw);
   for(const x of [10.476,50,89.524]){const q=project(x,50);ellipse(bc!,q.x,q.y,Math.max(1.1,H*.004),Math.max(.8,H*.003),paint);}
   for(const side of [0,100])drawGoal(side);
   led(bc!,"#173954","CLUB CHAMPIONS  •  AO VIVO");
   polygon(bc!,corners(-3,102,106,3),"#0a1321","#394b5c",1);
  }
  function sprite(side:MatchSide,number:number,fill:string,keeper:boolean){
   const key=side+":"+number+":"+fill+":"+keeper;let image=sprites.get(key);if(image)return image;
   image=document.createElement("canvas");const size=Math.ceil((radius*2.8+6)*dpr);image.width=image.height=size;const c=image.getContext("2d")!,center=size/2,R=radius*dpr,ry=R*.62;
   c.save();c.translate(center,center);
   ellipse(c,R*.13,ry*.7,R*1.12,ry*.84,"#00170d65");
   const rim=brightness(fill)>170?"#17212d":shade(fill,.42),highlight=brightness(fill)>170?"#f1f5fb":shade(fill,1.27);
   if(keeper){const pts=[{x:-R*1.14,y:-ry*.7},{x:R*1.14,y:-ry*.7},{x:R*1.14,y:ry*.8},{x:-R*1.14,y:ry*.8}];polygon(c,pts.map(v=>({x:v.x,y:v.y+ry*.45})),rim,"#090f16",dpr*.6);polygon(c,pts,fill,rim,dpr*1.4);}
   else{
    ellipse(c,0,ry*.36,R,ry,rim,"#0b151b",dpr*.8);
    const gradient=c.createLinearGradient(0,-ry,0,ry);gradient.addColorStop(0,highlight);gradient.addColorStop(.42,fill);gradient.addColorStop(1,shade(fill,.71));
    c.beginPath();c.ellipse(0,-ry*.12,R,ry,0,0,Math.PI*2);c.fillStyle=gradient;c.fill();c.strokeStyle=rim;c.lineWidth=dpr*.9;c.stroke();
   }
   ellipse(c,0,-ry*.1,R*.48,ry*.48,"#e9edf2",rim,dpr*.6);
   c.fillStyle="#18202b";c.font="900 "+Math.max(6,Math.round(R*.71))+"px system-ui";c.textAlign="center";c.textBaseline="middle";c.fillText(String(number),0,-ry*.08);c.restore();
   sprites.set(key,image);return image;
  }
  const observer=new ResizeObserver(rebuild);observer.observe(el);rebuild();
  function frame(now:number){
   raf=0;if(disposed||document.hidden)return;
   const period=1000/settings.fps;if(nextDraw&&now+.5<nextDraw){raf=requestAnimationFrame(frame);return;}
   nextDraw=nextDraw?Math.max(now-period,nextDraw)+period:now+period;
   const w=latest.current;
   const {previous,elapsedMs}=sample(w,now);
   const palette=kit;
   ctx!.drawImage(bg,0,0,W,H);
   const active=new Set<string>(),nextHits:Hit[]=[],draw:{actor:Actor;keeper:boolean;owner:boolean}[]=[];
   for(const side of ["home","away"] as const)for(const p of w.clubs[side].starters){
    const pos=w.positions[side][p.id];if(!pos||p.red)continue;const key=side+":"+p.id;active.add(key);
    let a=actors.get(key);if(!a){a={id:p.id,side,x:pos.x,y:pos.y,number:p.number};actors.set(key,a);}
    const start=previous.positions[side][p.id];
    const cut=!start||w.ball.mode==="kickoff"||Math.hypot(pos.x-start.x,pos.y-start.y)>20;
    a.x=cut?pos.x:interpolatePosition(start.x,pos.x,elapsedMs);
    a.y=cut?pos.y:interpolatePosition(start.y,pos.y,elapsedMs);
    draw.push({actor:a,keeper:p.role==="GOL",owner:w.ball.ownerId===p.id&&w.ball.side===side});
   }
   draw.sort((a,b)=>a.actor.y-b.actor.y);
   for(const {actor:a,keeper,owner} of draw){
    const q=project(a.x,a.y),img=sprite(a.side,a.number,palette[a.side],keeper),size=img.width/dpr*q.scale,R=radius*q.scale;
    if(owner)ellipse(ctx!,q.x,q.y,R+2,(R+2)*.67,"#28d8d024","#8feaff",1.2);
    ctx!.drawImage(img,q.x-size/2,q.y-size/2,size,size);
    nextHits.push({id:a.id,side:a.side,x:q.x,y:q.y,r:Math.max(9,R+2)});
   }
   for(const k of actors.keys())if(!active.has(k))actors.delete(k);
   const offset=(radius+3)/Math.max(1,Math.min(W*.88,H*2.08))*100;
   const ball=ballSample(previous,w,elapsedMs,offset);
   const q=project(ball.x,ball.y),lift=clamp(ball.z*H*.012,0,H*.085);
   const ballR=Math.max(2.25,radius*.36*q.scale)*(1+lift/H);
   const ballY=q.y-lift-ballR*.4;
   ellipse(ctx!,q.x,q.y+1,ballR*1.2,ballR*.54,lift>4?"#06160d56":"#06160d90");
   const sphere=ctx!.createRadialGradient(q.x-ballR*.3,ballY-ballR*.4,.1,q.x,ballY,ballR);sphere.addColorStop(0,"#ffffff");sphere.addColorStop(.65,"#dce5e7");sphere.addColorStop(1,"#7d929c");ctx!.fillStyle=sphere;ctx!.beginPath();ctx!.arc(q.x,ballY,ballR,0,Math.PI*2);ctx!.fill();
   if(w.score.home+w.score.away>score){score=w.score.home+w.score.away;goalUntil=now+2300;}
   if(settings.effects&&now<goalUntil){const goal=w.goals.at(-1),club=goal?w.clubs[goal.side]:null;led(ctx!,club?discColor(club.color,"#1689b9"):"#1689b9","GOL!  "+(club?.short??""));ctx!.fillStyle="#081524e8";ctx!.fillRect(W*.32,H*.08,W*.36,Math.max(18,H*.084));ctx!.font="900 "+Math.max(11,Math.min(21,H*.064))+"px system-ui";ctx!.fillStyle="#fff";ctx!.textAlign="center";ctx!.textBaseline="middle";ctx!.fillText("GOL • "+(club?.short??""),W/2,H*.12);}
   hits.current=nextHits;if(el!.dataset["playerCount"]!==String(active.size))el!.dataset["playerCount"]=String(active.size);if(settings.showFps){const value=counter.sample(now);if(value!==null&&fps.current)fps.current.textContent=value+" FPS";}
   if(w.running||(settings.effects&&now<goalUntil))raf=requestAnimationFrame(frame);
  }
  // A paused match needs no animation loop. Resume for a resize, a change of
  // tactics, a fresh game state or a return from the background.
  wake.current=()=>{if(!raf&&!disposed&&!document.hidden)raf=requestAnimationFrame(frame);};
  const visibility=()=>{cancelAnimationFrame(raf);raf=0;nextDraw=0;counter.reset();wake.current?.();};
  document.addEventListener("visibilitychange",visibility);visibility();
  return()=>{disposed=true;wake.current=null;cancelAnimationFrame(raf);observer.disconnect();document.removeEventListener("visibilitychange",visibility);sprites.clear();hits.current=[];};
 },[]);
 const select=(e:PointerEvent<HTMLCanvasElement>)=>{const r=e.currentTarget.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let best:Hit|undefined,dist=Infinity;for(const p of hits.current){const d=Math.hypot(p.x-x,p.y-y);if(d<=p.r&&d<dist){best=p;dist=d;}}if(best)onPlayer?.(best.side,best.id);};
 return <div className="ccn-pitch-frame arena-field" style={{position:"relative",width:"100%",height:"100%",minHeight:0,overflow:"hidden"}}><canvas ref={canvas} className="arena-canvas" data-renderer="button-football" data-camera="stadium-perspective" aria-label="Campo de futebol de botões ao vivo em perspectiva de estádio" onPointerUp={select} style={{display:"block",width:"100%",height:"100%",touchAction:"manipulation"}}/>{readGameSettings().showFps&&<output ref={fps} className="ccw-render-fps">— FPS</output>}</div>;
}
