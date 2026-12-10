/** Platform services are installed by the Android entry point. Web keeps a safe in-app fallback. */
type PlatformServices={confirm:(title:string,message:string)=>Promise<boolean>;prompt:(title:string,message:string,value:string)=>Promise<string|null>;openExternal:(url:string)=>Promise<void>};
let native:PlatformServices|undefined;
export function installPlatformServices(services:PlatformServices){native=services;}
export function isAndroidApp(){return import.meta.env.MODE==="android"||!!native;}
export function safeExternalUrl(raw:string){try{const u=new URL(raw);return u.protocol==="https:"&&!u.username&&!u.password?u.href:null;}catch{return null;}}
function inAppDialog(title:string,message:string,value?:string):Promise<boolean|string|null>{
 return new Promise(resolve=>{
  const dialog=document.createElement("dialog");dialog.className="ccw-native-dialog";
  const heading=document.createElement("h2");heading.textContent=title;
  const text=document.createElement("p");text.textContent=message;
  const form=document.createElement("form");form.method="dialog";
  let input:HTMLInputElement|undefined;
  if(value!==undefined){input=document.createElement("input");input.value=value;input.setAttribute("aria-label",message);input.inputMode="numeric";form.append(input);}
  const cancel=document.createElement("button");cancel.type="button";cancel.textContent="Cancelar";
  const accept=document.createElement("button");accept.type="submit";accept.textContent="Confirmar";
  const buttons=document.createElement("div");buttons.append(cancel,accept);form.append(buttons);dialog.append(heading,text,form);document.body.append(dialog);
  let done=false;const finish=(result:boolean|string|null)=>{if(done)return;done=true;dialog.remove();resolve(result);};
  cancel.onclick=()=>finish(value===undefined?false:null);
  dialog.addEventListener("cancel",e=>{e.preventDefault();finish(value===undefined?false:null);});
  form.onsubmit=e=>{e.preventDefault();finish(input?input.value:true);};
  try{dialog.showModal();input?.focus();}catch{finish(value===undefined?false:null);}
 });
}
export async function confirmAction(message:string,title="Confirmar decisão"){return native?native.confirm(title,message):(await inAppDialog(title,message))===true;}
export async function promptValue(message:string,value:string,title="Negociação"){return native?native.prompt(title,message,value):await inAppDialog(title,message,value) as string|null;}
export async function openExternal(raw:string){const url=safeExternalUrl(raw);if(!url)throw Error("Endereço externo inválido.");if(native){await native.openExternal(url);return;}window.open(url,"_blank","noopener,noreferrer");}
export function handleExternalLink(e:{preventDefault:()=>void},url:string){if(!isAndroidApp())return;e.preventDefault();void openExternal(url).catch(()=>{ /* keep the game open if the system browser is unavailable */ });}
