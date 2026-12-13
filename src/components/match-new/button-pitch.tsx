import {useEffect,useRef,type PointerEvent} from "react";
import type {MatchWorld,MatchSide} from "@/lib/match-new/model";
import {readGameSettings,renderScale,FrameCounter} from "@/lib/presentation/game-settings";

type Props={world:MatchWorld;onPlayer?:(side:MatchSide,id:string)=>void};
type Actor={id:string;side:MatchSide;x:number;y:number;number:number};
type Hit={id:string;side:MatchSide;x:number;y:number;r:number};
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
export function discColor(value:string,fallback:string){return /^#[0-9a-f]{6}$/i.test(value)?value:fallback;}
const rgb=(c:string)=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];
const brightness=(c:string)=>{const [r,g,b]=rgb(c);return .299*r+.587*g+.114*b;};
export function discPalette(home:string,away:string,awaySecondary:string){
 const h=discColor(home,"#eeeeee"),a=discColor(away,"#a100ff"),b=discColor(awaySecondary,"#a100ff");
 const distance=(x:string,y:string)=>Math.hypot(...rgb(x).map((v,i)=>v-rgb(y)[i]));
 return {home:h,away:distance(h,a)>105?a:distance(h,b)>105?b:brightness(h)>140?"#59249a":"#f0f0f0"};
}
export function interpolatePosition(current:number,target:number,dt:number){return current+(target-current)*(1-Math.exp(-clamp(dt,0,50)/42));}

