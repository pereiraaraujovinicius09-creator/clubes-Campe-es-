import {useId,type CSSProperties} from "react";
import {welcomeProfile} from "@/lib/game/supporter-welcome";
import {MANAGER_SKINS,MANAGER_HAIR,MANAGER_OUTFITS,managerProfile,type ManagerProfile} from "@/lib/game/manager-profile";
import type {CareerV2} from "@/lib/game/career";
import {careerClub} from "@/lib/game/seasons";
import {Crest} from "./onboarding";

type ActorProps={x:number;y:number;scale?:number;profile?:Partial<ManagerProfile>;walk?:boolean;speak?:boolean;seated?:boolean;kind?:"manager"|"staff"|"player"|"reporter"|"fan"|"supporter-leader";shirt?:string;label?:string;faceRight?:boolean;cheer?:boolean;greet?:boolean;handshakeSide?:"left"|"right"};
const safeColor=(value:string|undefined,fallback:string)=>value&&/^#[0-9a-f]{3,8}$/i.test(value)?value:fallback;
/** Full-body adaptation of the former pitch actor: circular head, shirt polygon and independent legs. */
export function SceneActor({x,y,scale=1,profile,walk=false,speak=false,seated=false,kind="manager",shirt,label,faceRight=false,cheer=false,greet=false,handshakeSide}:ActorProps){
 const p=managerProfile(profile),skin=MANAGER_SKINS[p.skin]??MANAGER_SKINS[2],hair=MANAGER_HAIR[p.hairColor]??MANAGER_HAIR[0],outfit=shirt??MANAGER_OUTFITS[p.outfit]??MANAGER_OUTFITS[0],suit=kind==="manager"&&p.outfit===0,legColor=kind==="player"?"#dce5ed":"#233041";
 return <g transform={"translate("+x+" "+y+") scale("+scale+")"} data-character={kind} data-hair={p.hair} data-hair-color={hair} data-skin={skin} data-outfit={outfit} data-beard={p.beard} aria-label={label}>
 <ellipse cx="0" cy="1" rx="24" ry="7" fill="#050c18" opacity=".28"/>
 <g className={walk?"cc-actor-bob":undefined}>
 {!seated&&<><g className={walk?"cc-leg-l":undefined} style={{transformOrigin:"-8px -25px"}}><path d="M-12 -26L-4 -26L-5 -4L-13 -4Z" fill={legColor}/><rect x="-15" y="-7" width="12" height="7" rx="3" fill="#111923"/></g><g className={walk?"cc-leg-r":undefined} style={{transformOrigin:"8px -25px"}}><path d="M4 -26L12 -26L13 -4L5 -4Z" fill={legColor}/><rect x="3" y="-7" width="13" height="7" rx="3" fill="#111923"/></g></>}
 <g opacity={handshakeSide==="left"?0:1} className={cheer?"cc-fan-arm-l":greet?"cc-handshake-l":walk?"cc-arm-l":undefined} style={{transformOrigin:"-18px -58px"}}><path d="M-14 -64Q-23 -65 -27 -49L-29 -35Q-27 -29 -23 -32L-17 -48L-10 -53Z" fill={outfit} stroke="#111b27" strokeWidth="1"/><path d="M-28 -38L-23 -36L-24 -29Q-28 -25 -31 -30Z" fill={skin}/></g>
 <g opacity={handshakeSide==="right"?0:1} className={cheer?"cc-fan-arm-r":greet?"cc-handshake-r":walk?"cc-arm-r":speak?"cc-speaking-arm":undefined} style={{transformOrigin:"18px -58px"}}><path d="M14 -64Q23 -65 27 -49L29 -35Q27 -29 23 -32L17 -48L10 -53Z" fill={outfit} stroke="#111b27" strokeWidth="1"/><path d="M28 -38L23 -36L24 -29Q28 -25 31 -30Z" fill={skin}/></g>
 <path d="M-12 -67L-22 -57L-15 -43L-10 -49L-10 -25L10 -25L10 -49L15 -43L22 -57L12 -67Z" fill={outfit} stroke="#111b27" strokeWidth="1.3" strokeLinejoin="round"/>
 <path d="M-8 -70V-62L0 -58L8 -62V-70Z" fill={skin}/>
 {suit?<><path d="M-9 -65L0 -36L9 -65L0 -61Z" fill="#edf5fb"/><path d="M0 -62L-3 -58L0 -41L3 -58Z" fill="#b89050"/><path d="M-11 -65L-14 -54L-4 -49L-8 -44L0 -29M11 -65L14 -54L4 -49L8 -44L0 -29" fill="none" stroke="#465468" strokeWidth="1.4"/><circle cx="5" cy="-38" r="1.3" fill="#8da1b5"/></>:<><path d="M-8 -65Q0 -56 8 -65" fill="none" stroke="#e8f1fa" strokeOpacity=".7" strokeWidth="2"/><path d="M-8 -29H8" stroke="#0a1421" strokeOpacity=".3"/></>}
 <g transform={faceRight?"translate(2 0)":undefined}>
 <ellipse cx="-13.5" cy="-83" rx="4" ry="6" fill={skin}/><ellipse cx="13.5" cy="-83" rx="4" ry="6" fill={skin}/>
 <rect x="-14" y="-103" width="28" height="35" rx="13" fill={skin} stroke="#142132" strokeWidth=".9"/>
 <path d="M-12 -84Q-13 -73 0 -69Q11 -72 12 -82" fill="#0b1320" opacity=".07"/>
 {p.hair===1&&<path d="M-14 -87V-97Q-13 -110 0 -110Q14 -110 14 -98V-87L10 -99Q0 -94 -9 -102Z" fill={hair}/>}
 {p.hair===2&&<path d="M-14 -88V-101Q-10 -113 1 -111L12 -106L15 -99V-87L10 -98L-10 -98Z" fill={hair}/>}
 {p.hair===3&&<g fill={hair}>{Array.from({length:7},(_,i)=><circle key={i} cx={-13+i*4.3} cy={-104+Math.abs(i-3)*1.2} r="6"/>)}<rect x="-14" y="-105" width="28" height="10" rx="4"/></g>}
 {p.hair===4&&<><path d="M-14 -87V-101Q-11 -113 0 -112Q12 -113 14 -101V-87L10 -101Q0 -103 -10 -101Z" fill={hair}/><path d="M-14 -89V-96M14 -89V-96" stroke={hair} strokeWidth="2" opacity=".45"/></>}
 <path d="M-9 -89Q-6 -91 -3 -89M3 -89Q6 -91 9 -89" fill="none" stroke={hair} strokeWidth="1.3" strokeLinecap="round"/>
 <g className="cc-actor-eyes" style={{transformOrigin:"0px -85px"}}><ellipse cx="-6" cy="-85" rx="2.9" ry="2" fill="#fff4e8"/><ellipse cx="6" cy="-85" rx="2.9" ry="2" fill="#fff4e8"/><circle cx="-5.5" cy="-85" r="1.35" fill="#211a19"/><circle cx="6.5" cy="-85" r="1.35" fill="#211a19"/></g>
 <path d="M0 -85L-1.8 -79L1.7 -79" stroke="#542f23" opacity=".55" strokeWidth=".8" fill="none" strokeLinecap="round"/>
 {p.beard===2&&<path d="M-13 -80Q-10 -72 -5 -74L0 -71L5 -74Q10 -72 13 -80V-75Q10 -66 0 -66Q-10 -66 -13 -75Z" fill={hair}/>}
 {p.beard===1&&<path d="M-6 -77Q0 -80 6 -77L5 -75Q0 -77 -5 -75Z" fill={hair}/>}
 {speak?<ellipse className="cc-actor-mouth" cx="0" cy="-75" rx="3.8" ry="2.2" fill="#64352b" style={{transformOrigin:"0px -75px"}}/>:<path d="M-4 -75Q0 -72 4 -75" fill="none" stroke="#63392d" strokeWidth="1.1" strokeLinecap="round"/>}
 </g></g></g>;
}
function WelcomeCrowd({primary,secondary,count,intense,short}:{primary:string;secondary:string;count:number;intense:boolean;short:string}){
 const positions=Array.from({length:count},(_,i)=>{const col=i%14,row=Math.floor(i/14),left=col<7;return {x:left?24+col*42:682+(col-7)*41,y:228+row*22,scale:.67+row*.06};});
 return <g data-welcome-crowd={intense?"strong":"normal"}>
 {positions.map((pos,i)=><g key={i} style={{"--fan-delay":-(i%9)*.11+"s"} as CSSProperties}><SceneActor {...pos} kind="fan" shirt={i%3===0?secondary:primary} profile={{skin:i%6,hair:i%5,hairColor:i%4,beard:i%7===0?1:0}} cheer={intense||i%3===0}/></g>)}
 {[{x:100,y:141},{x:250,y:159},{x:730,y:153},{x:870,y:142}].slice(0,intense?4:2).map(({x,y},i)=><g key={i} transform={"translate("+x+" "+y+")"}><path d="M0 -20V78" stroke="#d1deea" strokeWidth="2"/><g className="cc-welcome-flag" style={{animationDelay:-i*.28+"s"}}><path d="M0 -20Q24 -29 52 -17V14Q26 2 0 11Z" fill={primary} stroke="#9cadba" strokeWidth=".8"/><path d="M0 -5Q24 -14 52 -2V14Q26 2 0 11Z" fill={secondary}/><rect x="12" y="-13" width="28" height="17" rx="3" fill="#101c2b" opacity=".78"/><text x="26" y="-2" fontSize="9" textAnchor="middle" fill="white" fontWeight="bold">{short}</text></g></g>)}
 <g stroke="#93a8b6" strokeWidth="3"><path d="M0 238H300M660 238H960"/>{Array.from({length:16},(_,i)=><path key={i} d={"M"+(i<8?i*42:660+(i-8)*42)+" 229v24"}/>)}</g>
 </g>;
}
function WelcomeEffects({primary,secondary}:{primary:string;secondary:string}){
 return <g className="cc-welcome-effects" aria-hidden="true" pointerEvents="none">
 {[{x:105,y:53},{x:265,y:82},{x:745,y:54},{x:870,y:80}].map(({x,y},i)=><g key={i} transform={"translate("+x+" "+y+")"}><g className="cc-welcome-burst" style={{animationDelay:i*.76+"s"}}>{Array.from({length:16},(_,j)=>{const a=j*Math.PI/8;return <path key={j} d={"M"+(Math.cos(a)*7)+" "+(Math.sin(a)*7)+"L"+(Math.cos(a)*45)+" "+(Math.sin(a)*45)} stroke={j%3===0?"#ffe8b1":j%2?primary:secondary} strokeWidth="2.2" strokeLinecap="round"/>;})}</g></g>)}
 {[{x:54,y:216},{x:284,y:214},{x:691,y:215},{x:916,y:214}].map(({x,y},i)=><g key={i} transform={"translate("+x+" "+y+")"}><circle r="7" fill="#ffe5b5" opacity=".8"/>{Array.from({length:5},(_,j)=><ellipse key={j} className="cc-welcome-smoke" cx={0} cy={-12-j*8} rx={12+j*5} ry={10+j*6} fill={i%2?secondary:primary} style={{animationDelay:-(j*.42+i*.3)+"s"}}/>)}</g>)}
 {Array.from({length:24},(_,i)=><rect key={i} className="cc-welcome-confetti" x={18+(i*71)%925} y={-8-i%4*16} width="5" height="9" rx="1" fill={i%3===0?"#fff0b7":i%2?primary:secondary} style={{animationDelay:-i*.19+"s"}}/>)}
 </g>;
}
/** A fictional representative, never a likeness or a quote attributed to a real person. */
function SupporterGreeting({profile,primary,secondary,manager,name}:{profile:ManagerProfile;primary:string;secondary:string;manager:string;name:string}){
 const skin=MANAGER_SKINS[profile.skin]??MANAGER_SKINS[2],coat=MANAGER_OUTFITS[profile.outfit]??MANAGER_OUTFITS[0];
 return <g data-supporter-meeting="true">
 <SceneActor x={455} y={286} scale={1.26} profile={profile} handshakeSide="right" label={manager}/>
 <g className="cc-leader-arrival"><SceneActor x={549} y={286} scale={1.26} kind="supporter-leader" shirt={primary} profile={{skin:3,hair:2,hairColor:0,beard:2}} handshakeSide="left" label="Representante fictício da torcida"/><path d="M535 205L550 213L565 205M549 212V234" stroke={secondary} strokeWidth="5" fill="none" strokeLinecap="round"/></g>
 <g className="cc-supporter-handshake" strokeLinecap="round" fill="none"><path d="M475 213L487 239L502 233" stroke={coat} strokeWidth="10"/><path d="M529 213L518 239L502 233" stroke={primary} strokeWidth="10"/><path d="M493 234L501 233" stroke={skin} strokeWidth="8"/><path d="M509 234L502 233" stroke={MANAGER_SKINS[3]} strokeWidth="8"/><ellipse cx="502" cy="233" rx="5" ry="4" fill={skin}/></g>
 <rect x="413" y="294" width="188" height="22" rx="4" fill="#0b1929" opacity=".92"/><text x="507" y="308" textAnchor="middle" fill="#eff7ff" fontWeight="700" fontSize="10">{name.length>29?name.slice(0,28)+"…":name}</text>
 </g>;
}
const pressPeople=[{x:90,y:337,skin:1,hair:2,hairColor:1},{x:178,y:352,skin:4,hair:0,hairColor:0},{x:285,y:351,skin:0,hair:4,hairColor:2},{x:672,y:351,skin:3,hair:3,hairColor:0},{x:784,y:352,skin:2,hair:1,hairColor:1},{x:873,y:337,skin:5,hair:2,hairColor:0}];
export function CareerCinematic({career,scene,speaking=false,reporter=0,player,stage=0}:{career:CareerV2;scene:"arrival"|"press";speaking?:boolean;reporter?:number;player?:string;stage?:number}){
 const id=useId().replace(/[^a-zA-Z0-9_-]/g,""),club=careerClub(career,career.clubId),accent=safeColor(club.color,"#4abfff"),p=managerProfile(career.managerProfile);
 const isArrival=scene==="arrival",secondary=safeColor(club.color2,"#e5edf2"),welcome=welcomeProfile(club,career.clubLife),colors={"--cc-club-primary":accent,"--cc-club-secondary":secondary} as CSSProperties;
 return <div className={"cc-cinematic "+(isArrival?"cc-cinematic-arrival":"cc-cinematic-press")} data-scene={scene} data-club={club.id} data-welcome={isArrival?welcome.level:undefined} style={colors}>
 <svg viewBox="0 0 960 340" role="img" aria-label={isArrival?"Chegada animada do treinador ao clube":"Sala de imprensa animada com treinador e jornalistas"}>
 <defs><linearGradient id={id+"wall"} x2="0" y2="1"><stop stopColor={accent}/><stop offset="1" stopColor="#091724"/></linearGradient><linearGradient id={id+"floor"} x2="0" y2="1"><stop stopColor="#3b5366"/><stop offset="1" stopColor="#121e2b"/></linearGradient><linearGradient id={id+"glass"} x2="1" y2="1"><stop stopColor="#7cb5d0" stopOpacity=".55"/><stop offset="1" stopColor="#203e5b" stopOpacity=".7"/></linearGradient></defs>
 <rect width="960" height="340" fill={"url(#"+id+"wall)"}/>
 {isArrival?<><g><rect x="0" y="34" width="960" height="215" fill="#c3d5df"/><rect x="0" y="34" width="960" height="215" fill={accent} opacity=".16"/><rect x="15" y="48" width="930" height="26" fill="#e4edf2"/><rect x="0" y="78" width="960" height="10" fill={accent}/><rect x="0" y="88" width="960" height="5" fill={secondary}/>{Array.from({length:9},(_,i)=><g key={i}><rect x={i*108+4} y="98" width="98" height="132" rx="2" fill={"url(#"+id+"glass)"} stroke="#95abb9" strokeWidth="3"/><path d={"M"+(i*108+10)+" 218l86 -105"} stroke="#e0f5ff" strokeWidth="3" opacity=".18"/></g>)}<rect x="365" y="94" width="230" height="141" fill="#0a1c2b" stroke="#dce9f2" strokeWidth="5"/><rect x="380" y="109" width="100" height="126" fill={"url(#"+id+"glass)"}/><rect x="482" y="109" width="98" height="126" fill={"url(#"+id+"glass)"}/><rect x="478" y="109" width="5" height="125" fill="#bfdae9"/><rect x="0" y="235" width="960" height="105" fill={"url(#"+id+"floor)"}/><path d="M0 260H960M0 301H960" stroke="#9db2c3" strokeOpacity=".35"/><path d="M333 340L409 235H555L635 340" fill="#7894a5" opacity=".35"/><rect x="352" y="12" width="256" height="55" rx="4" fill="#0d2032"/><text x="480" y="45" textAnchor="middle" fontSize="15" fontWeight="800" fill="#eefaff">{club.short.toUpperCase()} · CENTRO DE TREINAMENTO</text></g>
 <WelcomeCrowd primary={accent} secondary={secondary} count={welcome.count} intense={welcome.level==="strong"} short={club.short}/>
 <g className="cc-cinematic-car"><ellipse cx="144" cy="309" rx="135" ry="10" fill="#000" opacity=".25"/><path d="M8 277L31 253L66 237H168L218 257L259 266Q273 271 275 291L270 298H8Z" fill="#152b3c" stroke="#59758a" strokeWidth="2"/><path d="M57 251L77 242H165L192 258H57Z" fill="#86b8d2" opacity=".65"/><path d="M119 242V259M199 261L214 277H36" stroke="#a9cde0" strokeOpacity=".6"/><circle cx="60" cy="297" r="16" fill="#10151c" stroke="#83919b" strokeWidth="4"/><circle cx="226" cy="297" r="16" fill="#10151c" stroke="#83919b" strokeWidth="4"/><rect x="259" y="276" width="14" height="7" rx="2" fill="#ddf6ff"/></g>
 <g className="cc-director-wait"><SceneActor x={630} y={286} scale={1.22} kind="staff" profile={{skin:1,hair:4,hairColor:4,outfit:2,beard:1}} greet={stage===1} label="Diretor"/></g>
 {stage===2?<SupporterGreeting profile={p} primary={accent} secondary={secondary} manager={career.manager} name={welcome.name}/>:<g key={stage} className={stage===0?"cc-manager-walk":stage===1?"cc-manager-greet":"cc-manager-enter"}><SceneActor x={stage===0?340:stage===1?520:455} y={286} scale={1.26} profile={p} walk={stage!==1} greet={stage===1} label={career.manager}/></g>}
 {welcome.level==="strong"&&<WelcomeEffects primary={accent} secondary={secondary}/>}
 </>:<><rect x="0" y="0" width="960" height="244" fill={"url(#"+id+"wall)"}/><rect x="32" y="13" width="896" height="204" rx="8" fill="#102b43" stroke="#37627e" strokeWidth="2"/><rect x="32" y="13" width="896" height="204" rx="8" fill={accent} opacity=".38"/><rect x="35" y="20" width="890" height="4" fill={secondary}/><rect x="35" y="15" width="890" height="5" fill={accent}/>{Array.from({length:18},(_,i)=><g key={i} opacity=".28" transform={"translate("+(90+(i%6)*157)+" "+(44+Math.floor(i/6)*57)+")"}><path d="M-13 -12H13V3Q13 13 0 19Q-13 13 -13 3Z" fill="none" stroke="#9bd4f2" strokeWidth="2"/><text x="0" y="32" fontSize="8" fontWeight="bold" textAnchor="middle" fill="#f2f6fb">{i%2===0?club.short.toUpperCase():"CLUB CHAMPIONS"}</text></g>)}<rect x="0" y="245" width="960" height="95" fill={"url(#"+id+"floor)"}/><rect x="299" y="112" width="80" height="105" rx="10" fill="#142334" stroke="#526e87"/><rect x="581" y="112" width="80" height="105" rx="10" fill="#142334" stroke="#526e87"/><SceneActor x={player?390:480} y={266} scale={1.65} profile={p} seated speak={speaking} label={career.manager}/>
 {player&&<SceneActor x={570} y={266} scale={1.65} kind="player" seated shirt={accent} profile={{skin:3,hair:3,hairColor:0,beard:0}} label={player}/>}
 <path d="M235 203H725L758 225H202Z" fill="#7897ad" stroke="#9cbfd5"/><rect x="202" y="225" width="556" height="69" rx="2" fill="#0c1b2c"/><rect x="202" y="229" width="556" height="65" rx="2" fill={accent} opacity=".35"/><rect x="202" y="287" width="556" height="7" fill={secondary}/><rect x="202" y="225" width="556" height="4" fill={accent}/><text x="480" y="259" textAnchor="middle" fill="#e4f2fd" fontSize="19" fontWeight="800">{club.name.length>36?club.short:club.name.toUpperCase()}</text><text x="480" y="278" textAnchor="middle" fill="#8eb7d2" fontSize="12">SALA DE IMPRENSA</text>
 {[410,455,505,550].map((x,i)=><g key={x}><ellipse cx={x} cy="215" rx="13" ry="4" fill="#172331"/><path d={"M"+x+" 214l"+(i<2?12:-12)+" -20"} stroke="#1a2633" strokeWidth="3"/><rect x={x+(i<2?6:-18)} y="187" width="13" height="9" rx="3" fill={["#3d9fd8","#ebc356","#9eabb9","#ed7b69"][i]}/></g>)}
 {pressPeople.map((person,i)=><g key={i} className={i===reporter%6?"cc-active-reporter":undefined}><SceneActor x={person.x} y={person.y} scale={1.2} kind="reporter" profile={{...person,outfit:i%2?0:2,beard:i===3?1:0}} seated speak={!speaking&&i===reporter%6}/><g transform={"translate("+(person.x+16)+" "+(person.y-61)+")"}><rect x="-9" y="-7" width="24" height="16" rx="3" fill="#0a1624" stroke="#7493a6"/><circle cx="13" cy="1" r="6" fill="#31526a" stroke="#9db6c6"/>{i%2===0&&<path className="cc-camera-glint" style={{animationDelay:i*.55+"s"}} d="M15 -16L17 -9L25 -8L18 -5L17 3L14 -5L7 -8L14 -9Z" fill="#eafaff"/>}</g></g>)}
 </>}
 </svg>
 <div className="cc-cinematic-crest"><Crest club={club} size={34}/><span>{club.name}</span></div>
 {isArrival&&<div className="cc-welcome-label">{welcome.level==="strong"?"FESTA DA TORCIDA":"RECEPÇÃO DOS TORCEDORES"} · {welcome.name}</div>}
 <div className="cc-cinematic-live"><i/>{isArrival?["CHEGADA AO CLUBE","RECEPÇÃO DA DIRETORIA","ENCONTRO COM A TORCIDA","A CAMINHO DA IMPRENSA"][stage]:"COLETIVA DE IMPRENSA"}</div>
 </div>;
}
