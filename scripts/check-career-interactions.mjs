import {readFileSync,statSync,mkdirSync} from "node:fs";
import {resolve,extname,sep} from "node:path";
import {createServer} from "node:http";
import {createRequire} from "node:module";
const require=createRequire("/tmp/ccw-layout-test/package.json");
const {chromium}=require("playwright");
const root=resolve("native/www"),career=readFileSync("/tmp/ccw-browser-career.json","utf8");
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".jpg":"image/jpeg",".svg":"image/svg+xml",".zip":"application/zip",".woff2":"font/woff2"};
const server=createServer((req,res)=>{try{let p=resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(p!==root&&!p.startsWith(root+sep)){res.writeHead(403).end();return;}try{if(!statSync(p).isFile())p=resolve(root,"index.html");}catch{if(extname(p)){res.writeHead(404).end();return;}p=resolve(root,"index.html");}res.writeHead(200,{"Content-Type":mime[extname(p)]??"application/octet-stream"});res.end(readFileSync(p));}catch{res.writeHead(500).end();}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+server.address().port;
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
mkdirSync("/tmp/ccw-layout-screens",{recursive:true});
try{
const page=await browser.newPage({viewport:{width:867,height:400},deviceScaleFactor:1,isMobile:true,hasTouch:true});
const errors=[];page.on("pageerror",e=>errors.push(e.message));
await page.route("**/*",route=>route.request().url().startsWith(origin)||route.request().url().startsWith("data:")?route.continue():route.abort());
await page.addInitScript(snapshot=>{if(!localStorage.getItem("ccw-active-slot:guest")){localStorage.setItem("ccw-active-slot:guest","layout-smoke");localStorage.setItem("ccw-slot:guest:layout-smoke",snapshot);}},career);
await page.goto(origin+"/career",{waitUntil:"domcontentloaded"});await page.locator(".cc-fc-hub").waitFor({timeout:45000});
// A fresh save intentionally opens the manager introduction. Exercise the
// actual dismissal control; do not hide the overlay or force clicks through it.
const intro=page.getByRole("dialog",{name:"Apresentação do novo técnico"});
await intro.waitFor({state:"visible",timeout:15000});
await intro.getByRole("button",{name:/PULAR COLETIVA/}).click();
await intro.waitFor({state:"hidden",timeout:15000});
const top=page.locator(".cc-fc-nav");
async function verify(label,selector){const node=page.locator(selector).first();await node.waitFor({state:"visible",timeout:15000});const box=await node.boundingBox(),stage=await page.locator(".cc-fc-stage").boundingBox();if(!box||!stage||box.width<stage.width*.75||box.height<60||box.x<0||box.y<0||box.y+box.height>400+2)throw Error(label+" invalid department viewport "+JSON.stringify({box,stage}));if(errors.length)throw Error(label+" JS error "+errors.join("; "));console.log("REAL UI",label,JSON.stringify(box));await page.screenshot({path:"/tmp/ccw-layout-screens/actual-"+label+".png"});}
async function go(label,selector,name){await top.getByRole("button",{name:label,exact:true}).click();await verify(name??label,selector);}
await go("Notícias",".cc-press-room","news");
await page.locator(".cc-press-filters").getByRole("button",{name:"Resultados",exact:true}).click();
await go("Elenco",".cc-fc-department-hub","squad-hub");
await page.locator(".cc-fc-department-grid").getByRole("button",{name:/Elenco/}).first().click();await verify("squad",".fo-squad");
await page.locator(".fo-tabs").getByRole("tab",{name:"Atributos"}).click();
await page.locator(".fo-department-nav").getByRole("tab",{name:"Escalação",exact:true}).click();await verify("lineup",".fo-squad");
await page.locator(".fo-department-nav").getByRole("tab",{name:"Condição",exact:true}).click();await verify("fitness",".fo-squad");
await page.locator(".fo-department-nav").getByRole("tab",{name:"Treino",exact:true}).click();await verify("training",".ft-training");
await page.locator(".fo-department-nav").getByRole("tab",{name:"Tática",exact:true}).click();await verify("tactics",".ft-tactics");
await page.locator(".fo-department-nav").getByRole("tab",{name:"Comissão",exact:true}).click();await verify("staff",".fo-staff");
await go("Transferências",".mx-office","market");
await page.locator(".mx-command-grid").getByRole("button",{name:/Encontrar reforços/}).click();await verify("market-search",".mx-office");
await page.getByRole("textbox",{name:"Buscar jogador no mercado"}).fill("teste");
await go("Base",".ao-office","academy");
await page.locator(".ao-nav button").nth(1).click();await verify("academy-roster",".ao-office");
await go("Temporada",".cc-fc-department-hub","season");
await page.locator(".cc-fc-department-grid").getByRole("button",{name:/Calendário/}).first().click();await verify("calendar",".cc-console-calendar");
await page.locator(".cc-simple-tabs").getByRole("button",{name:"Competições"}).click();await verify("competitions",".lo-office");
await go("Clube",".cm-office","club");
for(const [label,name] of [["Finanças","finance"],["Dívidas","debt"],["Estádio","stadium"]]){await page.locator(".cm-nav").getByRole("button",{name:label,exact:true}).click();await verify(name,".cm-office");}
await go("Central",".cc-fc-hub","home");
console.log("Real bundled career navigation passed");
}finally{await browser.close();await new Promise(r=>server.close(r));}
