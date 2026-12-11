import "./future-console.css";
import {PresentationBoundary} from "./game-presentation";
import type {SceneMood} from "@/lib/presentation/view-model";
import type {ReactNode} from "react";
import "./console-layout.css";
export function ConsolePane({title,tools,footer,children,className="",prefix=""}:{title:ReactNode;tools?:ReactNode;footer?:ReactNode;children:ReactNode;className?:string;prefix?:string}){
 return <section className={"nx-pane cc86-pane "+className}><header className={"cc86-pane-head "+prefix+"-pane-head"}><span className="nx-pane-marker" aria-hidden="true"/><h3>{title}</h3></header>{tools&&<div className={"cc86-pane-tools "+prefix+"-pane-tools"}>{tools}</div>}<div className={"cc86-scroll "+prefix+"-pane-scroll"} tabIndex={0}>{children}</div>{footer&&<footer className={"cc86-pane-footer "+prefix+"-pane-footer"}>{footer}</footer>}</section>;
}
export function ConsoleFrame({identity,utilities,navigation,subnav,page,children,overlays,mood="calm"}:{identity:ReactNode;utilities:ReactNode;navigation:ReactNode;subnav?:ReactNode;page:string;children:ReactNode;overlays?:ReactNode;mood?:SceneMood}){
 return <PresentationBoundary page={page}><div className="cc95-frame cc86-frame g-app g-shell cc-premium cc-mobile-game cc-console cc-fc-shell cc-next" data-console-frame="95" data-mood={mood} style={{display:"grid",gridTemplateColumns:"minmax(0,1fr)",gridTemplateRows:"auto minmax(0,1fr)",height:"100dvh",width:"100%",maxWidth:"none",maxHeight:"100dvh",minHeight:0,overflow:"hidden",position:"relative"}}>
 <header className="cc86-top" style={{gridRow:1,gridColumn:1}}><div className="nx-brand-mark" aria-hidden="true"><i/><i/><i/></div>{identity}<div className="cc86-utilities">{utilities}</div></header>
 <div className="cc86-workspace cc-fc-workspace" style={{display:"grid",gridTemplateColumns:"minmax(0,1fr)",gridTemplateRows:"auto minmax(0,1fr)",gridRow:2,gridColumn:1,height:"100%",minHeight:0,width:"100%",minWidth:0,overflow:"hidden"}}><nav className="cc86-main-nav cc-fc-nav" style={{gridRow:1,gridColumn:1}} aria-label="Departamentos da carreira">{navigation}</nav><div className="cc86-stage cc-fc-stage" style={{display:"flex",flexDirection:"column",gridRow:2,gridColumn:1,width:"100%",height:"auto",minHeight:0,minWidth:0,overflow:"hidden"}}>{subnav}<main key={page} className="cc86-content cc-fc-content" data-page={page} style={{display:"flex",flexDirection:"column",width:"100%",maxWidth:"none",height:"auto",flex:"1 1 0%",minHeight:0,minWidth:0,overflow:"hidden"}}>{children}</main></div></div>{overlays}</div></PresentationBoundary>;
}
