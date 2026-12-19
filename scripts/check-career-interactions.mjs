import {checkGamePicker} from "./check-game-picker.mjs";
import {checkSelectText,checkTouchPanels} from "./check-touch-panels.mjs";
import {readFileSync,statSync,mkdirSync} from "node:fs";
import {resolve,extname,sep} from "node:path";
import {createServer} from "node:http";
import {createRequire} from "node:module";
const require=createRequire("/tmp/ccw-layout-test/package.json");
const {chromium}=require("playwright");
const root=resolve(process.env.CCW_UI_ROOT||"native/www"),career=readFileSync("/tmp/ccw-browser-career.json","utf8");
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".jpg":"image/jpeg",".svg":"image/svg+xml",".zip":"application/zip",".woff2":"font/woff2"};
const server=createServer((req,res)=>{try{let p=resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(p!==root&&!p.startsWith(root+sep)){res.writeHead(403).end();return;}try{if(!statSync(p).isFile())p=resolve(root,"index.html");}catch{if(extname(p)){res.writeHead(404).end();return;}p=resolve(root,"index.html");}res.writeHead(200,{"Content-Type":mime[extname(p)]??"application/octet-stream"});res.end(readFileSync(p));}catch{res.writeHead(500).end();}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+server.address().port;
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
mkdirSync("/tmp/ccw-layout-screens",{recursive:true});
try{
for(const [width,height] of [[867,400],[768,354]]){
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true});
const errors=[];page.on("pageerror",e=>errors.push(e.message));
await page.route("**/*",route=>route.request().url().startsWith(origin)||route.request().url().startsWith("data:")?route.continue():route.abort());
await page.addInitScript(snapshot=>{if(!localStorage.getItem("ccw-active-slot:guest")){localStorage.setItem("ccw-active-slot:guest","layout-smoke");localStorage.setItem("ccw-slot:guest:layout-smoke",snapshot);}},career);
await page.goto(origin+"/career",{waitUntil:"domcontentloaded"});await page.locator(".sg-career-hub").waitFor({timeout:45000});
// A fresh save intentionally opens the manager introduction. Exercise the
// actual dismissal control; do not hide the overlay or force clicks through it.
const arrival=page.getByRole("dialog",{name:"Chegada ao clube"});
const intro=page.getByRole("dialog",{name:"Apresentação do novo técnico"});
await arrival.or(intro).waitFor({state:"visible",timeout:15000});
if(await arrival.isVisible()){await page.screenshot({path:"/tmp/ccw-layout-screens/arrival-"+width+".png"});const skip=arrival.getByRole("button",{name:"IR PARA COLETIVA"});if(await skip.isVisible())await skip.click();}
await arrival.waitFor({state:"hidden"});
await intro.waitFor({state:"visible",timeout:15000});
const pressGeometry=await intro.locator(".sg-press-desk").evaluate(el=>({desk:el.getBoundingClientRect().toJSON(),panes:[...el.children].map(x=>x.getBoundingClientRect().toJSON())}));if(pressGeometry.panes.length!==2||pressGeometry.panes.some(p=>p.width<pressGeometry.desk.width*.35||p.height<75||p.bottom>pressGeometry.desk.bottom+2))throw Error("Press workspace clipped "+JSON.stringify(pressGeometry));
await page.screenshot({path:"/tmp/ccw-layout-screens/press-"+width+".png"});
const firstAnswer=intro.locator(".cc-interview-options button").first();await firstAnswer.click();await intro.getByRole("button",{name:"PRÓXIMA PERGUNTA"}).click();
await intro.getByRole("button",{name:/PULAR COLETIVA/}).click();
await intro.waitFor({state:"hidden",timeout:15000});
const top=page.locator(".cc-fc-nav");
async function verify(label,selector){const node=page.locator(selector).first();await node.waitFor({state:"visible",timeout:15000});const box=await node.boundingBox(),stage=await page.locator(".cc-fc-stage").boundingBox();if(!box||!stage||box.width<stage.width*.75||box.height<60||box.x<0||box.y<0||box.y+box.height>height+2)throw Error(label+" invalid department viewport "+JSON.stringify({box,stage}));if(errors.length)throw Error(label+" JS error "+errors.join("; "));await checkSelectText(page,label);console.log("REAL UI",label,JSON.stringify(box));const frame=await page.locator(".cc86-frame").evaluate(el=>({scroll:el.scrollTop,body:document.scrollingElement.scrollTop,rect:el.getBoundingClientRect().toJSON(),nav:el.querySelector(".cc86-main-nav").getBoundingClientRect().toJSON()}));if(frame.scroll!==0||frame.body!==0||Math.abs(frame.rect.height-height)>2||frame.nav.top<box.y+box.height-3)throw Error("Fixed viewport failed "+JSON.stringify(frame));await page.screenshot({path:"/tmp/ccw-layout-screens/actual-"+width+"x"+height+"-"+label+".png"});}
async function blueEclipseAccent(selector){const el=page.locator(selector).first();await el.waitFor({state:"visible"});const color=await el.evaluate(e=>getComputedStyle(e).backgroundColor);if(color!=="rgb(103, 206, 255)")throw Error("Legacy accent on "+selector+": "+color);}
async function go(label,selector,name){await top.getByRole("button",{name:label,exact:true}).click();await verify(name??label,selector);}
await go("Notícias",".sg-newsroom","news");
const newsSearch=page.getByRole("textbox",{name:"Buscar notícia"});
await newsSearch.fill("zz-test-no-match");
await page.getByText("Nenhuma notícia encontrada.",{exact:true}).waitFor();
await newsSearch.fill("");
await page.locator(".be-reader aside button").first().waitFor();
await page.locator(".sg-news-filters").getByRole("button",{name:"Resultados",exact:true}).click();
await go("Elenco",".fo-squad","squad");await blueEclipseAccent(".fo-department-nav button[aria-selected=true]");
async function footballGeometry(child,parent){const a=await page.locator(child).first().boundingBox(),b=await page.locator(parent).first().boundingBox();if(!a||!b||a.y<b.y-2||a.y+a.height>b.y+b.height+2||a.height<14)throw Error("Football clipped "+child+" "+JSON.stringify({a,b}));}
await footballGeometry(".fo-player-row",".fo-player-list");
const statusFilter=page.getByRole("navigation",{name:"Disponibilidade"});
for (const [label,status] of [["Titulares","Titular"],["Reservas","Reserva"]]){
  await statusFilter.getByRole("button",{name:label,exact:true}).click();
  const labels = await page.locator(".fo-player-list [data-player-status]").evaluateAll(rows=>rows.map(row=>row.dataset.playerStatus));
  if(!labels.length||labels.some(value=>value!==status))throw Error("Incorrect player filter "+label);
}
await statusFilter.getByRole("button",{name:"Todos",exact:true}).click();
const roster=page.locator(".fo-player-list");const before=await top.boundingBox();const metrics=await roster.evaluate(el=>({height:el.clientHeight,scrollHeight:el.scrollHeight,overflow:getComputedStyle(el).overflowY,children:el.children.length}));if(metrics.scrollHeight<=metrics.height||metrics.overflow!=="auto")throw Error("Roster has no independent scrollport "+JSON.stringify(metrics));await roster.hover();await page.mouse.wheel(0,600);await page.waitForFunction(()=>document.querySelector(".fo-player-list").scrollTop>0,{},{timeout:2500}).catch(()=>{throw Error("Roster wheel failed "+JSON.stringify(metrics))});const after=await top.boundingBox();const outer=await page.locator(".cc86-content").evaluate(el=>({main:el.scrollTop,stage:el.parentElement.scrollTop,body:document.scrollingElement.scrollTop}));if(!before||!after||Math.abs(before.y-after.y)>1||Object.values(outer).some(v=>v!==0))throw Error("Roster scroll moved the navigation "+JSON.stringify({before,after,outer,metrics}));await roster.evaluate(el=>el.scrollTop=0);
await page.locator(".fo-tabs").getByRole("tab",{name:"Atributos"}).click();
await page.locator(".fo-department-nav").getByRole("tab",{name:"Escalação",exact:true}).click();await verify("lineup",".fo-squad");
await footballGeometry(".te-field",".te-field-wrap");
const pitch=await page.locator(".te-field").boundingBox();if(!pitch||pitch.height<115)throw Error("Lineup field too small "+JSON.stringify(pitch));
const chips=await page.locator(".te-field .te-player").count();if(chips!==11)throw Error("Missing starting players "+chips);
const displayMetric=page.getByRole("group",{name:"Mostrar em campo"});
await displayMetric.getByRole("button",{name:"Energia"}).click();
if(!(await page.locator(".te-field .te-player strong").allTextContents()).every(v=>v.endsWith("%"))) throw Error("Energia ausente na escalação");
await displayMetric.getByRole("button",{name:"GER"}).click();
await footballGeometry(".te-reserve",".te-bench-list");
await page.locator(".fo-department-nav").getByRole("tab",{name:"Condição",exact:true}).click();await verify("fitness",".fo-squad");
await page.locator(".fo-department-nav").getByRole("tab",{name:"Treino",exact:true}).click();await verify("training",".ft-training");
await footballGeometry(".ft-training-row",".ft-roster-scroll");await footballGeometry(".sg-top .sg-primary",".sg-top");
await page.locator(".fo-department-nav").getByRole("tab",{name:"Tática",exact:true}).click();await verify("tactics",".ft-tactics");
await footballGeometry(".ft-field",".ft-pitch-panel");await footballGeometry(".sg-top .sg-primary",".sg-top");
await page.locator(".sg-work-nav").getByRole("button",{name:"Defesa e linhas",exact:true}).click();await page.locator(".sg-work-nav").getByRole("button",{name:"Individual",exact:true}).click();
await page.locator(".fo-department-nav").getByRole("tab",{name:"Comissão",exact:true}).click();await verify("staff",".fo-staff");
await page.locator(".sg-work-nav").getByRole("button",{name:"Profissionais",exact:true}).click();await footballGeometry(".fo-player-row",".fo-player-list");
await page.locator(".fo-department-nav").getByRole("tab",{name:"Análise",exact:true}).click();await verify("performance",".fs-performance");const navBox=await page.locator(".fo-department-nav").boundingBox(),perfBox=await page.locator(".fs-performance").boundingBox();if(!navBox||!perfBox||navBox.y+navBox.height>perfBox.y+2)throw Error("Analysis navigation overlaps content");
await page.locator(".fs-performance>.cc-life-tabs").getByRole("button",{name:"Vestiário",exact:true}).click();await page.locator(".fs-performance>.cc-life-tabs").getByRole("button",{name:"Escalação",exact:true}).click();
async function overviewGeometry(name){const root=page.locator('[data-sharingan-screen="'+name+'"]');await root.waitFor();const r=await root.evaluate(el=>({root:el.getBoundingClientRect().toJSON(),head:el.querySelector(".sg-dept-head").getBoundingClientRect().toJSON(),body:el.querySelector(".sg-dept-body").getBoundingClientRect().toJSON(),panes:[...el.querySelectorAll(".sg-dept-body>.sg-dept-pane")].map(p=>p.getBoundingClientRect().toJSON())}));if(r.head.width<r.root.width*.85||r.body.width<r.root.width*.85||r.body.top<r.head.bottom-1||r.body.bottom>r.root.bottom+2||r.panes.some(p=>p.width<r.body.width*.25||p.height<70))throw Error("Overview squeezed "+name+" "+JSON.stringify(r));}
await go("Transferências",".mx-office","market");
await overviewGeometry("market");
async function checkDepartment(){const r=await page.locator(".nx-department").evaluate(el=>({outer:el.getBoundingClientRect().toJSON(),rail:el.querySelector(".nx-department-rail").getBoundingClientRect().toJSON(),content:el.querySelector(".nx-department-content").getBoundingClientRect().toJSON()}));if(r.rail.width<80||r.content.width<r.outer.width*.65||r.rail.right>r.content.left||r.content.bottom>r.outer.bottom+2)throw Error("Nexus department geometry "+JSON.stringify(r));}
await checkDepartment();
const attackers=page.locator(".be-sector-grid").getByRole("button",{name:/Atacantes/});
const total=Number(await attackers.locator("strong").innerText());
await attackers.click();
const filteredCount=Number((await page.locator(".mc-search-meta span").innerText()).split(" ")[0]);
if(filteredCount!==total||await page.locator(".mc-search-meta select").inputValue()!=="ATA")throw Error("Budget filter and striker count disagree");
await page.locator(".mx-nav").getByRole("button",{name:"Central",exact:true}).click();
await page.locator('[data-sharingan-screen="market"] .sg-market-command').getByRole("button",{name:/Encontrar reforços/}).click();await verify("market-search",".mx-office");
async function marketControl(sel,parent){const a=await page.locator(sel).first().boundingBox(),b=await page.locator(parent).first().boundingBox();if(!a||!b||a.y<b.y-2||a.y+a.height>b.y+b.height+2||a.height<15)throw Error("Market control clipped "+sel+" "+JSON.stringify({a,b}));}
await marketControl(".mc-pane-footer .mx-action",".mc-pane:nth-child(2)");
await marketControl(".mx-results .mx-row",".mc-pane:first-child .mc-pane-scroll");
await page.getByRole("button",{name:"Filtros de mercado",exact:true}).click();
await page.getByRole("dialog",{name:"Filtros de mercado"}).getByRole("button",{name:"Aplicar filtros"}).click();
await page.getByRole("button",{name:"Fazer proposta",exact:true}).click();
await verify("market-wizard",".mc-office");await blueEclipseAccent(".mc-pane-footer .mx-action:not(.secondary)");await marketControl(".mc-pane-footer .mx-action",".mc-pane:first-child");
await page.getByRole("button",{name:/Avançar para contrato/}).click();await marketControl(".mc-pane-footer .mx-action",".mc-pane:first-child");
await page.getByRole("button",{name:/Revisar acordo/}).click();await marketControl(".mc-pane-footer .mx-action",".mc-pane:first-child");
await page.getByRole("button",{name:"Voltar",exact:true}).click();
await page.getByRole("textbox",{name:"Buscar jogador no mercado"}).fill("teste");
for(const [label,name] of [["Observados","watch"],["Propostas","offers"],["Vender","sell"],["Contratos","contracts"],["Histórico","history"]]){await page.locator(".mx-nav").getByRole("button",{name:label,exact:true}).click();await verify("market-"+name,".mc-office");if(name==="sell"||name==="contracts")await marketControl(".mc-pane-footer .mx-action",".mc-pane:nth-child(2)");if(name==="offers")await page.getByRole("button",{name:/Recebidas/}).click();if(name==="history")await page.getByRole("button",{name:"Mercado mundial",exact:true}).click();}

await go("Base",".ao-office","academy");await checkDepartment();await overviewGeometry("academy");
await page.getByLabel("Ordenar talentos").selectOption("rating");
await page.getByLabel("Ordenar talentos").selectOption("gain");
await page.locator('[data-sharingan-screen="academy"] .sg-academy-steps button').last().waitFor();
async function inPane(sel,parent){const child=page.locator(sel).first(),pane=page.locator(parent).first();await child.waitFor({state:"visible"});const a=await child.boundingBox(),b=await pane.boundingBox();if(!a||!b||a.y<b.y-2||a.y+a.height>b.y+b.height+2||a.height<15)throw Error("Academy control clipped "+sel+" "+JSON.stringify({a,b}));}
await page.locator(".sg-academy-steps button").last().scrollIntoViewIfNeeded();await inPane(".sg-academy-steps button:last-child",'[data-sharingan-screen="academy"] .sg-dept-pane:first-child .sg-dept-scroll');
await inPane('[data-sharingan-screen="academy"] .sg-dept-pane:nth-child(2) footer .sg-primary','[data-sharingan-screen="academy"] .sg-dept-pane:nth-child(2)');
await page.locator(".ao-nav").getByRole("button",{name:"Atletas",exact:true}).click();await verify("academy-roster",".ao-office");
await inPane(".ao-roster .ao-athlete-row",".ao-roster .ac-pane-scroll");
await inPane(".ac-pane-footer .ao-action",".ao-roster .ac-pane:nth-child(2)");
await page.locator(".ao-roster").getByRole("button",{name:"Evolução",exact:true}).click();
await page.locator(".ao-nav").getByRole("button",{name:"Treino e CT",exact:true}).click();await verify("academy-training",".ao-office");await blueEclipseAccent(".ao-choices button[aria-pressed=true]");
await inPane("select[aria-label=Intensidade]",".ac-pane:first-child .ac-pane-scroll");
await inPane(".ac-pane-footer .ao-action",".ac-pane:nth-child(2)");
await page.locator(".ao-nav").getByRole("button",{name:"Olheiros",exact:true}).click();await verify("academy-scouts",".ao-office");
await page.getByRole("button",{name:"Contratados",exact:true}).click();
await page.getByRole("button",{name:"Mercado de olheiros",exact:true}).click();
await inPane(".ao-scout-row .ao-action",".ac-pane:first-child .ac-pane-scroll");
await page.locator(".ao-nav").getByRole("button",{name:"Torneios",exact:true}).click();await verify("academy-competitions",".ao-office");
await inPane(".ao-table tbody tr",".ac-pane:first-child .ac-pane-scroll");
await page.locator(".ao-nav").getByRole("button",{name:"Promoção",exact:true}).click();await verify("academy-promotion",".ao-office");
await inPane(".ac-pane-footer .ao-action",".ac-pane:nth-child(2)");

await go("Temporada","[data-sharingan-screen=season]","season");await overviewGeometry("season");
const fixturesMenu=page.getByRole("navigation",{name:"Partidas do clube"});
await fixturesMenu.getByRole("button",{name:"Resultados"}).click();
await page.locator(".be-games .be-scroll").getByText("Nenhum jogo disputado.",{exact:true}).waitFor();
await fixturesMenu.getByRole("button",{name:"Próximos jogos"}).click();
await page.getByRole("button",{name:"Calendário",exact:true}).click();await verify("calendar",".cc-console-calendar");
const calendar=page.locator(".sc-month-grid");await calendar.waitFor();
async function checkMonth(){const r=await calendar.evaluate(el=>{const a=el.getBoundingClientRect();const days=[...el.querySelectorAll(".sc-day:not(:disabled)")];return {count:days.length,visible:days.filter(x=>{const b=x.getBoundingClientRect();return b.top>=a.top-1&&b.bottom<=a.bottom+1&&b.height>=17}).length,height:a.height}});if(r.count<28||r.visible!==r.count)throw Error("Calendar clipped: "+JSON.stringify(r));}
await checkMonth();await page.getByRole("button",{name:"+30 dias",exact:true}).click();await checkMonth();await page.getByRole("button",{name:"Simular até esta data",exact:true}).click();await page.getByRole("dialog",{name:"Confirmar simulação"}).getByRole("button",{name:"Voltar",exact:true}).click();
await page.getByRole("button",{name:"Próximo mês",exact:true}).click();await checkMonth();
await page.locator(".cc-simple-tabs").getByRole("button",{name:"Competições"}).click();await verify("competitions",".lo-office");
await page.locator(".cc-comp-card").first().click();
const overview=page.locator('[data-competition-screen="overview"]');await overview.waitFor();
async function fullComp(view){const el=page.locator('[data-competition-screen="'+view+'"]');await el.waitFor();const rect=await el.boundingBox();if(!rect||Math.abs(rect.width-width)>2||Math.abs(rect.height-height)>2||rect.x<-.5||rect.y<-.5)throw Error("Competition page not full-screen "+view+" "+JSON.stringify(rect));if(await el.evaluate(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1))throw Error("Competition root overflow "+view);return el;}
await fullComp("overview");await overview.getByRole("button",{name:/Tabela/}).click();let section=await fullComp("table");
const standings=section.locator(".lo-panel");await standings.locator(".lo-tr:not(.lo-th)").first().waitFor();const visibleRows=await standings.evaluate(el=>{const r=el.getBoundingClientRect();return [...el.querySelectorAll(".lo-tr:not(.lo-th)")].filter(x=>{const b=x.getBoundingClientRect();return b.top>=r.top-1&&b.bottom<=r.bottom+1}).length});if(visibleRows<4)throw Error("Standings expose only "+visibleRows+" full rows");
await page.screenshot({path:"/tmp/ccw-layout-screens/competitions-full-"+width+".png"});
await section.getByRole("button",{name:"Voltar à competição"}).click();
for(const [view,label] of [["games","Partidas"],["stats","Estatísticas"],["rules","Regulamento"]]){await overview.getByRole("button",{name:new RegExp(label)}).click();section=await fullComp(view);await section.getByRole("button",{name:"Voltar à competição"}).click();}
await overview.getByRole("button",{name:"Voltar às competições"}).click();
const cards=page.locator(".cc-comp-card");for(let i=0;i<await cards.count();i++){await cards.nth(i).click();await overview.waitFor();const bracket=overview.getByRole("button",{name:/Chaveamento/});if(await bracket.count()){await bracket.click();const pageBracket=await fullComp("knockout");const area=await pageBracket.locator(".cc-bracket-scroll").boundingBox();if(!area||area.height<height*.55)throw Error("Bracket does not occupy the viewport");const single=pageBracket.locator("[data-bracket-layout=single] .sg-bracket-grid");if(await single.count()){const grid=await single.evaluate(el=>({width:el.clientWidth,cards:[...el.children].map(c=>c.getBoundingClientRect().toJSON())}));if(grid.cards.length>1&&(grid.cards[1].left<=grid.cards[0].left||grid.cards[0].width<grid.width*.22))throw Error("Single phase wastes horizontal space "+JSON.stringify(grid));}await page.screenshot({path:"/tmp/ccw-layout-screens/bracket-full-"+width+".png"});await pageBracket.getByRole("button",{name:"Voltar à competição"}).click();await overview.getByRole("button",{name:"Voltar às competições"}).click();break;}await overview.getByRole("button",{name:"Voltar às competições"}).click();}
await go("Clube",".cm-office","club");await overviewGeometry("board");await checkDepartment();
for(const [label,name] of [["Finanças","finance"],["Dívidas","debt"],["Estádio","stadium"]]){await page.locator(".cm-nav").getByRole("button",{name:label,exact:true}).click();await verify(name,".cm-office");}
await page.locator(".cm-nav").getByRole("button",{name:"Bux",exact:true}).click();
await verify("bux-items",".bx-office");
for(const name of ["USAR BOOST","USAR KIT"]){const button=page.getByRole("button",{name,exact:true});const rect=await button.boundingBox(),area=await page.locator(".bx-workspace").boundingBox();if(!rect||!area||rect.y<area.y||rect.y+rect.height>area.y+area.height+1||rect.height<27)throw Error("Bux action clipped "+name+" "+JSON.stringify({rect,area}));}
await page.getByRole("tab",{name:"Melhorias",exact:true}).click();await verify("bux-shop",".bx-office");await page.getByRole("tabpanel",{name:"Melhorias",exact:true}).waitFor();
await page.getByRole("tab",{name:"Metas diárias",exact:true}).click();await verify("bux-goals",".bx-office");
await page.getByRole("tab",{name:"Meus itens",exact:true}).click();await page.getByRole("button",{name:"USAR BOOST",exact:true}).waitFor();
await go("Clube",".cm-office","club-planning-entry");
await page.locator(".cm-nav").getByRole("button",{name:"Diretoria",exact:true}).click();
await page.locator("[data-studio=board] .sg-board-links").getByRole("button",{name:/Planejamento/}).click();
await verify("planning-depth",".cc-plan-next");
async function checkPlanning(name){
 const workspace=page.locator(".cpn-workspace");
 const geometry=await workspace.evaluate(el=>({area:el.getBoundingClientRect().toJSON(),panes:[...el.querySelectorAll(":scope > .cpn-pane")].map(p=>({rect:p.getBoundingClientRect().toJSON(),scroll:p.scrollHeight,client:p.clientHeight,width:p.scrollWidth,clientWidth:p.clientWidth}))}));
 const {area,panes}=geometry;
 if(panes.length!==2||panes.some(p=>p.rect.width<area.width*.32||p.rect.height<area.height*.90||p.rect.bottom>area.bottom+2||p.width>p.clientWidth+4)||panes.reduce((n,p)=>n+p.rect.width,0)<area.width*.96)throw Error("Planning "+name+" wasted or clipped layout: "+JSON.stringify(geometry));
 await verify("planning-"+name,".cc-plan-next");
}
await checkPlanning("depth");
await page.locator(".cpn-role").last().click();
await page.getByRole("button",{name:/Buscar reforços/}).click();
await checkPlanning("scout");
await page.getByRole("combobox",{name:"Perfil do reforço"}).selectOption("quality");
await page.locator(".cpn-tabs").getByRole("button",{name:"Contratos",exact:true}).click();await checkPlanning("contracts");
await page.locator(".cpn-tabs").getByRole("button",{name:"Caixa",exact:true}).click();await checkPlanning("finance");
await page.getByRole("combobox",{name:"Horizonte"}).selectOption("90");await checkPlanning("finance90");
await page.locator(".cpn-tabs").getByRole("button",{name:"Agenda",exact:true}).click();await checkPlanning("schedule");
await page.getByRole("button",{name:"Abrir calendário",exact:true}).click();await verify("planning-calendar",".cc-console-calendar");
await go("Central",".sg-career-hub","home");
for(const selector of [".sg-fixture",".sg-focus",".sg-hub-indicators",".sg-hub-shortcuts",".sg-directory"]){const pane=await page.locator(selector).boundingBox(),hub=await page.locator("[data-elite=career]").boundingBox();if(!pane||!hub||pane.height<28||pane.x<hub.x-1||pane.y<hub.y-1||pane.y+pane.height>hub.y+hub.height+1||pane.x+pane.width>hub.x+hub.width+1)throw Error("Nexus panel clipped "+selector+" "+JSON.stringify({pane,hub}));}
const action=await page.locator(".sg-fixture .sg-primary").boundingBox(),command=await page.locator(".sg-fixture").boundingBox();if(!action||!command||action.height<28||action.y<command.y||action.y+action.height>command.y+command.height+1)throw Error("Primary action clipped");
const findFunction=async(q,label)=>{
 await page.getByRole("textbox",{name:"Buscar função na central"}).fill(q);
 await page.locator(".sg-directory-grid").getByRole("button",{name:label}).click();
};
await findFunction("personalidade",/Personalidade/);
await verify("personality",".be-people");
await page.getByLabel("Comparar jogadores por").selectOption("leadership");
await page.getByLabel("Buscar jogador ou personalidade").fill("hugo");
await page.locator(".be-people aside button").first().click();
if(!/hugo/i.test(await page.locator(".be-people article").innerText()))throw Error("Perfil incorreto");
await top.getByRole("button",{name:"Central",exact:true}).click();
await findFunction("apresentacao da carreira",/Apresentação da carreira/);
await verify("presentation",".be-theatre");
await page.getByRole("button",{name:/Rever chegada/}).click();
const arrivalReplay=page.getByRole("dialog",{name:"Chegada ao clube"});
await arrivalReplay.getByLabel("Pausar cena").click();
await arrivalReplay.getByLabel("Retomar cena").click();
await arrivalReplay.getByLabel("Encontro com a torcida").click();
await arrivalReplay.getByLabel("Reiniciar cena").click();
await arrivalReplay.getByRole("button",{name:/Pular cena/i}).click();
await page.locator(".be-theatre").waitFor();
await top.getByRole("button",{name:"Central",exact:true}).click();
await page.locator(".sg-directory").waitFor();await page.getByRole("textbox",{name:"Buscar função na central"}).fill("seleções nacionais");await page.locator(".sg-directory-grid").getByRole("button",{name:/Seleções nacionais/}).click();await verify("national-empty",".ccw-national-fit");const nat=page.locator(".ccw-national-fit");for(const selector of [".md26-national-head","nav",".md26-national-body","footer"]){const a=await nat.locator(selector).boundingBox(),b=await nat.boundingBox();if(!a||!b||a.y<b.y-1||a.y+a.height>b.y+b.height+1||a.x<b.x-1||a.x+a.width>b.x+b.width+1)throw Error("National panel cut "+selector+JSON.stringify({a,b}));}await top.getByRole("button",{name:"Central",exact:true}).click();await verify("all-functions",".sg-career-hub");await page.getByRole("textbox",{name:"Buscar função na central"}).fill("logística");await page.locator(".sg-directory-grid").getByRole("button",{name:/Logística/}).click();await page.getByRole("button",{name:"Logística",exact:true}).waitFor();if(await page.getByRole("button",{name:"Logística",exact:true}).getAttribute("aria-pressed")!=="true")throw Error("Direct mechanic navigation failed");await verify("operations-travel",".sg-admin-operations");const ops=page.locator(".sg-admin-operations");const travel=await ops.locator(".sg-ops-grid").evaluate(el=>({root:el.getBoundingClientRect().toJSON(),panes:[...el.children].map(p=>p.getBoundingClientRect().toJSON())}));if(travel.panes.length!==2||travel.panes.some(p=>p.width<travel.root.width*.35||p.bottom>travel.root.bottom+2||p.height<65))throw Error("Operations workspace clipped "+JSON.stringify(travel));for(const [label,heading] of [["Observação","Dossiês de atletas"],["Imprensa e TV","Direitos de transmissão"],["Federações","Inscrição e histórico"]]){await ops.getByRole("button",{name:label,exact:true}).click();await ops.getByRole("heading",{name:heading,exact:true}).waitFor();await verify("operations-"+label.replaceAll(/[^a-zA-Z]/g,""),".sg-admin-operations");}await blueEclipseAccent(".sg-admin-operations nav button[aria-pressed=true]");
await top.getByRole("button",{name:"Central",exact:true}).click();
await page.getByRole("textbox",{name:"Buscar função na central"}).fill("Mercado de treinadores");
await page.locator(".sg-directory-grid").getByRole("button",{name:/Mercado de treinadores/}).click();
await verify("professional-main",".sg-admin-professional");
const professional=page.locator(".sg-admin-professional");
for(const [label,heading] of [["Governança","Conselho e mandato"],["SAF e investidores","Modelo e propostas"],["Eleições","Eleição atual"],["Jurídico","Escritório jurídico"],["Ex-atletas","Segunda carreira dos atletas"],["Reputação","Reputação das ligas"],["Histórico","Histórico profissional"]]){
 await professional.getByRole("button",{name:label,exact:true}).click();await professional.getByRole("heading",{name:heading,exact:true}).waitFor();
 await verify("professional-"+label.replace(/[^a-zA-Z]/g,""),".sg-admin-professional");
}
await top.getByRole("button",{name:"Central",exact:true}).click();
await page.getByRole("textbox",{name:"Buscar função na central"}).fill("Estratégia e legado");
await page.locator(".sg-directory-grid").getByRole("button",{name:/Estratégia e legado/}).click();
await verify("strategy-main",".sg-heritage-strategy");
const strategy=page.locator(".sg-heritage-strategy");
for(const label of ["Relações","Gabinete de crise","DNA do clube","Legado","Simulador"]){await strategy.getByRole("button",{name:label,exact:true}).click();await verify("strategy-"+label.replace(/[^a-zA-Z]/g,""),".sg-heritage-strategy");}
await top.getByRole("button",{name:"Central",exact:true}).click();
await page.getByRole("textbox",{name:"Buscar função na central"}).fill("Departamento médico");await page.locator(".sg-directory-grid").getByRole("button",{name:/Departamento médico/}).click();await page.locator(".cm-office[data-club-view=medico]").waitFor();await page.getByRole("button",{name:"Todas as funções"}).click();await verify("all-functions",".be-directory[data-full=true]");await page.getByRole("textbox",{name:"Buscar função do jogo"}).fill("bolas paradas");await page.locator(".sg-directory-grid").getByRole("button",{name:/Bolas paradas/}).click();await page.getByRole("switch",{name:"Preparação automática"}).waitFor();if(await page.getByRole("switch",{name:"Preparação automática"}).getAttribute("aria-checked")!=="true")throw Error("Routine preparation not delegated by default");await verify("setpieces",".ft-tactics");
await checkTouchPanels(page);
await checkGamePicker(page);
await page.goto(origin+"/",{waitUntil:"domcontentloaded"});await page.locator(".cc86-launch-rail").waitFor();const launcher=await page.locator(".cc86-launch").boundingBox();if(!launcher||Math.abs(launcher.height-height)>2)throw Error("Launcher not fixed");await page.screenshot({path:"/tmp/ccw-layout-screens/launcher-"+width+".png"});
await page.locator(".cc86-launch-rail").getByRole("button",{name:"Configurações",exact:true}).click();
await page.locator("[data-sharingan-screen=settings]").waitFor();
await page.getByRole("group",{name:"Limite de FPS"}).getByRole("button",{name:"120",exact:true}).click();
await page.getByRole("group",{name:"Qualidade gráfica"}).getByRole("button",{name:"Baixa",exact:true}).click();
await page.getByRole("switch",{name:"Contador de FPS"}).click();
const settings=await page.evaluate(()=>JSON.parse(localStorage.getItem("ccw-game-settings-v1")));if(settings.fps!==120||settings.quality!=="low"||!settings.showFps)throw Error("Settings not saved");
await page.locator(".cc86-launch-rail").getByRole("button",{name:"Início",exact:true}).click();await page.locator(".cc86-launch-rail").getByRole("button",{name:"Configurações",exact:true}).click();
await page.locator('[aria-label="Limite de FPS"] button[aria-pressed="true"]').filter({hasText:/^120$/}).waitFor({timeout:3000});
if(await page.getByRole("group",{name:"Qualidade gráfica"}).getByRole("button",{name:"Baixa",exact:true}).getAttribute("aria-pressed")!=="true"||await page.getByRole("switch",{name:"Contador de FPS"}).getAttribute("aria-checked")!=="true")throw Error("Settings not restored completely");
await page.reload({waitUntil:"domcontentloaded"});await page.locator(".cc86-launch-rail").getByRole("button",{name:"Configurações",exact:true}).click();
await page.locator('[aria-label="Limite de FPS"] button[aria-pressed="true"]').filter({hasText:/^120$/}).waitFor({timeout:5000});
if(await page.getByRole("group",{name:"Qualidade gráfica"}).getByRole("button",{name:"Baixa",exact:true}).getAttribute("aria-pressed")!=="true"||await page.getByRole("switch",{name:"Contador de FPS"}).getAttribute("aria-checked")!=="true")throw Error("Settings lost after reload");
await page.screenshot({path:"/tmp/ccw-layout-screens/settings-"+width+".png"});
await page.getByRole("button",{name:"Restaurar padrão",exact:true}).click();
await page.goto(origin+"/career-select",{waitUntil:"domcontentloaded"});await page.locator("[data-sharingan-screen=library] .sg-library-list .sg-scroll").waitFor();const library=await page.locator(".cc86-library").boundingBox();if(!library||Math.abs(library.height-height)>2)throw Error("Library not fixed");const saveList=await page.locator("[data-sharingan-screen=library] .sg-library-list .sg-scroll").boundingBox();const libraryPanel=await page.locator("[data-sharingan-screen=library]").boundingBox();if(!saveList||!libraryPanel||saveList.height<60||saveList.y<libraryPanel.y||saveList.y+saveList.height>libraryPanel.y+libraryPanel.height+2)throw Error("New library list clipped");await page.screenshot({path:"/tmp/ccw-layout-screens/library-"+width+".png"});
console.log("Real bundled career navigation passed "+width+"x"+height);await page.close();
}
// Exercise every national subview with a populated fixture, at compact landscape sizes.
const nationalFixture=readFileSync("/tmp/ccw-browser-career-national.json","utf8");
for(const [width,height] of [[640,360],[768,354],[867,400],[932,430]]){
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/*",route=>route.request().url().startsWith(origin)||route.request().url().startsWith("data:")?route.continue():route.abort());
 await page.addInitScript(snapshot=>{if(!localStorage.getItem("ccw-active-slot:guest")){localStorage.setItem("ccw-active-slot:guest","layout-national");localStorage.setItem("ccw-slot:guest:layout-national",snapshot);}},nationalFixture);
 await page.goto(origin+"/career",{waitUntil:"domcontentloaded"});
 await page.locator(".sg-directory").waitFor({timeout:45000});
 const inside=async(child,parent,label)=>{const a=await page.locator(child).first().boundingBox(),b=await page.locator(parent).first().boundingBox();if(!a||!b||a.width<=0||a.height<=0||a.x<b.x-2||a.y<b.y-2||a.x+a.width>b.x+b.width+2||a.y+a.height>b.y+b.height+2)throw Error(label+" clipped "+JSON.stringify({a,b,width,height}));};
 for(const child of [".sg-fixture",".sg-fixture footer",".sg-directory",".sg-hub-indicators",".sg-focus",".sg-hub-shortcuts"])await inside(child,".sg-career-hub","Dashboard "+child);
 await page.screenshot({path:"/tmp/ccw-layout-screens/dashboard-"+width+"x"+height+".png"});
 for(const [tab,link] of [["Agenda","Abrir calendário"],["Tabela","Todas as competições"]]){
   await page.locator(".be-focus").getByRole("button",{name:tab,exact:true}).click();
   await page.locator(".be-focus").getByRole("button",{name:link,exact:true}).waitFor({state:"attached"});
   await inside(".be-focus nav", ".sg-directory",tab);
 }
 await page.locator(".be-focus").getByRole("button",{name:/Hoje/}).click();
 await page.getByRole("textbox",{name:"Buscar função na central"}).fill("seleções nacionais");
 await page.locator(".sg-directory-grid").getByRole("button",{name:/Seleções nacionais/}).click();
 const nat=page.locator(".ccw-national-fit");await nat.waitFor();
 for(const [label,view] of [["Visão geral","summary"],["Convocação","squad"],["Calendário","calendar"],["Competições","cup"]]){
  await nat.getByRole("button",{name:label,exact:true}).click();
  await page.locator('.ccw-national-fit[data-national-view="'+view+'"]').waitFor();
  for(const child of [".md26-national-head",".ccw-national-fit>nav",".md26-national-body",".ccw-national-fit>footer"])await inside(child,".ccw-national-fit","National "+view+" "+child);
  const body=await nat.locator(".md26-national-body").evaluate(el=>({w:el.clientWidth,sw:el.scrollWidth,h:el.clientHeight,sh:el.scrollHeight,overflow:getComputedStyle(el).overflowY}));
  if(body.sw>body.w+2||body.h<50||body.overflow!=="auto")throw Error("National scrollport "+JSON.stringify({body,view,width,height}));
  if(view==="squad"){await nat.getByRole("textbox",{name:"Buscar convocável"}).fill("");await nat.getByRole("button",{name:"Convocação automática"}).waitFor();await nat.locator(".md26-national-table tbody tr").first().waitFor();const rows=nat.locator(".md26-national-table tbody tr");if(await rows.count()>40)throw Error("National page rendered too many players");const visible=await nat.locator(".md26-national-body").evaluate(el=>{const b=el.getBoundingClientRect();return [...el.querySelectorAll("tbody tr")].filter(r=>{const a=r.getBoundingClientRect();return a.top>=b.top-1&&a.bottom<=b.bottom+1}).length;});if(await rows.count()>=4&&visible<4)throw Error("National squad exposes only "+visible+" rows at "+width+"x"+height);const next=nat.getByRole("button",{name:"Próxima página de convocáveis"});if(await next.isEnabled()){const first=await rows.first().innerText();await next.click();if(await rows.first().innerText()===first)throw Error("National pagination did not move");await nat.getByRole("button",{name:"Página anterior de convocáveis"}).click();if(await rows.first().innerText()!==first)throw Error("National pagination lost the first page");}}
  await page.screenshot({path:"/tmp/ccw-layout-screens/national-"+view+"-"+width+"x"+height+".png"});
 }
 if(errors.length)throw Error("National JS errors "+errors.join("; "));
 console.log("REAL NATIONAL AND DASHBOARD "+width+"x"+height+" all four views passed");await page.close();
}
// Test the real bundled live-match route using the original persisted match format.
const liveFixture=JSON.parse(readFileSync("/tmp/ccw-browser-career-live.json","utf8"));
async function openLiveFixture(width,height,world){
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/*",route=>route.request().url().startsWith(origin)||route.request().url().startsWith("data:")?route.continue():route.abort());
 await page.addInitScript(snapshot=>{
  if(!localStorage.getItem("ccw-active-slot:guest")){
   localStorage.setItem("ccw-active-slot:guest","layout-live");
   localStorage.setItem("ccw-slot:guest:layout-live",JSON.stringify(snapshot.career));
   localStorage.setItem(snapshot.key,JSON.stringify(snapshot.world));
   localStorage.setItem("ccw-game-settings-v1",JSON.stringify({fps:60,quality:"low",effects:false,crowd:false}));
  }
 },{...liveFixture,world});
 await page.goto(origin+"/career",{waitUntil:"domcontentloaded"});
 const match=page.locator(".aether-live");await match.waitFor({timeout:45000});
 const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),liveFixture.key);
 return {page,match,errors,saved};
}
for(const [width,height] of [[640,360],[768,354],[867,400],[932,430]]){
 const {page,match,errors,saved}=await openLiveFixture(width,height,liveFixture.world);
 const snapshot=await saved();
 const discs=match.locator('canvas[data-renderer="button-football"]');await discs.waitFor();await page.waitForFunction(()=>Number(document.querySelector('canvas[data-renderer="button-football"]')?.getAttribute("data-player-count"))>=20);if(await match.locator(".ccw-pixi-host").count())throw Error("Character renderer mounted in button football");
 const check=async(selector,label)=>{
  const box=await page.locator(selector).first().boundingBox();
  if(!box||box.x<-.5||box.y<-.5||box.x+box.width>width+1||box.y+box.height>height+1||box.width<=0||box.height<=0)throw Error(label+" outside viewport "+JSON.stringify({box,width,height}));
  return box;
 };
 await check(".al-header","Match header");await check(".al-pitch","Match pitch");await check(".al-feed-card","Event feed");
 const actions=await check(".al-actions","Thumb controls");if(actions.height<40)throw Error("Live action touch target too small");
 const overflow=await match.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,height:el.clientHeight,scrollHeight:el.scrollHeight}));
 if(overflow.scroll>overflow.width+1||overflow.scrollHeight>overflow.height+1)throw Error("Match root overflow "+JSON.stringify(overflow));
 await page.screenshot({path:"/tmp/ccw-layout-screens/aether-live-"+width+".png"});
 await match.getByRole('button',{name:"Equipe",exact:true}).click();
 await match.locator('.be-on-field button').first().click();
 await match.getByRole('button',{name:"Fechar jogador",exact:true}).click();
 await match.getByRole('button',{name:"Lances",exact:true}).click();
 await match.getByRole("button",{name:"Tática",exact:true}).click();
 await page.getByRole("dialog",{name:"Plano de jogo"}).waitFor();
 await check(".al-sheet","Tactical bottom sheet");await check(".al-sheet>footer","Tactical action");
 await page.getByRole("button",{name:"Ofensiva",exact:true}).click();
 await page.getByRole("button",{name:"Aplicar plano",exact:true}).click();
 await page.getByRole("dialog",{name:"Plano de jogo"}).waitFor({state:"hidden"});
 let now=await saved();if(now.elapsed!==snapshot.elapsed||JSON.stringify(now.score)!==JSON.stringify(snapshot.score)||now.clubs[now.managed].mentality!=="ofensiva")throw Error("Tactical change lost the match state");
 await match.getByRole("button",{name:/Substituir/}).click();
 const sheet=page.getByRole("dialog",{name:"Substituições"});await sheet.waitFor();
 await check(".al-sheet>footer","Substitution action");
 await sheet.locator(".al-sub-grid>section").nth(0).locator("button:not(:disabled)").nth(1).click();
 await sheet.locator(".al-sub-grid>section").nth(1).locator("button:not(:disabled)").first().click();
 await sheet.getByRole("button",{name:"Confirmar substituição"}).click();
 now=await saved();if(now.clubs[now.managed].substitutions!==snapshot.clubs[snapshot.managed].substitutions-1||now.elapsed!==snapshot.elapsed||JSON.stringify(now.stats)!==JSON.stringify(snapshot.stats))throw Error("Substitution reset live state");
 await sheet.getByRole("button",{name:"Fechar painel"}).click();
 await match.getByRole("button",{name:"Estatísticas",exact:true}).click();
 const stat=page.getByRole("dialog",{name:"Estatísticas"});await stat.waitFor();await check(".al-sheet","Statistics bottom sheet");
 await stat.getByRole("button",{name:"Voltar à partida"}).click();
 if(await match.getByRole("button",{name:/^[124]x$/}).count())throw Error("Speed selectors must not exist in a normal watched match");
 const stadium=await check(".al-pitch","Preserved stadium"),feed=await check(".al-feed-card","Side event feed");
 if(stadium.width<=feed.width||stadium.width<width*.55)throw Error("Stadium must dominate landscape match");
 await match.getByRole("button",{name:"Retomar partida",exact:true}).click();
 await page.waitForFunction(({key,elapsed})=>JSON.parse(localStorage.getItem(key)).elapsed>elapsed,{key:liveFixture.key,elapsed:snapshot.elapsed},{timeout:12000});
 await match.getByRole("button",{name:"Pausar partida"}).click();
 await match.getByRole("button",{name:"Retomar partida"}).waitFor();
 now=await saved();if(now.playbackSpeed!==1||now.running)throw Error("Normal playback or pause not persisted");
 if(errors.length)throw Error("Aether Matchday JS error "+errors.join("; "));
 console.log("REAL AETHER MATCHDAY "+width+"x"+height+" landscape stadium, tactics, substitution, stats and normal pace passed");
 await page.close();
}
for(const [width,height] of [[640,360],[768,354],[867,400],[932,430]]){
 const {page,match,errors,saved}=await openLiveFixture(width,height,{
   ...liveFixture.world,minute:45,elapsed:810,half:2,halftimeReviewed:false,running:false
 });
 const dialog=page.getByRole("dialog",{name:"Intervalo"});
 await dialog.waitFor({timeout:6000});
 const halfBtn=name=>dialog.getByRole("button",{name,exact:true});
 const expectPanel=async view=>{
  const panel=dialog.locator('[data-command-view="'+view+'"]');await panel.waitFor({timeout:4500});
  await page.evaluate(()=>document.fonts.ready);
  const clipped=await dialog.locator('.cc-command-actions>button').evaluateAll(buttons=>buttons.filter(b=>{
   const r=b.getBoundingClientRect();return r.top<0||r.bottom>innerHeight+1||r.left<0||r.right>innerWidth+1||r.height<32;
  }).map(b=>b.textContent));
  if(clipped.length)throw Error("Ação cortada no intervalo "+clipped);
  await checkSelectText(page,"intervalo "+view);
  await page.screenshot({path:"/tmp/ccw-layout-screens/half-"+view+"-"+width+".png"});
 };
 await expectPanel("advice");
 await halfBtn("Estatísticas").click();await expectPanel("stats");
 await halfBtn("Jogadores e notas").click();await expectPanel("ratings");
 await halfBtn("Ajustar time").click();await expectPanel("lineup");
 const field=dialog.locator(".te-field"), markers=field.locator(".te-player");
 const inside=await field.evaluate(el=>{
  const bounds=el.getBoundingClientRect();
  return [...el.querySelectorAll(".te-player")].filter(p=>{
   const r=p.getBoundingClientRect();
   return r.top>=bounds.top-2&&r.bottom<=bounds.bottom+2&&r.left>=bounds.left-2&&r.right<=bounds.right+2;
  }).length;
 });
 if(inside!==11)throw Error("Escalação cortada no intervalo "+inside+"/11 em "+width);
 const starter=await markers.first().getAttribute("data-player-id");
 const side=liveFixture.world.clubs.home.starters.some(p=>p.id===starter)?"home":"away";
 await markers.first().click();
 await dialog.locator(".te-reserve:enabled").first().click();
 await page.waitForFunction(({key,id,side})=>!JSON.parse(localStorage.getItem(key)).clubs[side].starters.some(p=>p.id===id),{key:liveFixture.key,id:starter,side},{timeout:5000});
 await halfBtn("Táticas").click();await expectPanel("plan");
 await halfBtn("Cancelar").click();await halfBtn("Funções").click();await expectPanel("individual");await halfBtn("Cancelar").click();
 await halfBtn("Voltar ao intervalo").click();await halfBtn("Relatório").click();
 await halfBtn("Continuar partida").click();
 await page.waitForFunction(key=>{const w=JSON.parse(localStorage.getItem(key));return w.halftimeReviewed&&w.half===2&&w.elapsed>810},liveFixture.key,{timeout:8500});
 await match.getByRole("button",{name:"Pausar partida",exact:true}).click();
 const afterHalf=await saved();
 if(afterHalf.clubs[side].starters.some(p=>p.id===starter))throw Error("Troca perdida no segundo tempo");
 if(afterHalf.half!==2||errors.length)throw Error("Erro após intervalo "+errors.join(" "));
 console.log("INTERVALO "+width+"x"+height+" retomado com sucesso");
 await page.close();
}
}finally{await browser.close();await new Promise(r=>server.close(r));}
