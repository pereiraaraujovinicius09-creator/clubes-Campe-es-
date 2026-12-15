import "./future-console.css";
import "./console-layout.css";
import "./aether.css";
import "./aether-departments.css";
import "@/components/aether/studio.css";
import "@/components/aether/console-matchday.css";
import "./elite.css";
import "./sharingan-rebuild.css";
import "@/components/aether/sharingan-shell.css";
import {AetherMark} from "./aether-brand";
import {PresentationBoundary} from "./game-presentation";
import type {SceneMood} from "@/lib/presentation/view-model";
import type {ReactNode} from "react";
export function ConsolePane({title,tools,footer,children,className="",prefix=""}:{title:ReactNode;tools?:ReactNode;footer?:ReactNode;children:ReactNode;className?:string;prefix?:string}){
 return <section className={"sg-workpane cc86-pane "+className}><header className={"sg-pane-title cc86-pane-head "+prefix+"-pane-head"}><div><small>SHARINGAN / ÁREA DE TRABALHO</small><h3>{title}</h3></div></header>{tools&&<div className={"sg-pane-tools cc86-pane-tools "+prefix+"-pane-tools"}>{tools}</div>}<div className={"sg-pane-scroll cc86-scroll "+prefix+"-pane-scroll"} tabIndex={0}>{children}</div>{footer&&<footer className={"sg-pane-footer cc86-pane-footer "+prefix+"-pane-footer"}>{footer}</footer>}</section>;
}
export function ConsoleFrame({identity,utilities,navigation,subnav,page,children,overlays,mood="calm"}:{identity:ReactNode;utilities:ReactNode;navigation:ReactNode;subnav?:ReactNode;page:string;children:ReactNode;overlays?:ReactNode;mood?:SceneMood}){
 return <PresentationBoundary page={page}>
 <div className="sg-career-shell cc86-frame g-shell cc-console cc-fc-shell as-shell" data-console-frame="95" data-aether="career" data-elite-shell="career" data-interface="sharingan" data-sharingan-generation="3" data-mood={mood}>
 <header className="sg-career-header cc86-top as-header"><div className="sg-career-brand" aria-hidden="true"><AetherMark size={24}/><span>CC <small>SHARINGAN</small></span></div>{identity}<div className="sg-career-tools cc86-utilities as-utilities">{utilities}</div></header>
 <div className="sg-career-workspace cc86-workspace cc-fc-workspace as-workspace"><div className="sg-career-stage cc86-stage cc-fc-stage as-stage">{subnav}<main key={page} className="sg-career-content cc86-content cc-fc-content as-content" data-page={page}>{children}</main></div><nav className="sg-career-nav cc86-main-nav cc-fc-nav as-nav" aria-label="Departamentos da carreira">{navigation}</nav></div>
 {overlays}
 </div></PresentationBoundary>;
}
