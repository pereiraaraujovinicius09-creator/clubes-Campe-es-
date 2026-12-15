// Names identify real supporters' groups, not affiliations or endorsements.
// "reference" means one documented representative group, not a verified largest-by-members ranking.
import type {Club} from "./clubs";
export type SupportersProfile={name:string;source?:string;kind:"reference"|"datapack"|"generic";intensity:number;special:boolean};
const src={
 br:"https://ludopedio.org.br/arquibancada/8-questoes-para-pensar-as-torcidas-organizadas-de-futebol/",
 list:"https://en.wikipedia.org/wiki/Torcida_organizada",
 regional:"https://trivela.com.br/brasil/estudo-aliancas-torcidas-futebol-brasileiro/",
 sp:"https://organizadasbrasil.com/torcidas-organizadas-sao-paulo",
 fsa:"https://thefsa.org.uk/about/affiliates-and-associates/",
 arg:"https://www.mundoultras.com/paises/argentina"
};
type Row=[string,string,string,number];
const rows:Row[]=[
 ["corinthians|sport club corinthians paulista|corinthians paulista|sc corinthians paulista","Gaviões da Fiel","https://gavioes.com.br/quem-somos.php",1],
 ["atletico-mg|atletico mineiro|clube atletico mineiro","Galoucura",src.br,.87],
 ["bahia|esporte clube bahia","Bamor",src.list,.83],
 ["botafogo|botafogo fr|botafogo de futebol e regatas|botafogo rj","Fúria Jovem do Botafogo",src.list,.78],
 ["chapecoense|associacao chapecoense de futebol|chapecoense af","Barra da Chape","https://barrabrava.net/chapecoense/barra-da-chape/historia/",.74],
 ["coritiba|coritiba foot ball club","Império Alviverde",src.list,.78],
 ["cruzeiro|cruzeiro esporte clube","Máfia Azul",src.list,.86],
 ["flamengo|clube de regatas do flamengo|cr flamengo","Raça Rubro-Negra",src.br,.9],
 ["fluminense|fluminense football club|fluminense rj","Young Flu",src.list,.8],
 ["gremio|gremio foot-ball porto alegrense|gremio porto alegre","Geral do Grêmio","https://placar.com.br/copa-do-brasil/dpa-semifinal-da-copa-do-brasil-reune-torcidas-aliadas/",.88],
 ["internacional|sport club internacional|internacional porto alegre|internacional rs","Camisa 12","https://www.academia.edu/6448224/Viol%C3%AAncia_no_futebol_brasileiro",.83],
 ["mirassol|mirassol futebol clube","Jovem Fúria do Leão",src.sp,.58],
 ["palmeiras|sociedade esportiva palmeiras|se palmeiras","Mancha Alviverde",src.br,.87],
 ["bragantino|rb bragantino|red bull bragantino|clube atletico bragantino","Império Jovem Bragantino",src.sp,.6],
 ["remo|clube do remo","Remoçada","https://lite.apex-football.com/pt-BR/news/2c143590261202pt_br",.81],
 ["santos|santos fc|santos futebol clube","Torcida Jovem do Santos",src.list,.82],
 ["sao-paulo|sao paulo fc|sao paulo futebol clube","Independente",src.br,.87],
 ["vasco|vasco da gama|cr vasco da gama|club de regatas vasco da gama","Força Jovem",src.list,.86],
 ["vitoria|esporte clube vitoria|vitoria ba","Os Imbatíveis",src.list,.78],
 ["athletico-pr|athletico paranaense|clube athletico paranaense|atletico paranaense","Os Fanáticos",src.list,.79],
 ["ceara|ceara sporting club|ceara sc","Cearamor",src.regional,.8],
 ["fortaleza|fortaleza esporte clube|fortaleza ec","Leões da TUF",src.regional,.83],
 ["sport|sport recife|sport club do recife","Torcida Jovem do Leão",src.regional,.82],
 ["nautico|clube nautico capibaribe","Jovem Fanáutico",src.regional,.72],
 ["santa cruz|santa cruz futebol clube|santa cruz pe","Inferno Coral",src.list,.81],
 ["paysandu|paysandu sport club","Torcida Bicolor", "https://dol-portal.dol.com.br/esporte/paysandu/945426/paysandu-x-santa-cruz-o-contexto-por-tras-da-seguranca",.78],
 ["goias|goias esporte clube","Força Jovem Goiás",src.regional,.72],
 ["avai|avai futebol clube","Mancha Azul",src.regional,.67],
 ["juventude|esporte clube juventude","Mancha Verde","https://www.juventude.com.br/pagina/torcida",.69],
 ["guarani|guarani futebol clube|guarani campinas","Fúria Independente",src.regional,.7],
 ["america-rn|america de natal|america futebol clube rn","Máfia Vermelha",src.regional,.65],
 ["abc|abc futebol clube|abc natal","Garra Alvinegra",src.list,.65],
 ["campinense|campinense clube","Facção Jovem",src.regional,.65],
 ["parana clube|parana","Fúria Independente",src.regional,.67],
 ["asa de arapiraca|agremiacao sportiva arapiraquense","Mancha Negra","https://placar.com.br/copa-do-brasil/dpa-semifinal-da-copa-do-brasil-reune-torcidas-aliadas/",.6],
 ["atletico-go|atletico goianiense|atletico clube goianiense","Dragões Atleticanos","https://organizadasbrasil.com/",.67],
 ["crb|clube de regatas brasil","Comando Alvi-Rubro","https://www.lance.com.br/fora-de-campo/mapa-da-guerra-como-se-formam-as-aliancas-entre-torcidas-organizadas-no-brasil.html",.66],
 ["liverpool|liverpool fc|liverpool football club","Spirit of Shankly",src.fsa,.85],
 ["manchester united|manchester united fc|man utd","Manchester United Supporters’ Trust",src.fsa,.8],
 ["manchester city|manchester city fc|man city","1894 Group","https://thefsa.org.uk/news/fan-groups-across-continent-unite-to-condemn-super-league/",.77],
 ["arsenal|arsenal fc|arsenal london","Arsenal Supporters’ Trust",src.fsa,.76],
 ["chelsea|chelsea fc","Chelsea Supporters’ Trust",src.fsa,.75],
 ["tottenham|tottenham hotspur|tottenham hotspur fc","Tottenham Hotspur Supporters’ Trust",src.fsa,.78],
 ["newcastle united|newcastle|newcastle united fc","Newcastle United Supporters’ Trust",src.fsa,.83],
 ["everton|everton fc","Everton Fans Forum",src.fsa,.75],
 ["west ham|west ham united","West Ham United Supporters’ Club",src.fsa,.76],
 ["real madrid|real madrid cf|real madrid club de futbol","Grada Fans RMCF","https://fansrmcf.es/que-es-la-grada-fans-rmcf/",.83],
 ["borussia dortmund|bvb|borussia dortmund 09","Südtribüne Dortmund","https://thefsa.org.uk/news/fan-groups-across-continent-unite-to-condemn-super-league/",.91],
 ["borussia monchengladbach|borussia mgladbach","Nordkurve Mönchengladbach","https://thefsa.org.uk/news/fan-groups-across-continent-unite-to-condemn-super-league/",.76],
 ["schalke 04|fc schalke 04","Ultras Gelsenkirchen","https://thefsa.org.uk/news/fan-groups-across-continent-unite-to-condemn-super-league/",.79],
 ["fc kopenhagen|fc kobenhavn|fc copenhagen","FCK Fan Club","https://thefsa.org.uk/news/fan-groups-across-continent-unite-to-condemn-super-league/",.73],
 ["boca juniors|ca boca juniors|club atletico boca juniors","La 12",src.arg,.9],
 ["river plate|ca river plate|club atletico river plate","Los Borrachos del Tablón",src.arg,.88],
 ["san lorenzo|san lorenzo de almagro","La Butteler",src.arg,.78],
 ["velez sarsfield|club atletico velez sarsfield","La Pandilla de Liniers",src.arg,.72],
 ["rosario central|club atletico rosario central","Los Guerreros",src.arg,.78],
 ["newells old boys|newell's old boys","La Hinchada Más Popular",src.arg,.76],
 ["sevilla|sevilla fc","Biris Norte","https://www.mundoultras.com/grupos",.79],
 ["lyon|olympique lyonnais","Bad Gones","https://www.mundoultras.com/grupos",.76],
 ["nantes|fc nantes","Brigade Loire","https://www.mundoultras.com/grupos",.75],
];
const norm=(v:string)=>v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const aliases=new Map<string,SupportersProfile>();
for(const [keys,name,source,intensity] of rows){for(const key of keys.split("|"))aliases.set(norm(key),{name,source,intensity,kind:"reference",special:name==="Gaviões da Fiel"});}
export const SUPPORTERS_CATALOG_COUNT=rows.length;
export function supportersFor(club:Pick<Club,"id"|"name"|"capacity"|"supporterGroup">):SupportersProfile{
 const known=aliases.get(norm(club.id))??aliases.get(norm(club.name));
 if(known?.special)return known;
 if(club.supporterGroup?.trim())return {name:club.supporterGroup.trim().slice(0,100),kind:"datapack",intensity:known?.intensity??.65,special:false};
 return known??{name:"Torcida do "+club.name,kind:"generic",intensity:Math.max(.42,Math.min(.78,.42+club.capacity/150000)),special:false};
}
export function crowdIntensity(profile:SupportersProfile,home:number,away:number,minute:number,momentum=0){
 const deficit=Math.max(0,away-home);
 return Math.max(.24,Math.min(1,profile.intensity+(home>away?.05:0)-(profile.special?.025:.09)*deficit+(minute>=80?.04:0)+momentum/1000));
}


