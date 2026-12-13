// Only public, source-backed identifications. Condition, valuations and ownership
// in the career are independent game data, not statements about real property.
export type FacilityReference={training?:string;academy?:string;surface?:"natural"|"synthetic"|"hybrid";sources:string[]};
export const FACILITY_REFERENCES:Record<string,FacilityReference>={
 corinthians:{training:"CT Dr. Joaquim Grava",academy:"CT da base / Parque São Jorge",surface:"hybrid",sources:["https://agencia.corinthians.com.br/?page=10","https://ge.globo.com/futebol/times/corinthians/noticia/2025/11/27/corinthians-faz-limpa-nas-categorias-de-base-e-dispensa-garotos-do-sub-12-e-sub-13.ghtml","https://www.neoquimicaarena.com.br/noticias/neo-quimica-arena-informa-qualidade-do-gramado"]},
 flamengo:{training:"CT George Helal — Ninho do Urubu",academy:"Instalações da base no CT George Helal",sources:["https://www.flamengo.com.br/noticias/futebol/elenco-profissional-do-flamengo-inicia-2026-com-bateria-de-avaliacoes-no-ct-george-helal","https://www.flamengo.com.br/noticias/futebol/dirigentes-de-flamengo-e-boca-juniors-se-encontram-no-ct-george-helal"]},
 palmeiras:{training:"Academia de Futebol",academy:"Academia de Futebol 2",surface:"synthetic",sources:["https://www.palmeiras.com.br/academia-de-futebol-2/","https://www.palmeiras.com.br/noticias/instalacao-do-gramado-sintetico-na-academia-de-futebol-e-finalizada/"]}
};
export const facilityReference=(id:string)=>FACILITY_REFERENCES[id];
