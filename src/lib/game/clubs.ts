export type Club = {
  id: string;
  name: string;
  short: string;
  city: string;
  stadium: string;
  color: string;
  color2: string;
  rating: number;
  budget: number; // initial cash in R$
  apiId: number; // API-Football team id
  capacity: number;
  debt: number; // R$
  supporterGroup?:string; // explicit group from a DataPack, not a ranking
  master?: string; // 2025 shirt sponsor; see SPONSOR_MAP_2025 (IBOPE Repucom) for the verified list
};

// Brasileirão Série A 2025
export const CLUBS: Club[] = [
  { id: "atletico-mg", name: "Atlético-MG", short: "CAM", city: "Belo Horizonte", stadium: "Arena MRV", color: "#1f1f1f", color2: "#ffffff", rating: 76, budget: 60000000, apiId: 1062, capacity: 46000, debt: 1400000000 },
  { id: "bahia", name: "Bahia", short: "BAH", city: "Salvador", stadium: "Arena Fonte Nova", color: "#1f6fd1", color2: "#e1262d", rating: 75, budget: 55000000, apiId: 118, capacity: 47907, debt: 94000000 },
  { id: "botafogo", name: "Botafogo", short: "BOT", city: "Rio de Janeiro", stadium: "Nilton Santos", color: "#1a1a1a", color2: "#ffffff", rating: 73, budget: 70000000, apiId: 120, capacity: 44661, debt: 950000000 },
  { id: "chapecoense", name: "Chapecoense", short: "CHA", city: "Chapecó", stadium: "Arena Condá", color: "#16864a", color2: "#ffffff", rating: 70, budget: 15000000, apiId: -2001, capacity: 20000, debt: 40000000 },
  { id: "corinthians", name: "Corinthians", short: "COR", city: "São Paulo", stadium: "Neo Química Arena", color: "#f2f2f2", color2: "#111111", rating: 74, budget: 30000000, apiId: 131, capacity: 49205, debt: 1900000000 },
  { id: "coritiba", name: "Coritiba", short: "CFC", city: "Curitiba", stadium: "Couto Pereira", color: "#16864a", color2: "#ffffff", rating: 73, budget: 20000000, apiId: -2002, capacity: 40502, debt: 300000000 },
  { id: "cruzeiro", name: "Cruzeiro", short: "CRU", city: "Belo Horizonte", stadium: "Mineirão", color: "#1847a8", color2: "#ffffff", rating: 77, budget: 65000000, apiId: 135, capacity: 61846, debt: 1000000000 },
  { id: "flamengo", name: "Flamengo", short: "FLA", city: "Rio de Janeiro", stadium: "Maracanã", color: "#d51f2e", color2: "#111111", rating: 79, budget: 120000000, apiId: 127, capacity: 78838, debt: 245000000 },
  { id: "fluminense", name: "Fluminense", short: "FLU", city: "Rio de Janeiro", stadium: "Maracanã", color: "#7a1f3d", color2: "#0f7a3a", rating: 76, budget: 40000000, apiId: 124, capacity: 78838, debt: 186000000 },
  { id: "gremio", name: "Grêmio", short: "GRE", city: "Porto Alegre", stadium: "Arena do Grêmio", color: "#45a6d8", color2: "#111111", rating: 73, budget: 40000000, apiId: 130, capacity: 55662, debt: 486000000 },
  { id: "internacional", name: "Internacional", short: "INT", city: "Porto Alegre", stadium: "Beira-Rio", color: "#d6202f", color2: "#ffffff", rating: 72, budget: 45000000, apiId: 119, capacity: 50128, debt: 650000000 },
  { id: "mirassol", name: "Mirassol", short: "MIR", city: "Mirassol", stadium: "Maião", color: "#f5d000", color2: "#0f7a3a", rating: 73, budget: 15000000, apiId: 7848, capacity: 15000, debt: 30000000 },
  { id: "palmeiras", name: "Palmeiras", short: "PAL", city: "São Paulo", stadium: "Allianz Parque", color: "#16864a", color2: "#ffffff", rating: 79, budget: 110000000, apiId: 121, capacity: 43713, debt: 178000000 },
  { id: "bragantino", name: "RB Bragantino", short: "RBB", city: "Bragança Paulista", stadium: "Nabi Abi Chedid", color: "#ffffff", color2: "#d6202f", rating: 75, budget: 50000000, apiId: 794, capacity: 17000, debt: 150000000 },
  { id: "remo", name: "Remo", short: "REM", city: "Belém", stadium: "Baenão", color: "#1b4e9b", color2: "#ffffff", rating: 71, budget: 15000000, apiId: -2003, capacity: 13500, debt: 50000000 },
  { id: "santos", name: "Santos", short: "SAN", city: "Santos", stadium: "Vila Belmiro", color: "#f3f3f3", color2: "#111111", rating: 75, budget: 30000000, apiId: 128, capacity: 16068, debt: 700000000 },
  { id: "sao-paulo", name: "São Paulo", short: "SAO", city: "São Paulo", stadium: "MorumBIS", color: "#e2262d", color2: "#111111", rating: 75, budget: 45000000, apiId: 126, capacity: 66795, debt: 666000000 },
  { id: "vasco", name: "Vasco", short: "VAS", city: "Rio de Janeiro", stadium: "São Januário", color: "#111111", color2: "#ffffff", rating: 74, budget: 35000000, apiId: 133, capacity: 21880, debt: 700000000 },
  { id: "vitoria", name: "Vitória", short: "VIT", city: "Salvador", stadium: "Barradão", color: "#d6202f", color2: "#111111", rating: 73, budget: 18000000, apiId: 136, capacity: 30793, debt: 90000000 },
  { id: "athletico-pr", name: "Athletico-PR", short: "CAP", city: "Curitiba", stadium: "Ligga Arena", color: "#d6202f", color2: "#111111", rating: 74, budget: 35000000, apiId: 134, capacity: 42372, debt: 500000000 },
];

