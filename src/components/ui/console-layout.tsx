import "./future-console.css";
import "./console-layout.css";
import "./aether.css";
import "./aether-departments.css";
import "@/components/aether/studio.css";
import "@/components/aether/console-matchday.css";
import "./elite.css";
import "./sharingan-rebuild.css";
import {AetherMark} from "./aether-brand";
import {PresentationBoundary} from "./game-presentation";
import type {SceneMood} from "@/lib/presentation/view-model";
import type {ReactNode} from "react";
export function ConsolePane({title,tools,footer,children,className="",prefix=""}:{title:ReactNode;tools?:ReactNode;footer?:ReactNode;children:ReactNode;className?:string;prefix?:string}){
 return <section className={"aether-pane nx-pane cc86-pane "+className}><header className={"cc86-pane-head "+prefix+"-pane-head"}><span className="aether-pane-notch" aria-hidden="true"/><h3>{title}</h3><span className="ae-pane-index" aria-hidden="true">CC</span></header>{tools&&<div className={"cc86-pane-tools "+prefix+"-pane-tools"}>{tools}</div>}<div className={"cc86-scroll "+prefix+"-pane-scroll"} tabIndex={0}>{children}</div>{footer&&<footer className={"cc86-pane-footer "+prefix+"-pane-footer"}>{footer}</footer>}</section>;
}
export function ConsoleFrame({identity,utilities,navigation,subnav,page,children,overlays,mood="calm"}:{identity:ReactNode;utilities:ReactNode;navigation:ReactNode;subnav?:ReactNode;page:string;children:ReactNode;overlays?:ReactNode;mood?:SceneMood}){
 return <PresentationBoundary page={page}>
 <div className="cc26-frame cc95-frame cc86-frame g-app g-shell cc-premium cc-mobile-game cc-console cc-fc-shell cc-next aether-frame as-shell" data-console-frame="95" data-aether="career" data-elite-shell="career" data-interface="sharingan" data-sharingan-generation="2" data-mood={mood}>
 <header className="cc86-top as-header"><div className="as-header-logo" aria-hidden="true"><AetherMark size={26}/><span>CLUB<span>CHAMPIONS</span><small className="sharingan-signature">SHARINGAN</small></span></div>{identity}<div className="cc86-utilities as-utilities">{utilities}</div></header>
 <div className="cc86-workspace cc-fc-workspace as-workspace"><nav className="cc86-main-nav cc-fc-nav as-nav sr-main-nav" aria-label="Departamentos da carreira">{navigation}</nav><div className="cc86-stage cc-fc-stage as-stage">{subnav}<main key={page} className="cc86-content cc-fc-content as-content" data-page={page}>{children}</main></div></div>
 {overlays}
 </div></PresentationBoundary>;
}
