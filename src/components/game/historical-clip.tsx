import {useEffect,useState} from "react";
import type {HistoricalClip} from "@/lib/game/historic-replay";
import {godotReplayAvailable,openArchivedReplay} from "@/lib/match-new/godot-replay";
export function HistoricalClipPlayer({clip}:{clip:HistoricalClip}){
 const [index,setIndex]=useState(0),[playing,setPlaying]=useState(false),[error,setError]=useState("");
 const frame=clip.frames[index]??clip.frames[0];
 useEffect(()=>{if(!playing)return;const t=window.setInterval(()=>setIndex(i=>Math.min(clip.frames.length-1,i+1)),85);return()=>window.clearInterval(t);},[playing,clip.frames.length]);
 useEffect(()=>{if(index>=clip.frames.length-1)setPlaying(false);},[index,clip.frames.length]);
 if(!frame)return null;
 const point=(x:number,y:number)=>({x:45+(x/100)*(230+(.3*y))-y*.15,y:20+y*1.25});
 const ball=point(frame.ball[0],frame.ball[1]);
 return <div className="elite-clip"><h3>Trecho final gravado</h3><p>{clip.home.name} {frame.score[0]} × {frame.score[1]} {clip.away.name} · {frame.minute}′</p>
 <svg viewBox="0 0 340 170" role="img" aria-label="Posições reais gravadas durante o jogo"><path d="M45 20 L275 20 L290 145 L30 145 Z" fill="#246342" stroke="#edf6ee" strokeWidth="1.5"/><path d="M160 20 L160 145 M45 20 L30 145 M275 20 L290 145" stroke="#fff" strokeWidth="1" fill="none"/><ellipse cx="160" cy="82.5" rx="24" ry="16" fill="none" stroke="#fff"/><path d="M41 48 L82 48 L82 116 L34 116 M279 48 L238 48 L238 116 L286 116" fill="none" stroke="#fff"/>{[...frame.players].sort((a,b)=>a.y-b.y).map(p=>{const v=point(p.x,p.y);return <g key={p.id}><ellipse cx={v.x} cy={v.y+2} rx="5.4" ry="3.5" fill="#07101b" opacity=".7"/><ellipse cx={v.x} cy={v.y} rx="5.4" ry="3.5" fill={p.side==="home"?clip.home.color:clip.away.color} stroke="white" strokeWidth=".6"/><text x={v.x} y={v.y+1.6} textAnchor="middle" fontSize="4.5" fill="white">{p.n}</text></g>;})}<circle cx={ball.x} cy={ball.y-Math.min(12,Math.max(0,frame.ball[2]))} r="2.2" fill="#fff" stroke="#0c1623" strokeWidth=".5"/></svg>
 <input type="range" aria-label="Quadro do replay" min={0} max={Math.max(0,clip.frames.length-1)} value={index} onChange={e=>{setPlaying(false);setIndex(Number(e.target.value));}}/><div className="elite-clip-actions"><button onClick={()=>{if(index===clip.frames.length-1)setIndex(0);setPlaying(!playing);}}>{playing?"Pausar":"Reproduzir trecho"}</button>{godotReplayAvailable()&&<button onClick={async()=>{setPlaying(false);setError("");try{await openArchivedReplay(clip);}catch{setError("Replay nativo indisponível. Use o campo acima.");}}}>Abrir replay nativo</button>}</div>{error&&<p role="alert">{error}</p>}<small>Trecho dos últimos quadros da partida ao vivo, não a partida inteira. Até oito trechos recentes ficam no save.</small></div>;
}
