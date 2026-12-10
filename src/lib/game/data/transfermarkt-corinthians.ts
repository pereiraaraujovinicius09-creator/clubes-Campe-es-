import type {Role} from "../player-positions";
// Public roster position facts: Transfermarkt, Corinthians detailed squad 2026 and squad by position.
// https://www.transfermarkt.com.br/corinthians-sao-paulo/kader/verein/199/
// https://www.transfermarkt.com.br/corinthians-sao-paulo/kadernachposition/verein/199
export const corinthiansPositions: [string,number,Role,Role[]?][]=[
["Hugo Souza",27,"GOL"],["Matheus Donelli",24,"GOL"],["Felipe Longo",21,"GOL"],["Kauê",22,"GOL"],
["Tchoca",22,"ZAG"],["André Ramalho",34,"ZAG"],["Gustavo Henrique",33,"ZAG"],["Gabriel Paulista",35,"ZAG"],["Renato Santos",21,"ZAG"],
["Matheus Bidu",27,"LE"],["Hugo",28,"LE"],["Fabrizio Angileri",32,"LE"],["Matheuzinho",25,"LD",["MD"]],["Pedro Milans",24,"LD",["LE","MD"]],
["Raniele",29,"VOL",["ZAG","MC"]],["Allan",29,"VOL",["MC"]],["Charles",30,"VOL",["ZAG","MC"]],["Breno Bidon",21,"MC",["VOL","MEI"]],["André",20,"MC",["VOL","MEI"]],["Matheus Pereira",28,"MC",["MEI","PD"]],["Alex Santana",31,"MC",["VOL","MEI"]],["André Carrillo",35,"MC",["MEI","PD"]],["Bahia",20,"MC",["VOL"]],
["Rodrigo Garro",28,"MEI",["MC","CA"]],["Jesse Lingard",33,"MEI",["PE","PD"]],["Zakaria Labyad",33,"MEI",["PD","CA"]],["Kayke",22,"PE",["MEI","PD"]],["Vitinho",32,"PE",["MEI","CA"]],["Kaio César",22,"PD"],["Dieguinho",18,"PD",["MEI"]],["Yuri Alberto",25,"CA"],["Memphis Depay",32,"CA",["PE"]],["Gui Negão",19,"CA"],["Pedro Raul",29,"CA"]
];
