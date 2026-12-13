// One destination for every career feature. Shared by navigation and the menu.
export const CAREER_GROUPS=[
 {title:"Futebol",description:"Prepare o time para competir",items:[{id:"elenco",label:"Jogadores",detail:"Elenco, atributos e contratos"},{id:"escalacao",label:"Escalação",detail:"Titulares e banco"},{id:"tatica",label:"Tática",detail:"Formações e instruções"},{id:"treino",label:"Treinamento",detail:"Evolução e recuperação"},{id:"equipe",label:"Comissão técnica",detail:"Profissionais e assistência"},{id:"desempenho",label:"Desempenho",detail:"Análise, vestiário e capitão"},{id:"base",label:"Categorias de base",detail:"Atletas, torneios e promoção"}]},
 {title:"Competições",description:"Acompanhe a temporada",items:[{id:"selecoes",label:"Seleções nacionais",detail:"Convocações, calendário e torneios internacionais"},{id:"calendario",label:"Calendário",detail:"Agenda e simulação por data"},{id:"tabela",label:"Competições",detail:"Classificações, fases e estatísticas"}]},
 {title:"Diretoria",description:"Cuide do futuro do clube",items:[{id:"projeto",label:"Projeto do técnico",detail:"Objetivos, decisões e reputação"},{id:"planejamento",label:"Planejamento",detail:"Contratos, olheiros e projeções"},{id:"operacoes",label:"Operações esportivas",detail:"Logística, imprensa, inscrições, integridade e preparação"},{id:"mercado",label:"Mercado",detail:"Transferências e negociações"},{id:"clube",label:"Clube",detail:"Diretoria, patrocínios e dívidas"},{id:"financas",label:"Finanças",detail:"Caixa, orçamento e dívidas"},{id:"estadio",label:"Estádio",detail:"Ingressos e infraestrutura"}]},
 {title:"Carreira",description:"Seu histórico e recompensas",items:[{id:"manager",label:"Perfil do técnico",detail:"Identidade e histórico"},{id:"noticias",label:"Notícias",detail:"Acontecimentos do clube"},{id:"bux",label:"Central Bux",detail:"Itens e metas diárias"}]}
] as const;
export type MenuDestination=typeof CAREER_GROUPS[number]["items"][number]["id"];
export const PRIMARY_CAREER_TABS=["inicio","elenco","mercado","calendario","menu"] as const;
export function activeCareerSection(tab:string){
 if(tab==="inicio")return "inicio";
 if(["plantel","elenco","escalacao","condicao","tatica","treino","equipe","base"].includes(tab))return "elenco";
 if(tab==="mercado")return "mercado";
 if(["calendario","tabela","temporada"].includes(tab))return "calendario";
 return "menu";
}

// The console hub has seven persistent destinations. Legacy navigation is
// retained for old routes; this mapping is only used by the new presentation.
export const CONSOLE_HUB_TABS=[
 {id:"inicio",label:"Central"},{id:"noticias",label:"Notícias"},{id:"plantel",label:"Elenco"},
 {id:"mercado",label:"Transferências"},{id:"base",label:"Base"},{id:"temporada",label:"Temporada"},{id:"clube",label:"Clube"}
] as const;
export function consoleHubSection(tab:string){
 if(tab==="noticias")return "noticias";
 if(tab==="base")return "base";
 if(["elenco","plantel","escalacao","condicao","tatica","treino","equipe","desempenho"].includes(tab))return "plantel";
 if(tab==="mercado")return "mercado";
 if(["temporada","tabela","calendario","selecoes"].includes(tab))return "temporada";
 if(["clube","gestao","financas","estadio","bux","projeto","planejamento","operacoes","manager"].includes(tab))return "clube";
 return tab==="menu"?"menu":"inicio";
}
