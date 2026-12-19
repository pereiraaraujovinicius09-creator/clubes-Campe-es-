import type {CareerV2} from "./career";
import {commercialPortfolio} from "./commercial-contracts";
export type MechanicTab="elenco"|"condicao"|"tatica"|"treino"|"equipe"|"desempenho"|"base"|"calendario"|"tabela"|"selecoes"|"clube"|"financas"|"estadio"|"mercado"|"operacoes"|"projeto"|"planejamento"|"manager"|"noticias"|"bux"|"escalacao";
export type MechanicRoute={tab:MechanicTab;detail?:string};
export type Mechanic={id:number|string;label:string;description:string;route:MechanicRoute;automatic?:boolean};
type Group={name:string;subtitle:string;items:Mechanic[]};
const m=(id:number|string,label:string,description:string,tab:MechanicTab,detail?:string,automatic=false):Mechanic=>({id,label,description,route:detail?{tab,detail}:{tab},automatic});
export const MECHANIC_GROUPS:Group[]=[
 {name:"Futebol",subtitle:"Equipe, saúde e preparação",items:[
 m(2,"Condição física","Energia, desgaste e disponibilidade","condicao"),
 m(11,"Departamento médico","Lesões, prevenção e readaptação","clube","medico"),
 m(12,"Vestiário","Capitão, promessas e reuniões","desempenho","squad"),
 m(14,"Bolas paradas","Preparação automática e cobradores","tatica","setpieces"),
 m(21,"Personalidade","Moral, integração e gestão individual","desempenho","personality"),
 m(27,"Categorias de base","Formação, olheiros, ligas e promoção","base"),
 m("lineup","Escalação","Titulares, reservas e posições","escalacao"),m("tactics","Prancheta tática","Formação e instruções individuais","tatica"),m("train","Treinamento","Carga e foco individual","treino"),m("staff","Comissão técnica","Equipe e relatórios","equipe")]},
 {name:"Clube",subtitle:"Patrimônio e administração",items:[
 m(4,"Patrocínios","Camisa, material esportivo, treinamento e publicidade","clube","patrocinio"),
 m("naming-estadio","Naming rights do estádio","Propostas de direito de nome da arena","clube","naming-estadio"),
 m("naming-ct","Naming rights do CT","Propostas de direito de nome dos centros de treinamento","clube","naming-ct"),
 m("naming-instalacoes","Naming rights de instalações","Parcerias de outros ativos próprios","clube","naming-instalacoes"),
 m(5,"Dívidas e tribunal","Credores, acordos, sanções e revisão","clube","tribunal"),
 m(6,"SAF e investidores","Propostas e aportes simulados","manager","investors"),
 m(7,"Governança","Conselho, mandatos e administração","manager","governance"),
 m(8,"Patrimônio e obras","Projetos, instalações e propriedades","estadio","patrimonio"),
 m(9,"Torcida e relacionamento","Identidade, apoio e histórico da arquibancada","projeto","torcida"),
 m(19,"Arena e eventos","Instalações, eventos e condições do gramado","estadio","instalacoes"),
 m(23,"Eleições","Chapas, campanhas e votações simuladas","manager","elections"),
 m(25,"Sócio-torcedor","Planos, associados e descontos","estadio","socios"),
 m(28,"Jurídico","Defesa, advogado e revisão de decisões","manager","legal"),
 m("strategy","Estratégia e legado","Simulador de decisões, relações, crises, DNA do clube e mandatos","manager","decision-lab"),
 m("vice-president","Vice-presidente virtual","Alertas, prazos e recomendações da diretoria","manager","vice-president"),
 m("finance","Tesouraria","Orçamento e extrato","financas"),m("gate","Bilheteria","Ingressos e arrecadação","estadio")]},
 {name:"Mercado",subtitle:"Contratos e evolução do universo",items:[
 m(3,"Futebol vivo","Movimentações autônomas e histórico de transferências","mercado","historico",true),
 m(13,"Observação e agentes","Rede regional, conhecimento e intermediários","operacoes","Observação"),
 m("search","Buscar reforços","Mercado mundial e filtros","mercado","buscar"),
 m("offers","Mesa de negociações","Propostas recebidas e enviadas","mercado","propostas"),
 m("contracts","Contratos a vencer","Renovações e planejamento","planejamento","contracts"),
 m("watch","Lista de observação","Atletas acompanhados","mercado","observados"),
 m("sell","Lista de venda","Disponibilizar jogadores","mercado","vender"),
 m("depth","Planejamento do elenco","Profundidade por posição","planejamento","depth")]},
 {name:"Temporada",subtitle:"Competições e mundo do futebol",items:[
 m(15,"Imprensa e TV","Coletivas, respostas e direitos de transmissão","operacoes","Imprensa e TV"),
 m(16,"Logística","Viagens automáticas, custos e excursões","operacoes","Logística"),
 m(17,"Federações","Inscrição automática, janelas e regras","operacoes","Federações"),
 m(18,"Conflitos de interesse","Apuração e transparência fictícias","operacoes","Conflitos de interesse"),
 m(20,"Integridade","Revisões independentes e registros simulados","operacoes","Integridade"),
 m(26,"Seleções nacionais","Convocações, propostas e torneios","selecoes"),
 m(29,"Reputação das ligas","Evolução anual de ligas e países","manager","reputation",true),
 m("calendar","Calendário","Agenda e simulação até data","calendario"),
 m("cups","Competições","Classificação, fases e sorteios","tabela"),m("news","Notícias","Acontecimentos do futebol","noticias")]},
 {name:"Carreira",subtitle:"Seu caminho profissional",items:[
 m(10,"Apresentação da carreira","Rever chegada, coletiva e despedidas","noticias","presentation"),
 m(22,"Segunda carreira dos atletas","Ex-jogadores disponíveis para funções de staff","manager","retired"),
 m(24,"Mercado de treinadores","Cargos, convites e comando profissional","manager"),
 m(30,"Universo persistente","Histórico e mudanças de clube sem reiniciar o mundo","manager","history",true),
 m("objectives","Projeto do técnico","Metas, confiança e decisões","projeto"),
 m("bux","Central Bux","Itens e desafios","bux"),
 m("museum","Museu e histórias do clube","Conquistas, rivalidades, retrospectivas, heróis, partidas históricas e trajetórias","manager","museum",true),
 m("schedule","Planejamento da temporada","Calendário e horizonte de trabalho","planejamento","schedule")]}
];
export function mechanicSignal(c:CareerV2,id:Mechanic["id"]):string|undefined{
 switch(id){
 case 2:{const n=c.squad.filter(p=>(p.energy??100)<65).length;return n?n+" atletas cansados":undefined;}
 case 11:{const n=c.squad.filter(p=>p.injured).length;return n?n+" lesionados":undefined;}
 case 4:case "naming-estadio":case "naming-ct":{const n=commercialPortfolio(c,id===4?"patrocinio":id).offers.length;return n?n+" propostas":undefined;}
 case "offers":return c.offers.length?c.offers.length+" recebidas":undefined;
 case 9:case "objectives":return c.clubLife?.pending?.length?c.clubLife.pending.length+" decisões":undefined;
 case 26:return c.nationalCareer?.offer?"Convite de seleção":undefined;
 case 24:return c.profession?.offers?.length?c.profession.offers.length+" convites":undefined;
 default:return undefined;
 }
}
