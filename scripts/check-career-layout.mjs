import {readFileSync,readdirSync,mkdirSync} from "node:fs";
import {resolve} from "node:path";
import {createRequire} from "node:module";
const require=createRequire("/tmp/ccw-layout-test/package.json");
const {chromium}=require("playwright");
const dir=resolve("native/www/assets");
const files=readdirSync(dir).filter(p=>p.endsWith(".css"));
if(!files.length)throw new Error("No Android bundle CSS");
const css=files.map(p=>readFileSync(resolve(dir,p),"utf8"));
const markup=`<div class="g-app g-shell reboot-career cc-premium cc-mobile-game cc-console cc-fc-shell"><header class="reboot-career-top"><div class="cc-premium-identity"><div class="reboot-club-name"><b>Corinthians</b></div></div><button class="reboot-exit">Sair</button></header><div class="cc-fc-workspace" style="display:flex;flex-direction:column;width:100%;height:100%;min-width:0;min-height:0;overflow:hidden"><nav class="cc-fc-nav"><button aria-current="page">Central</button><button>Notícias</button><button>Elenco</button><button>Transferências</button><button>Base</button><button>Temporada</button><button>Clube</button></nav><div class="cc-fc-stage" style="flex:1 1 0%;width:100%;min-width:0;min-height:0;height:auto;overflow:hidden;display:flex;flex-direction:column"><main class="cc-fc-content" style="width:100%;max-width:none;flex:1 1 0%;min-width:0;min-height:0;height:auto;overflow:hidden"><div class="cc-fc-hub"><section class="cc-fc-task-pane"><header><h2>Central</h2></header><div class="cc-fc-tasks"><button>Objetivos do técnico</button></div></section><div class="cc-fc-center"><section class="reboot-matchday"><div class="reboot-matchday-top">PRÓXIMA PARTIDA</div><div class="reboot-matchday-teams"><b>Corinthians</b><strong>VS</strong><b>Santos</b></div><div class="reboot-matchday-actions"><button>Jogar partida</button><button>Simular</button></div></section></div><aside class="cc-fc-side"><div class="cc-fc-team-card">MEU CLUBE</div><div class="cc-fc-news-card">NOTÍCIAS</div></aside><nav class="cc-fc-shortcuts"><button>Escalação</button><button>Tática</button><button>Treino</button><button>Análise</button><button>Calendário</button></nav></div></main></div><footer class="cc-fc-footer"><button>Central</button><button>Todas as funções</button><div class="cc-fc-footer-spacer"></div><button>Próxima partida</button></footer></div></div>`;
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
mkdirSync("/tmp/ccw-layout-screens",{recursive:true});
try{
for(const [width,height] of [[768,354],[867,400],[640,360],[1280,720],[390,844]]){
 for(const reverse of [false,true]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  await page.setContent("<!doctype html><meta name='viewport' content='width=device-width,initial-scale=1'><style>"+(reverse?[...css].reverse():css).join("\n")+"</style><body style='margin:0'>"+markup+"</body>");
  const boxes=await page.evaluate(()=>Object.fromEntries([".cc-fc-shell",".cc-fc-workspace",".cc-fc-stage",".cc-fc-content",".cc-fc-nav",".cc-fc-footer",".cc-fc-hub",".cc-fc-center",".reboot-matchday-actions"].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [s,{x:r.x,y:r.y,w:r.width,h:r.height,b:r.bottom}]})));
  console.log(width,height,reverse?"reverse":"normal",JSON.stringify(boxes));
  const shell=boxes[".cc-fc-shell"];
  for(const key of [".cc-fc-workspace",".cc-fc-stage",".cc-fc-nav",".cc-fc-footer",".cc-fc-content",".cc-fc-hub"]){
   if(boxes[key].w<shell.w*.90)throw new Error(key+" collapsed horizontally at "+width+"x"+height);
   if(boxes[key].b>height+2||boxes[key].y<0)throw new Error(key+" outside viewport");
  }
  if(boxes[".cc-fc-hub"].h<height*.40||boxes[".cc-fc-center"].w<Math.min(160,width*.30)||boxes[".reboot-matchday-actions"].h<26)throw new Error("Hub or match action collapsed");
  await page.screenshot({path:"/tmp/ccw-layout-screens/"+width+"x"+height+"-"+reverse+".png"});
  await page.close();
 }
}
}finally{await browser.close()}
