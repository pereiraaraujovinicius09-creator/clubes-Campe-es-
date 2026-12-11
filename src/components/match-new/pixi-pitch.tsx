import {readGameSettings,renderScale,FrameCounter} from "@/lib/presentation/game-settings";
import { useEffect,useRef } from "react";
import { Application,Container,Graphics,Text,Rectangle } from "pixi.js";
import { Button as PixiButton } from "@pixi/ui";
import type { MatchWorld,MatchSide } from "@/lib/match-new/model";
type Props={world:MatchWorld;onPlayer?:(side:MatchSide,id:string)=>void;onFailure:()=>void;onPlay?:()=>void;onSpeed?:()=>void;onTactics?:()=>void;speed?:number};
type Actor={node:Container;legs:Container;left:Graphics;right:Graphics;ring:Graphics;number:Text;x:number;y:number;phase:number};
const clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
const shirt=(c:string,fb:number)=>/^#[0-9a-f]{6}$/i.test(c)?parseInt(c.slice(1),16):fb;
export function PixiPitch({world,onPlayer,onFailure,onPlay,onSpeed,onTactics,speed=1}:Props){
 const fpsLabel=useRef<HTMLOutputElement>(null);
 const host=useRef<HTMLDivElement>(null),latest=useRef(world),callbacks=useRef({onPlayer,onFailure,onPlay,onSpeed,onTactics,speed});
 useEffect(()=>{latest.current=world;callbacks.current={onPlayer,onFailure,onPlay,onSpeed,onTactics,speed};},[world,onPlayer,onFailure,onPlay,onSpeed,onTactics,speed]);
 useEffect(()=>{
  const el=host.current;if(!el)return;
  let disposed=false,cleanup=()=>{};
  const app=new Application(),settings=readGameSettings(),counter=new FrameCounter();
  async function init(){
   await app.init({width:Math.max(1,el!.clientWidth),height:Math.max(1,el!.clientHeight),resolution:renderScale(settings.quality,window.devicePixelRatio),autoDensity:true,antialias:settings.quality==="high",background:0x14171b,preference:"webgl",powerPreference:"high-performance"});
   if(disposed){app.destroy(true,{children:true});return;}
   el!.appendChild(app.canvas);app.canvas.style.display="block";app.canvas.style.width="100%";app.canvas.style.height="100%";app.canvas.setAttribute("aria-label","Campo 2D PixiJS em perspectiva de TV");
   const scene=new Container(),stadium=new Graphics(),players=new Container(),ball=new Container(),hud=new Container();
   players.sortableChildren=true;scene.addChild(stadium,players,ball);app.stage.addChild(scene,hud);
   const shadow=new Graphics().ellipse(0,1,4.2,1.8).fill({color:0x071710,alpha:.5}),sphere=new Graphics().circle(0,0,3.4).fill(0xffffff).stroke({color:0x24292e,width:.8});
   ball.addChild(shadow,sphere);
   const actors=new Map<string,Actor>();
   let W=1,H=1,pan=0,wide=false;
   let bx=latest.current.ball.x,by=latest.current.ball.y,bz=0;
   const project=(x:number,y:number)=>{const d=clamp(y/100,0,1);return {x:W/2+(x/100-.5)*W*(.70+.25*d),y:H*(.16+.77*d)};};
   const path=(pts:number[][],fill?:number,stroke?:number)=>{
    const first=project(pts[0]![0]!,pts[0]![1]!);stadium.moveTo(first.x,first.y);
    for(const point of pts.slice(1)){const p=project(point[0]!,point[1]!);stadium.lineTo(p.x,p.y);}
    if(fill!==undefined)stadium.closePath().fill(fill);
    if(stroke!==undefined)stadium.stroke({color:stroke,width:Math.max(1,W/650),alpha:.85});
   };
   const rect=(x:number,y:number,w:number,h:number,fill?:number,stroke?:number)=>path([[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]],fill,stroke);
   const buttonView=new Container();
   const buttonBg=new Graphics().roundRect(0,0,104,32,7).fill(0x102438).stroke({color:0x59c8ff,width:1});
   const buttonText=new Text({text:"CÂMERA TV",style:{fontFamily:"Arial",fontSize:10,fontWeight:"bold",fill:0x8ddeff}});buttonText.anchor.set(.5);buttonText.position.set(52,16);buttonView.addChild(buttonBg,buttonText);
   const cameraButton=new PixiButton(buttonView);cameraButton.onPress.connect(()=>{wide=!wide;buttonText.text=wide?"CAMPO INTEIRO":"CÂMERA TV";});hud.addChild(buttonView);
   function hudButton(label:string,action:()=>void,width:number){
    const view=new Container();const bg=new Graphics().roundRect(0,0,width,36,7).fill(0x102438).stroke({color:0x59c8ff,width:1});const text=new Text({text:label,style:{fontFamily:"Arial",fontSize:11,fontWeight:"bold",fill:0x8ddeff}});text.anchor.set(.5);text.position.set(width/2,18);view.addChild(bg,text);const control=new PixiButton(view);control.onPress.connect(action);hud.addChild(view);return{view,text,bg,control};
   }
   const playControl=hudButton("INICIAR",()=>{if(!latest.current.finished)callbacks.current.onPlay?.();},82);
   const speedControl=hudButton("1x",()=>callbacks.current.onSpeed?.(),44);
   const tacticsControl=hudButton("TÁTICA",()=>callbacks.current.onTactics?.(),68);
   // Accessible mirror of the graphical control is supplied by the canvas label and keyboard button.
   const key=(e:KeyboardEvent)=>{if(e.key.toLowerCase()==="c"&&!/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement|null)?.tagName??"")){wide=!wide;buttonText.text=wide?"CAMPO INTEIRO":"CÂMERA TV";}};
   window.addEventListener("keydown",key);
   const resize=()=>{
    W=Math.max(1,el!.clientWidth);H=Math.max(1,el!.clientHeight);app.renderer.resize(W,H);stadium.clear();
    stadium.rect(0,0,W,H).fill(0x18242b);
    for(let r=0;r<4;r++){stadium.rect(0,r*H*.026,W,H*.026).fill(r%2?0x35444e:0x293740);for(let i=0;i<W/8;i++){stadium.rect(i*8+(r%2)*3,r*H*.026+2,3,3).fill([0x82919b,0x546977,0xc0c5c4,0x9d826d][(i+r*3)%4]!);}}
    stadium.rect(0,H*.12,W,H*.027).fill(0x33576f);stadium.rect(0,H*.147,W,H*.853).fill(0x194733);
    for(let i=0;i<10;i++)rect(i*10,0,10,100,i%2?0x377b4d:0x2e7045);
    const line=0xe0efdf;
    rect(0,0,100,100,undefined,line);path([[50,0],[50,100]],undefined,line);
    path(Array.from({length:49},(_,i)=>{const a=i/48*Math.PI*2;return [50+Math.cos(a)*8.7,50+Math.sin(a)*13.5];}),undefined,line);
    for(const x of [0,84])rect(x,20,16,60,undefined,line);
    for(const x of [0,94])rect(x,36,6,28,undefined,line);
    for(const x of [-2.5,100]){rect(x,43,2.5,14,0xc3d5cf,line);for(let i=1;i<5;i++)path([[x,43+i*2.8],[x+2.5,43+i*2.8]],undefined,0xffffff);}
    for(const x of [11,50,89]){const p=project(x,50);stadium.circle(p.x,p.y,1.4).fill(line);}
    buttonView.position.set(7,6);playControl.view.position.set(7,H-42);speedControl.view.position.set(95,H-42);tacticsControl.view.position.set(145,H-42);
   };
   const observer=new ResizeObserver(resize);observer.observe(el!);resize();
   function actor(side:MatchSide,p:MatchWorld["clubs"]["home"]["starters"][number],club:MatchWorld["clubs"]["home"],x:number,y:number):Actor{
    const node=new Container(),legs=new Container(),left=new Graphics().moveTo(0,0).lineTo(0,6).stroke({color:shirt(club.color2,0x202833),width:3,cap:"round"}),right=new Graphics().moveTo(0,0).lineTo(0,6).stroke({color:shirt(club.color2,0x202833),width:3,cap:"round"}),ring=new Graphics().ellipse(0,0,8,3.6).stroke({color:0x8ddeff,width:1.4});
    const body=new Graphics().poly([-4,-17,-7,-13,-5,-10,-3,-12,-3,-7,3,-7,3,-12,5,-10,7,-13,4,-17]).fill(shirt(club.color,side==="home"?0xf0f0f0:0xad4855)).stroke({color:0x151b21,width:.8}).circle(0,-20,3.4).fill(0xd9ac86);
    const num=new Text({text:String(p.number),style:{fontFamily:"Arial",fontSize:7,fontWeight:"bold",fill:0xffffff,stroke:{color:0x14171a,width:1.6}}});num.anchor.set(.5);num.position.set(0,-12);
    left.position.set(-2,-7);right.position.set(2,-7);legs.addChild(left,right);
    node.addChild(new Graphics().ellipse(2,1,6,2.5).fill({color:0x091710,alpha:.5}),ring,legs,body,num);
    node.eventMode="static";node.cursor="pointer";node.hitArea=new Rectangle(-10,-25,20,28);node.on("pointertap",()=>callbacks.current.onPlayer?.(side,p.id));players.addChild(node);
    return {node,legs,left,right,ring,number:num,x,y,phase:0};
   }
   app.ticker.maxFPS=settings.fps;
   const visibility=()=>{counter.reset();if(document.hidden)app.stop();else app.start();};document.addEventListener("visibilitychange",visibility);visibility();
   app.ticker.add(tick=>{
    if(settings.showFps){const measured=counter.sample(performance.now());if(measured!==null&&fpsLabel.current)fpsLabel.current.textContent=measured+" FPS";}
    const dt=Math.min(50,tick.deltaMS),w=latest.current,blend=1-Math.exp(-dt/55);
    const nextLabel=w.finished?"FIM":w.running?"PAUSAR":w.elapsed?"RETOMAR":"INICIAR";if(playControl.text.text!==nextLabel)playControl.text.text=nextLabel;const speedLabel=String(callbacks.current.speed)+"x";if(speedControl.text.text!==speedLabel)speedControl.text.text=speedLabel;playControl.view.alpha=w.finished ? .5 : 1;
    if(Math.hypot(w.ball.x-bx,w.ball.y-by)>28){bx=w.ball.x;by=w.ball.y;}else{bx+=(w.ball.x-bx)*blend;by+=(w.ball.y-by)*blend;}bz+=(w.ball.z-bz)*blend;
    const zoom=wide?1:1.07;pan+=((wide?0:clamp((bx-50)*W*.0012,-W*.035,W*.035))-pan)*(1-Math.exp(-dt/300));scene.scale.set(zoom);scene.position.set(W*(1-zoom)/2-pan,H*(1-zoom)/2);
    const active=new Set<string>();
    for(const side of ["home","away"] as const){const club=w.clubs[side];for(const p of club.starters){const pos=w.positions[side][p.id];if(!pos||p.red)continue;const id=side+":"+p.id;active.add(id);let a=actors.get(id);if(!a){a=actor(side,p,club,pos.x,pos.y);actors.set(id,a);}
     const dist=Math.hypot(pos.x-a.x,pos.y-a.y);if(dist>25){a.x=pos.x;a.y=pos.y;}else{a.x+=(pos.x-a.x)*blend;a.y+=(pos.y-a.y)*blend;}
     const xy=project(a.x,a.y);a.node.position.set(xy.x,xy.y);a.node.zIndex=a.y;a.node.scale.set(clamp(W/690,.65,1.8)*(.74+a.y*.005));a.ring.visible=w.ball.ownerId===p.id&&w.ball.side===side;
     if(settings.effects&&w.running&&dist>.1)a.phase+=dt*.014;const stride=settings.effects&&w.running&&dist>.1?Math.sin(a.phase)*3:0;
     a.left.rotation=stride*.16;a.right.rotation=-stride*.16;
    }}
    for(const [id,a] of actors)if(!active.has(id)){players.removeChild(a.node);a.node.destroy({children:true});actors.delete(id);}
    const q=project(bx,by);ball.position.set(q.x,q.y);ball.scale.set(clamp(W/700,.8,1.5));sphere.y=-clamp(bz*2.4,0,24);
   });
   const lost=(e:Event)=>{e.preventDefault();callbacks.current.onFailure();};app.canvas.addEventListener("webglcontextlost",lost);
   cleanup=()=>{document.removeEventListener("visibilitychange",visibility);observer.disconnect();window.removeEventListener("keydown",key);app.canvas.removeEventListener("webglcontextlost",lost);app.destroy(true,{children:true});};
  }
  void init().catch(e=>{console.warn("Pixi renderer fallback",e);try{app.destroy(true,{children:true});}catch{}if(!disposed)callbacks.current.onFailure();});
  return()=>{disposed=true;cleanup();};
 },[]);
 return <div className="ccn-pitch-frame arena-field ccw-pixi-field"><div ref={host} className="ccw-pixi-host"/><span className="ccw-pixi-mark">NEXUS · AO VIVO</span>{readGameSettings().showFps&&<output className="ccw-render-fps" ref={fpsLabel}>— FPS</output>}</div>;
}