/** Fictional fan priorities for the career universe; not a classification of real fan groups. */
export const SUPPORTER_IDENTITY_LABELS={results:"Resultados",academy:"Valorização da base",loyalty:"Continuidade do projeto",attack:"Futebol ofensivo"} as const;
export type SupporterIdentity=keyof typeof SUPPORTER_IDENTITY_LABELS;
export function supporterIdentity(clubId:string):SupporterIdentity{
 let hash=2166136261;for(const ch of clubId)hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0;
 const profiles:SupporterIdentity[]=["results","academy","loyalty","attack"];
 return profiles[hash%profiles.length]!;
}
export function supporterReaction(identity:SupporterIdentity,my:number,opp:number,youthMinutes:number){
 switch(identity){
 case "results":return my>opp?1:my<opp?-1:0;
 case "academy":return youthMinutes>=90?2:youthMinutes>=45?1:0;
 case "loyalty":return my<opp?1:0;
 case "attack":return my>=3?2:my===0?-1:0;
 }
}
/** Small attendance adjustment for repeated current-season encounters.
 * No history copying, full-world standings, or additional daily tick. */
export function encounterInterest(c:import("./career").CareerV2,fixture?:import("./career").Fixture){
 if(!fixture||fixture.home!==c.clubId||fixture.venueOverride?.neutral)return 0;
 const opponent=fixture.away,seen=new Set<string>();let games=0,decisive=0;
 const scan=(fixtures:import("./career").Fixture[])=>{for(const f of fixtures){
  if(f.hg==null||f.ag==null||f.date>c.date||!((f.home===c.clubId&&f.away===opponent)||(f.away===c.clubId&&f.home===opponent)))continue;
  const key=JSON.stringify([f.date,f.home,f.away,f.competitionId??f.division??f.competition??"",f.round]);
  if(seen.has(key))continue;seen.add(key);games++;if(f.competition==="cup"&&/quartas|semi|final/i.test(f.formatPhase??""))decisive++;
 }};
 scan(c.fixtures);scan(c.seasonState?.cup??[]);for(const rows of Object.values(c.seasonState?.competitionFixtures??{}))scan(rows);
 return games>=2?Math.min(.06,(games-1)*.012+decisive*.012):0;
}