export function ButtonPitch({world,onPlayer}:Props){
 const canvas=useRef<HTMLCanvasElement>(null),fps=useRef<HTMLOutputElement>(null),latest=useRef(world),hits=useRef<Hit[]>([]);
 latest.current=world;
 useEffect(()=>{
  const el=canvas.current;if(!el)return;const ctx=el.getContext("2d",{alpha:false});if(!ctx)return;
  const bg=document.createElement("canvas"),bc=bg.getContext("2d");if(!bc)return;
  const settings=readGameSettings(),counter=new FrameCounter(),actors=new Map<string,Actor>(),sprites=new Map<string,HTMLCanvasElement>();
  let W=1,H=1,dpr=1,L=1,T=1,PW=1,PH=1,radius=8,raf=0,last=0,nextDraw=0,disposed=false,score=latest.current.score.home+latest.current.score.away,goalUntil=0;
  let bx=latest.current.ball.x,by=latest.current.ball.y,bz=0;
  const project=(x:number,y:number)=>({x:L+x/100*PW,y:T+y/100*PH});
  function rebuild(){
   const rect=el!.getBoundingClientRect();W=Math.max(1,rect.width);H=Math.max(1,rect.height);
   dpr=renderScale(settings.quality,window.devicePixelRatio);
   el!.width=bg.width=Math.max(1,Math.round(W*dpr));el!.height=bg.height=Math.max(1,Math.round(H*dpr));
   ctx!.setTransform(dpr,0,0,dpr,0,0);bc!.setTransform(dpr,0,0,dpr,0,0);
   // Use the largest centered 105:68 field, with room for goals and an edge label.
   PW=Math.min(W*.91,H*.87*105/68);PH=PW*68/105;L=(W-PW)/2;T=(H-PH)/2;
   radius=clamp(PH*.039,5,11);sprites.clear();
   bc!.fillStyle="#11241a";bc!.fillRect(0,0,W,H);
   bc!.fillStyle="#1b4630";bc!.fillRect(L-5,T-5,PW+10,PH+10);
   for(let i=0;i<10;i++){bc!.fillStyle=i%2?"#34734a":"#2b6540";bc!.fillRect(L+i*PW/10,T,PW/10+.2,PH);}
   bc!.strokeStyle="#e3eedf";bc!.lineWidth=Math.max(.8,PH/200);bc!.strokeRect(L,T,PW,PH);
   const line=(x1:number,y1:number,x2:number,y2:number)=>{const a=project(x1,y1),b=project(x2,y2);bc!.beginPath();bc!.moveTo(a.x,a.y);bc!.lineTo(b.x,b.y);bc!.stroke();};
   line(50,0,50,100);const mid=project(50,50);bc!.beginPath();bc!.arc(mid.x,mid.y,PW*9.15/105,0,Math.PI*2);bc!.stroke();
   for(const x of [0,84.2857]){const p=project(x,20.35);bc!.strokeRect(p.x,p.y,PW*.157143,PH*.593);}
   for(const x of [0,94.76]){const p=project(x,36.53);bc!.strokeRect(p.x,p.y,PW*.0524,PH*.2694);}
   for(const x of [10.476,50,89.524]){const p=project(x,50);bc!.fillStyle="#e3eedf";bc!.beginPath();bc!.arc(p.x,p.y,1.3,0,Math.PI*2);bc!.fill();}
   for(const side of [0,100]){const p=project(side,44.62),g=PW*.028;const x=side===0?p.x-g:p.x;bc!.fillStyle="#cbd8cd25";bc!.fillRect(x,p.y,g,PH*.1076);bc!.strokeRect(x,p.y,g,PH*.1076);for(let i=1;i<4;i++){bc!.globalAlpha=.45;bc!.beginPath();bc!.moveTo(x,p.y+PH*.1076*i/4);bc!.lineTo(x+g,p.y+PH*.1076*i/4);bc!.stroke();}bc!.globalAlpha=1;}
   bc!.fillStyle="#cdd9cf";bc!.font="bold 8px system-ui";bc!.textAlign="center";bc!.fillText("CLUB CHAMPIONS",W/2,Math.max(8,T-3));
  }
  function sprite(side:MatchSide,number:number,fill:string){
   const key=side+":"+number+":"+fill;let image=sprites.get(key);if(image)return image;
   image=document.createElement("canvas");const size=Math.ceil((radius*2+4)*dpr);image.width=image.height=size;const c=image.getContext("2d")!;const center=size/2,R=radius*dpr;
   c.beginPath();c.arc(center,center+1*dpr,R,0,Math.PI*2);c.fillStyle="#0007";c.fill();
   c.beginPath();c.arc(center,center,R-.5*dpr,0,Math.PI*2);c.fillStyle=fill;c.fill();c.strokeStyle=side==="home"?"#ffffff":"#111111";c.lineWidth=1.6*dpr;c.stroke();
   c.fillStyle=brightness(fill)>145?"#0a0a0a":"#ffffff";c.font="bold "+Math.max(7,Math.round(R*1.18))+"px system-ui";c.textAlign="center";c.textBaseline="middle";c.fillText(String(number),center,center+.35*dpr);
   sprites.set(key,image);return image;
  }
  const observer=new ResizeObserver(rebuild);observer.observe(el);rebuild();
  function frame(now:number){
   raf=0;if(disposed||document.hidden)return;
   const period=1000/settings.fps;if(nextDraw&&now+.5<nextDraw){raf=requestAnimationFrame(frame);return;}
   nextDraw=nextDraw?Math.max(now-period,nextDraw)+period:now+period;
   const dt=last?now-last:16.7;last=now;const w=latest.current;
   const palette=discPalette(w.clubs.home.color,w.clubs.away.color,w.clubs.away.color2);
   if(Math.hypot(w.ball.x-bx,w.ball.y-by)>28){bx=w.ball.x;by=w.ball.y;}else{bx=interpolatePosition(bx,w.ball.x,dt);by=interpolatePosition(by,w.ball.y,dt);}bz=interpolatePosition(bz,w.ball.z,dt);
   ctx!.drawImage(bg,0,0,W,H);
   const active=new Set<string>(),nextHits:Hit[]=[];
   for(const side of ["home","away"] as const)for(const p of w.clubs[side].starters){
    const pos=w.positions[side][p.id];if(!pos||p.red)continue;const key=side+":"+p.id;active.add(key);
    let a=actors.get(key);if(!a){a={id:p.id,side,x:pos.x,y:pos.y,number:p.number};actors.set(key,a);}
    if(Math.hypot(pos.x-a.x,pos.y-a.y)>25){a.x=pos.x;a.y=pos.y;}else{a.x=interpolatePosition(a.x,pos.x,dt);a.y=interpolatePosition(a.y,pos.y,dt);}
    const q=project(a.x,a.y),img=sprite(side,p.number,palette[side]),size=img.width/dpr;
    if(w.ball.ownerId===p.id&&w.ball.side===side){ctx!.strokeStyle="#f5e7ff";ctx!.lineWidth=1.5;ctx!.beginPath();ctx!.arc(q.x,q.y,radius+2,0,Math.PI*2);ctx!.stroke();}
    ctx!.drawImage(img,q.x-size/2,q.y-size/2,size,size);
    nextHits.push({id:p.id,side,x:q.x,y:q.y,r:Math.max(9,radius+2)});
   }
   for(const k of actors.keys())if(!active.has(k))actors.delete(k);
   const owner=w.ball.mode==="held"&&w.ball.ownerId?actors.get(w.ball.side+":"+w.ball.ownerId):undefined;
   if(owner){bx=owner.x+(w.ball.side==="home"?1:-1)*(radius+3)/PW*100;by=owner.y;}
   const p=project(bx,by);ctx!.fillStyle="#fff";ctx!.strokeStyle="#111";ctx!.lineWidth=1;ctx!.beginPath();ctx!.arc(p.x,p.y-clamp(bz*.9,0,9),Math.max(2.2,radius*.34),0,Math.PI*2);ctx!.fill();ctx!.stroke();
   if(w.score.home+w.score.away>score){score=w.score.home+w.score.away;goalUntil=now+1800;}
   if(settings.effects&&now<goalUntil){ctx!.fillStyle="#111d";ctx!.fillRect(W*.32,H*.08,W*.36,24);ctx!.font="bold 15px system-ui";ctx!.fillStyle="#fff";ctx!.textAlign="center";ctx!.fillText("GOL • "+(w.goals.at(-1)?w.clubs[w.goals.at(-1)!.side].short:""),W/2,H*.08+17);}
   hits.current=nextHits;el!.dataset.playerCount=String(active.size);if(settings.showFps){const value=counter.sample(now);if(value!==null&&fps.current)fps.current.textContent=value+" FPS";}
   raf=requestAnimationFrame(frame);
  }
  const visibility=()=>{cancelAnimationFrame(raf);raf=0;last=0;nextDraw=0;counter.reset();if(!document.hidden&&!disposed)raf=requestAnimationFrame(frame);};
  document.addEventListener("visibilitychange",visibility);visibility();
  return()=>{disposed=true;cancelAnimationFrame(raf);observer.disconnect();document.removeEventListener("visibilitychange",visibility);sprites.clear();hits.current=[];};
 },[]);
 const select=(e:PointerEvent<HTMLCanvasElement>)=>{const r=e.currentTarget.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let best:Hit|undefined,dist=Infinity;for(const p of hits.current){const d=Math.hypot(p.x-x,p.y-y);if(d<=p.r&&d<dist){best=p;dist=d;}}if(best)onPlayer?.(best.side,best.id);};
 return <div className="ccn-pitch-frame arena-field" style={{position:"relative",width:"100%",height:"100%",minHeight:0,overflow:"hidden"}}><canvas ref={canvas} className="arena-canvas" data-renderer="button-football" aria-label="Campo de futebol de botões ao vivo" onPointerUp={select} style={{display:"block",width:"100%",height:"100%",touchAction:"manipulation"}}/>{readGameSettings().showFps&&<output ref={fps} className="ccw-render-fps">— FPS</output>}</div>;
}
