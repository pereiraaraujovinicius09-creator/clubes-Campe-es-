import { Shirt } from "lucide-react";
export type PlayerCardData={id:string;name:string;pos?:string;rating:number;age?:number;energy?:number;injured?:boolean;potential?:number;number?:number};
export function PlayerCard({player,starter,onClick}:{player:PlayerCardData;starter?:boolean;onClick:()=>void}){
 const energy=Math.max(0,Math.min(100,Math.round(player.energy??100)));
 return <button type="button" className="wc-player-card" onClick={onClick} aria-label={player.name+" · "+player.rating+" GER"}>
 <div className="wc-player-card-top"><span className="wc-player-rating">{player.rating}<small>GER</small></span><Shirt size={30} aria-hidden="true"/><span className="wc-player-role">{player.pos??"—"}</span></div>
 <b>{player.name}</b><div className="wc-player-meta"><span>{player.age!=null?player.age+" anos":""}</span><span>{player.injured?"Lesionado":starter?"Titular":"Reserva"}</span></div><div className="wc-player-energy"><i style={{width:energy+"%"}}/></div><small>{energy}% energia{player.potential!=null?" · POT "+player.potential:""}</small></button>;
}
