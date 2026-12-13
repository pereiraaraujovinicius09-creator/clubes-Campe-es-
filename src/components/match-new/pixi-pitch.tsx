import {readGameSettings,renderScale,FrameCounter} from "@/lib/presentation/game-settings";
import { useEffect,useRef } from "react";
import { Application,Container,Graphics,Text,Rectangle } from "pixi.js";
import { Button as PixiButton } from "@pixi/ui";
import type { MatchWorld,MatchSide } from "@/lib/match-new/model";
type Props={world:MatchWorld;onPlayer?:(side:MatchSide,id:string)=>void;onFailure:()=>void;onPlay?:()=>void;onSpeed?:()=>void;onTactics?:()=>void;speed?:number;showControls?:boolean};
type Actor={node:Container;legs:Container;left:Graphics;right:Graphics;ring:Graphics;number:Text;x:number;y:number;phase:number};
const clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
const shirt=(c:string,fb:number)=>/^#[0-9a-f]{6}$/i.test(c)?parseInt(c.slice(1),16):fb;
export function PixiPitch({world,onPlayer,onFailure,onPlay,onSpeed,onTactics,speed=1,showControls=true}:Props){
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
   const scene=new Container(),stadium=new Graphics(),players=new Container(),ball=new Container(),hud=new Container(),stands=new Container(),boards=new Container(),goals=new Container();
   players.sortableChildren=true;scene.addChild(stadium,stands,boards,goals,players,ball);app.stage.addChild(scene,hud);
   const shadow=new Graphics().ellipse(0,1,4.2,1.8).fill({color:0x071710,alpha:.5}),sphere=new Graphics().circle(0,0,3.4).fill(0xffffff).stroke({color:0x24292e,width:.8});
   ball.addChild(shadow,sphere);
   const actors=new Map<string,Actor>();
   let W=1,H=1,pan=0,wide=false;
   const fiel=/corinthians/i.test(latest.current.clubs.home.name);const homeColor=shirt(latest.current.clubs.home.color,0xeeeeee);let clock=0,celebrate=0,scoreTotal=latest.current.score.home+latest.current.score.away;const flags:Graphics[]=[];const nets:Graphics[]=[];const effects=new Container();scene.addChildAt(effects,2);const sparks:Graphics[]=[];const celebration=new Container();const goalText=new Text({text:"GOL!",style:{fontFamily:"Arial",fontSize:32,fontWeight:"bold",fill:0xffffff,stroke:{color:0x102438,width:4}}});goalText.anchor.set(.5);celebration.addChild(goalText);celebration.visible=false;hud.addChild(celebration);
   const referee=new Container();const refLeft=new Graphics().moveTo(-2,-7).lineTo(-3,0).stroke({color:0x161c22,width:2.8}),refRight=new Graphics().moveTo(2,-7).lineTo(3,0).stroke({color:0x161c22,width:2.8});const refBody=new Graphics().roundRect(-5,-17,10,10,2).fill(0xf8d64a).stroke({color:0x111820,width:.7}).circle(0,-20,3.3).fill(0xc98d62);referee.addChild(refLeft,refRight,refBody);players.addChild(referee);let rx=48,ry=63;
   let bx=latest.current.ball.x,by=latest.current.ball.y,bz=0;
   const project=(x:number,y:number)=>{const d=clamp(y/100,0,1);return {x:W/2+(x/100-.5)*W*(.65+.19*d),y:H*(.22+.64*d)};};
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
   const playControl=hudButton("INICIAR",()=>{if(!latest.current.finished)callbacks.current.onPlay?.();},82);playControl.view.visible=showControls;
   
   const tacticsControl=hudButton("TÁTICA",()=>callbacks.current.onTactics?.(),68);tacticsControl.view.visible=showControls;
   // Accessible mirror of the graphical control is supplied by the canvas label and keyboard button.
   const key=(e:KeyboardEvent)=>{if(e.key.toLowerCase()==="c"&&!/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement|null)?.tagName??"")){wide=!wide;buttonText.text=wide?"CAMPO INTEIRO":"CÂMERA TV";}};
   window.addEventListener("keydown",key);
   const label=(parent:Container,value:string,x:number,y:number,size:number,color=0xf4f8fc)=>{const t=new Text({text:value,style:{fontFamily:"Arial",fontSize:size,fontWeight:"bold",fill:color}});t.anchor.set(.5);t.position.set(x,y);parent.addChild(t);return t;};
   const reset=(c:Container)=>{for(const child of c.removeChildren())child.destroy({children:true});};
   const drawGoal=(x:number,dir:number)=>{
    const net=new Graphics(),p=(a:number,b:number,h=0)=>{const v=project(a,b);return{x:v.x,y:v.y-h*H};};
    const line=(a:{x:number;y:number},b:{x:number;y:number},width:number,color:number,alpha=1)=>{net.moveTo(a.x,a.y).lineTo(b.x,b.y).stroke({width,color,alpha});};
    const back=x+dir*4.2,y1=43,y2=57,top=.048;
    const a=p(x,y1),b=p(x,y2),c=p(back,y2),d=p(back,y1),at=p(x,y1,top),bt=p(x,y2,top),ct=p(back,y2,top),dt=p(back,y1,top);
    net.poly([at.x,at.y,bt.x,bt.y,c.x,c.y,d.x,d.y]).fill({color:0xc7e2e7,alpha:.18});
    for(let i=0;i<=8;i++){const y=y1+(y2-y1)*i/8;line(p(x,y,top),p(back,y,top),.65,0xffffff,.62);line(p(back,y,top),p(back,y),.65,0xffffff,.55);}
    for(let i=0;i<=5;i++){const h=top*i/5;line(p(back,y1,h),p(back,y2,h),.65,0xffffff,.62);line(p(x,y1,h),p(back,y1,h),.6,0xffffff,.45);line(p(x,y2,h),p(back,y2,h),.6,0xffffff,.45);}
    for(const [v,u] of [[a,at],[b,bt],[at,bt]] as const)line(v,u,Math.max(1.7,W/350),0xffffff);
    for(const [v,u] of [[at,dt],[bt,ct],[dt,ct],[dt,d],[ct,c],[d,c]] as const)line(v,u,1,0xd8e5eb,.85);
    goals.addChild(net);nets.push(net);
   };
   const resize=()=>{
    W=Math.max(1,el!.clientWidth);H=Math.max(1,el!.clientHeight);app.renderer.resize(W,H);stadium.clear();
    reset(stands);reset(boards);reset(goals);reset(effects);flags.length=0;nets.length=0;sparks.length=0;
    stadium.rect(0,0,W,H).fill(0x101a24);
    // Rectangular arena bowl, tiered grandstands, concrete aisles and roof trusses.
    stadium.rect(W*.025,H*.008,W*.95,H*.18).fill(0x263441);
    stadium.rect(W*.04,H*.028,W*.92,H*.018).fill(0xd5dde0);
    stadium.rect(W*.035,H*.113,W*.93,H*.009).fill(0x8294a2);
    for(let i=0;i<12;i++)stadium.rect(W*(.04+i*.08),H*.009,W*.004,H*.027).fill(0x8395a3);
    stadium.rect(0,H*.18,W,H*.82).fill(0x173e2d);
    const crowd=new Graphics();const rows=settings.quality==="low"?3:5,cols=Math.min(110,Math.max(30,Math.floor(W/6)));
    const colors=fiel?[0xf4f5f5,0xe1e4e7,0x14181d,0x343b41]:[homeColor,0xe0e5e8,0x29343d,0x9caab4];
    for(let r=0;r<rows;r++){const yy=H*(.05+r*.022);stadium.rect(W*.035,yy,W*.93,H*.019).fill(r%2?0x28333d:0x39444f);for(let k=0;k<cols;k++){if(k%19===0)continue;const xx=W*(.045+.91*k/cols);const cc=colors[(k*7+r*13)%colors.length]!;crowd.rect(xx,yy+H*.003,Math.max(1.4,W/cols*.53),Math.max(1,H*.012)).fill(cc);}}
    stands.addChild(crowd);
    for(const side of [-1,1]){const xx=side<0?W*.008:W*.91;stadium.rect(xx,H*.21,W*.08,H*.63).fill(0x35424d);for(let r=0;r<12;r++){const yy=H*(.225+r*.048);stadium.rect(xx+W*.008,yy,W*.064,H*.027).fill(r%2?0x27343f:0x52606c);for(let k=0;k<4;k++)crowd.rect(xx+W*(.012+k*.015),yy+H*.006,W*.007,H*.014).fill(colors[(r+k)%colors.length]!);}}
    for(let i=0;i<6;i++){const flag=new Graphics().moveTo(0,0).lineTo(0,-H*.038).stroke({color:0xd9e3e8,width:1}).rect(0,-H*.039,W*.022,H*.018).fill(i%2?0x111820:homeColor).rect(0,-H*.028,W*.022,H*.007).fill(i%2?homeColor:0x111820);flag.position.set(W*(.12+i*.145),H*.145);stands.addChild(flag);flags.push(flag);}
    // Lightweight celebratory confetti and abstract stadium light bursts (no real-world pyrotechnic simulation).
    for(let i=0;i<(settings.quality==="low"?18:48);i++){
      const c=fiel?(i%3===0?0xffffff:i%3===1?0xb8c7d4:0x42484f):i%2?homeColor:0xffffff;
      const particle=new Graphics().rect(-1.4,-1.4,2.8,2.8).fill(c);particle.visible=false;effects.addChild(particle);sparks.push(particle);
    }
    // Preserve a runway around the playable rectangle for visible goal frames.
    for(let i=0;i<10;i++)rect(i*10,0,10,100,i%2?0x347b4d:0x2b6e43);
    const led=new Graphics().roundRect(W*.085,H*.176,W*.83,H*.034,2).fill(0x091625).stroke({color:0x4f9dc3,width:.8});boards.addChild(led);
    for(let i=0;i<3;i++)label(boards,i===1?"CLUB CHAMPIONS":"NEXUS • FOOTBALL",W*(.23+i*.27),H*.193,Math.max(6,Math.min(12,H*.027)),0xbceeff);
    label(stands,fiel?"NEO QUÍMICA ARENA  •  A CASA DO POVO":latest.current.clubs.home.name.toUpperCase()+"  •  MATCHDAY",W*.5,H*.019,Math.max(6,Math.min(10,H*.026)));
    const bottom=new Graphics().rect(W*.085,H*.89,W*.83,H*.028).fill(0x0b1928).stroke({color:0x3d6e89,width:.7});boards.addChild(bottom);label(boards,"CLUB CHAMPIONS   •   NEXUS LIVE   •   CLUB CHAMPIONS",W*.5,H*.904,Math.max(6,Math.min(10,H*.025)),0x8ddeff);
        const line=0xe0efdf;
    rect(0,0,100,100,undefined,line);path([[50,0],[50,100]],undefined,line);
    path(Array.from({length:49},(_,i)=>{const a=i/48*Math.PI*2;return [50+Math.cos(a)*8.7,50+Math.sin(a)*13.5];}),undefined,line);
    for(const x of [0,84])rect(x,20,16,60,undefined,line);
    for(const x of [0,94])rect(x,36,6,28,undefined,line);
    drawGoal(0,-1);drawGoal(100,1);
    for(const x of [11,50,89]){const p=project(x,50);stadium.circle(p.x,p.y,1.4).fill(line);}
    celebration.position.set(W*.5,H*.36);goalText.style.fontSize=Math.max(18,Math.min(42,H*.12));buttonView.position.set(7,6);playControl.view.position.set(7,H-42);tacticsControl.view.position.set(95,H-42);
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
    const nextLabel=w.finished?"FIM":w.running?"PAUSAR":w.elapsed?"RETOMAR":"INICIAR";if(playControl.text.text!==nextLabel)playControl.text.text=nextLabel;playControl.view.alpha=w.finished ? .5 : 1;
    if(Math.hypot(w.ball.x-bx,w.ball.y-by)>28){bx=w.ball.x;by=w.ball.y;}else{bx+=(w.ball.x-bx)*blend;by+=(w.ball.y-by)*blend;}bz+=(w.ball.z-bz)*blend;
    clock+=dt;const total=w.score.home+w.score.away;if(total>scoreTotal){celebrate=2200;scoreTotal=total;}celebrate=Math.max(0,celebrate-dt);for(let i=0;i<flags.length;i++){flags[i]!.rotation=settings.effects?Math.sin(clock*(celebrate?.013:.004)+i)* (celebrate?.38:.12):0;}stands.alpha=1;const progress=1-celebrate/2200;for(let i=0;i<sparks.length;i++){const p=sparks[i]!;p.visible=celebrate>0&&settings.effects;if(p.visible){const spread=(i*37%101)/100;const phase=(progress+i*.019)%1;p.position.set(W*(.07+.86*spread)+Math.sin(i*1.8+progress*7)*W*.012,H*(.09+phase*.105));p.rotation=i+progress*6;p.alpha=Math.min(1,(1-progress)*2.5);}}
    const goal=w.goals.at(-1);celebration.visible=celebrate>0&&!!goal; if(celebration.visible&&goal){const title="GOL • "+w.clubs[goal.side].short.toUpperCase();if(goalText.text!==title)goalText.text=title;celebration.alpha=Math.min(1,celebrate/300);celebration.scale.set(settings.effects?1+.07*Math.sin(clock*.011):1);}for(let i=0;i<nets.length;i++){const net=nets[i]!;const ripple=celebrate&&goal&&((goal.side==="home"?1:0)===i)&&settings.effects?Math.sin(clock*.024)*Math.min(1,celebrate/1000):0;net.x=ripple*1.2;net.alpha=1-Math.abs(ripple)*.09;}
    rx+=(clamp(w.ball.x+(w.ball.side==="home"?-9:9),10,90)-rx)*blend*.6;ry+=(clamp(w.ball.y+(w.ball.y<50?12:-12),8,92)-ry)*blend*.6;const rp=project(rx,ry);referee.position.set(rp.x,rp.y);referee.zIndex=ry;referee.scale.set(clamp(W/690,.65,1.8)*(.74+ry*.005));refLeft.rotation=w.running?Math.sin(clock*.014)*.24:0;refRight.rotation=-refLeft.rotation;
    const zoom=wide?1:1.035;pan+=((wide?0:clamp((bx-50)*W*.0006,-W*.017,W*.017))-pan)*(1-Math.exp(-dt/300));scene.scale.set(zoom);scene.position.set(W*(1-zoom)/2-pan,H*(1-zoom)/2);
    const active=new Set<string>();
    for(const side of ["home","away"] as const){const club=w.clubs[side];for(const p of club.starters){const pos=w.positions[side][p.id];if(!pos||p.red)continue;const id=side+":"+p.id;active.add(id);let a=actors.get(id);if(!a){a=actor(side,p,club,pos.x,pos.y);actors.set(id,a);}
     const dist=Math.hypot(pos.x-a.x,pos.y-a.y);if(dist>25){a.x=pos.x;a.y=pos.y;}else{a.x+=(pos.x-a.x)*blend;a.y+=(pos.y-a.y)*blend;}
     const xy=project(a.x,a.y);a.node.position.set(xy.x,xy.y);a.node.zIndex=a.y;a.node.scale.set(clamp(W/690,.65,1.8)*(.74+a.y*.005));a.ring.visible=w.ball.ownerId===p.id&&w.ball.side===side;
     if(settings.effects&&w.running&&dist>.1)a.phase+=dt*.014;const stride=settings.effects&&w.running&&dist>.1?Math.sin(a.phase)*3:0;
     a.left.rotation=stride*.16;a.right.rotation=-stride*.16;
    }}
    for(const [id,a] of actors)if(!active.has(id)){players.removeChild(a.node);a.node.destroy({children:true});actors.delete(id);}
    const owner=w.ball.mode==="held"&&w.ball.ownerId?actors.get(w.ball.side+":"+w.ball.ownerId):undefined;
    if(owner){bx=owner.x+(w.ball.side==="home"?1.2:-1.2);by=owner.y+1.4;}
    const q=project(bx,by);ball.position.set(q.x,q.y);ball.scale.set(clamp(W/700,.8,1.5));sphere.y=-clamp(bz*2.4,0,24);
   });
   const lost=(e:Event)=>{e.preventDefault();callbacks.current.onFailure();};app.canvas.addEventListener("webglcontextlost",lost);
   cleanup=()=>{document.removeEventListener("visibilitychange",visibility);observer.disconnect();window.removeEventListener("keydown",key);app.canvas.removeEventListener("webglcontextlost",lost);app.destroy(true,{children:true});};
  }
  void init().catch(e=>{console.warn("Pixi renderer fallback",e);try{app.destroy(true,{children:true});}catch{}if(!disposed)callbacks.current.onFailure();});
  return()=>{disposed=true;cleanup();};
 },[]);
 return <div className="ccn-pitch-frame arena-field ccw-pixi-field"><div ref={host} className="ccw-pixi-host"/><span className="ccw-pixi-mark">AETHER · AO VIVO</span>{readGameSettings().showFps&&<output className="ccw-render-fps" ref={fpsLabel}>— FPS</output>}</div>;
}
