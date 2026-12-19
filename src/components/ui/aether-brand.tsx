/** The cut in the orbit stays visible even on the smallest landscape header. */
export function AetherMark({size=38}:{size?:number}){
 return <svg className="aether-mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
   <path fill="#67ceff" d="M56 17A26 26 0 1 0 56 47L44 40A15 15 0 1 1 44 24Z"/>
   <path fill="#f3f8ff" d="M59 25a17 17 0 1 0 0 14l-9-4a7.5 7.5 0 1 1 0-6Z"/>
   <path fill="#fff" d="M46 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/>
 </svg>;
}
