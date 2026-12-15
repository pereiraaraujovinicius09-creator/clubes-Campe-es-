export type MatchReportSide = {
  shots:number; target:number; xg:number; formation?:string;
  saves?:number; possession?:number; passes?:number; completedPasses?:number;
  fouls?:number; corners?:number; offsides?:number; yellows?:number; reds?:number;
  rating?:number; expected?:number;
};
export type MatchReport = {
  clip?:import("./historic-replay").HistoricalClip;
  version:1; mode:"quick"|"live"; home:MatchReportSide; away:MatchReportSide;
  shots?:{side:"home"|"away";minute:number;xg:number;outcome:"goal"|"saved"|"miss";distance?:number;angle?:number}[];
};
export function reportRows(report:MatchReport): {label:string;home:string;away:string}[]{
 const rows:{label:string;home:string;away:string}[]=[];
 const add=(label:string,key:keyof MatchReportSide,digits=0,suffix="")=>{
   const h=report.home[key],a=report.away[key];
   if(h==null||a==null)return;
   const format=(v:string|number)=>typeof v==="number"?v.toFixed(digits)+suffix:v;
   rows.push({label,home:format(h),away:format(a)});
 };
 add("Formação","formation");add("Força inicial","rating",1);add("Expectativa pré-jogo","expected",2);
 add("Posse","possession",0,"%");add("Finalizações","shots");add("No alvo","target");add("xG","xg",2);
 add("Defesas","saves");add("Passes","passes");add("Passes certos","completedPasses");add("Faltas","fouls");add("Escanteios","corners");add("Impedimentos","offsides");add("Amarelos","yellows");add("Vermelhos","reds");
 return rows;
}
