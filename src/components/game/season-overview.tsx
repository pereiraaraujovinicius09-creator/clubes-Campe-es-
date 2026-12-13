import {StudioSeason} from "@/components/aether/studio-departments";
import {NexusStat,NexusSection} from "@/components/ui/nexus-department";
import {CalendarDays,Trophy,ChevronRight,TrendingUp,Play} from "lucide-react";
import {allFixtures,careerClub,seasonTable,leaders} from "@/lib/game/seasons";
import {nextFixture,type CareerV2} from "@/lib/game/career";
import {Crest} from "./onboarding";
const date=(s:string)=>s.slice(0,10).split("-").reverse().join("/");
export function SeasonOverview({career:c,onOpen}:{career:CareerV2;onOpen:(t:"calendario"|"tabela"|"inicio"|"desempenho")=>void}){
 const own=allFixtures(c).filter(f=>f.home!=="BYE"&&f.away!=="BYE"&&(f.home===c.clubId||f.away===c.clubId)).sort((a,b)=>a.date.localeCompare(b.date)),played=own.filter(f=>f.hg!=null&&f.ag!=null),future=own.filter(f=>f.hg==null&&f.ag==null).slice(0,6),next=nextFixture(c),table=seasonTable(c),rank=table.findIndex(r=>r.clubId===c.clubId),row=table[rank];
 const opponent=(f:typeof own[number])=>careerClub(c,f.home===c.clubId?f.away:f.home);
 const recent=played.slice(-5).map(f=>{const my=f.home===c.clubId?f.hg!:f.ag!,other=f.home===c.clubId?f.ag!:f.hg!;return my>other?"V":my===other?"E":"D"});
 const wins=recent.filter(x=>x==="V").length;
 return <StudioSeason season={c.season} date={date(c.date)} position={rank>=0&&row?.p?rank+1:0} points={row?.pts??0} played={played.length} scheduled={own.length} recent={recent} fixtures={future.map((f,i)=>({id:f.id??f.date+f.home+f.away+f.round+i,date:date(f.date).slice(0,5),crest:<Crest club={opponent(f)} size={26}/>,name:opponent(f).name,competition:f.competitionName??"Competição",venue:f.home===c.clubId?"CASA":"FORA"}))} onOpen={onOpen}/>;
}
