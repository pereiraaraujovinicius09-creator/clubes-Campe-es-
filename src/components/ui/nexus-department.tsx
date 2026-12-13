import type {ReactNode} from "react";
import {AetherMark} from "./aether-brand";
import "./aether-departments.css";
import "@/components/aether/matchday-departments.css";
export function NexusDepartment({navigation,children,label}:{navigation:ReactNode;children:ReactNode;label:string}){
 return <div className="nx-department ae-department md26-department"><aside className="nx-department-rail ae-rail"><small><AetherMark size={15}/><span>{label}</span></small>{navigation}<div className="ae-rail-end" aria-hidden="true"><i/><span>CC / MATCHDAY</span></div></aside><div className="nx-department-content ae-department-content">{children}</div></div>;
}
export function NexusStat({label,value,detail}:{label:string;value:ReactNode;detail?:ReactNode}){
 return <div className="nx-stat ae-stat"><small>{label}</small><strong>{value}</strong>{detail!=null&&<span>{detail}</span>}</div>;
}
export function NexusSection({title,kicker,action,children,className=""}:{title:string;kicker:string;action?:ReactNode;children:ReactNode;className?:string}){
 return <section className={"nx-station ae-station "+className}><header className="nx-station-head"><div><small>{kicker}</small><h3>{title}</h3></div>{action}</header><div className="nx-station-scroll">{children}</div></section>;
}