const importedIdentities=new Map<string,Club>();
export function registerClubIdentities(clubs:Club[],authoritative=false){
 for(const c of clubs)if(c?.id&&c.name&&!/^\d+$/.test(c.name)&&(authoritative||!importedIdentities.has(c.id)))importedIdentities.set(c.id,c);
}
export function clubById(id: string): Club {
  const club = importedIdentities.get(id)??CLUBS.find(c => c.id === id);
  if (club) return club;
  if (/^sim-b-\d+$/.test(id)) return { id, name: `Clube simulado ${id.slice(6)}`, short: `B${id.slice(6)}`, city: 'Simulação', stadium: 'Estádio simulado', color: '#16864a', color2: '#ffffff', rating: 65, budget: 10_000_000, apiId: -Number(id.slice(6)), capacity: 12000, debt: 0 };
  const name = /^\d+$/.test(id)?"Clube não identificado":id.split("-").filter(Boolean).map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(" ") || id;
  return { id, name, short: name.slice(0, 3).toUpperCase(), city: "", stadium: "Estádio", color: "#222222", color2: "#ffffff", rating: 65, budget: 10_000_000, apiId: -Math.abs(id.split("").reduce((n, ch) => n + ch.charCodeAt(0), 0)), capacity: 15000, debt: 0 };
}

// Real Brazilian companies used for sponsorship negotiations (deal values are simulated in-game).
export const COMPANIES = [
  "Itaú Unibanco", "Banco do Brasil", "Nubank", "Bradesco", "Caixa", "Magazine Luiza", "Casas Bahia", "Ambev", "Brahma", "Guaraná Antarctica",
  "Vale", "Petrobras", "Azul", "Gol", "Latam Brasil", "Porto Seguro", "Vivo", "Claro", "TIM", "Hapvida", "Unimed", "Natura", "O Boticário",
  "Havaianas", "Localiza", "Mercado Livre", "iFood", "Sadia", "Seara", "Friboi", "BRF", "Positivo", "Riachuelo", "Renner", "Centauro", "Netshoes",
  "PicPay", "Inter", "C6 Bank", "BMG", "Stone", "Betano", "Superbet", "Esportes da Sorte", "Betfair", "Sportingbet", "Frimesa", "BYD Brasil",
];
export const KIT_BRANDS = ["Umbro", "Penalty", "Topper", "Kappa", "Adidas", "Nike", "Puma", "New Balance", "Volt", "Reebok"];
