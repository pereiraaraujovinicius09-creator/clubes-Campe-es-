// Comissão técnica e funcionários do clube.
// Cada profissional tem atributos, especialidade, salário, reputação e influência nos resultados.
// Os auxiliares oferecem recomendações contextualizadas.
import { type Player, type CareerV2 } from './career';
import { seeded, type PlayerTraits } from './player-traits';

export type StaffRole =
  | 'Auxiliar Técnico'
  | 'Diretor Esportivo'
  | 'Preparador Físico'
  | 'Treinador de Goleiros'
  | 'Analista de Desempenho'
  | 'Olheiro'
  | 'Fisioterapeuta'
  | 'Departamento Médico'
  | 'Treinador de Base';

export type StaffSpecialty = 'Tática' | 'Físico' | 'Médico' | 'Técnico' | 'Mercado' | 'Base';

export type StaffMember = {
  id: string;
  name: string;
  role: StaffRole;
  specialty: StaffSpecialty;
  age: number;
  rating: number;        // 45-95 qualidade geral do profissional
  reputation: number;    // 0-100 reputação no mercado
  salary: number;        // salário mensal em R$
  hiredAt: string;
  contractUntil?: string;
  attributes: StaffAttributes;
  influence: number;     // 0-100 influência nos resultados do clube
};

export type StaffAttributes = {
  tactics: number;       // leitura tática e ajustes
  motivation: number;    // capacidade de motivar o elenco
  fitness: number;       // condicionamento físico dos jogadores
  medical: number;       // prevenção e recuperação de lesões
  scouting: number;      // avaliação de jogadores e promessas
  market: number;        // negociação de transferências e contratos
  youth: number;         // desenvolvimento da base
};

export const STAFF_LABELS: Record<StaffRole, string> = {
  'Auxiliar Técnico': 'Auxiliar Técnico',
  'Diretor Esportivo': 'Diretor Esportivo',
  'Preparador Físico': 'Preparador Físico',
  'Treinador de Goleiros': 'Treinador de Goleiros',
  'Analista de Desempenho': 'Analista de Desempenho',
  Olheiro: 'Olheiro',
  Fisioterapeuta: 'Fisioterapeuta',
  'Departamento Médico': 'Departamento Médico',
  'Treinador de Base': 'Treinador de Base',
};

export const ROLE_SPECIALTY: Record<StaffRole, StaffSpecialty> = {
  'Auxiliar Técnico': 'Tática',
  'Diretor Esportivo': 'Mercado',
  'Preparador Físico': 'Físico',
  'Treinador de Goleiros': 'Técnico',
  'Analista de Desempenho': 'Tática',
  Olheiro: 'Mercado',
  Fisioterapeuta: 'Médico',
  'Departamento Médico': 'Médico',
  'Treinador de Base': 'Base',
};

const FIRST = ["Carlos", "Ricardo", "Fernando", "André", "Marcelo", "Roberto", "Sérgio", "Luiz", "Paulo", "Eduardo", "Marcos", "Gustavo", "Fábio", "Renato", "Juliano"];
const LAST = ["Souza", "Lima", "Pereira", "Costa", "Silva", "Santos", "Oliveira", "Almeida", "Ribeiro", "Martins", "Barbosa", "Carvalho", "Dias", "Nunes", "Ferreira"];

const ROLE_SALARY: Record<StaffRole, { min: number; max: number }> = {
  'Auxiliar Técnico': { min: 12_000, max: 45_000 },
  'Diretor Esportivo': { min: 20_000, max: 80_000 },
  'Preparador Físico': { min: 10_000, max: 35_000 },
  'Treinador de Goleiros': { min: 8_000, max: 30_000 },
  'Analista de Desempenho': { min: 6_000, max: 25_000 },
  Olheiro: { min: 5_000, max: 20_000 },
  Fisioterapeuta: { min: 7_000, max: 28_000 },
  'Departamento Médico': { min: 9_000, max: 40_000 },
  'Treinador de Base': { min: 8_000, max: 30_000 },
};

export type StaffCandidates = StaffMember[];

function attr(r: () => number): StaffAttributes {
  return {
    tactics: 40 + Math.floor(r() * 45),
    motivation: 40 + Math.floor(r() * 45),
    fitness: 40 + Math.floor(r() * 45),
    medical: 40 + Math.floor(r() * 45),
    scouting: 40 + Math.floor(r() * 45),
    market: 40 + Math.floor(r() * 45),
    youth: 40 + Math.floor(r() * 45),
  };
}

export function generateStaff(seed: string, role: StaffRole, rating: number): StaffMember {
  const r = seeded(seed);
  const age = 25 + Math.floor(r() * 25);
  const reputation = 40 + Math.floor(r() * 50);
  const salaryBase = ROLE_SALARY[role];
  const salary = Math.round((salaryBase.min + r() * (salaryBase.max - salaryBase.min)) / 1000) * 1000;
  const attrs = attr(r);
  const influence = Math.round(40 + (rating - 50) * 0.8 + (attrs.tactics + attrs.motivation) / 4);
  return {
    id: `staff-${seed}-${role.replace(' ', '-')}`,
    name: `${FIRST[Math.floor(r() * FIRST.length)]} ${LAST[Math.floor(r() * LAST.length)]}`,
    role,
    specialty: ROLE_SPECIALTY[role],
    age,
    rating,
    reputation,
    salary,
    hiredAt: new Date().toISOString().slice(0, 10),
    contractUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    attributes: attrs,
    influence: Math.max(20, Math.min(95, influence)),
  };
}

export const DEFAULT_STAFF: StaffMember[] = [
  generateStaff('ccw:staff:aux', 'Auxiliar Técnico', 68),
  generateStaff('ccw:staff:prep', 'Preparador Físico', 65),
  generateStaff('ccw:staff:goleiro', 'Treinador de Goleiros', 64),
  generateStaff('ccw:staff:analista', 'Analista de Desempenho', 62),
  generateStaff('ccw:staff:fisio', 'Fisioterapeuta', 66),
  generateStaff('ccw:staff:medico', 'Departamento Médico', 67),
  generateStaff('ccw:staff:base', 'Treinador de Base', 63),
];

export type CareerStaff = {
  members: StaffMember[];
  monthlyCost: number;
};

/** Custo mensal total da comissão técnica. */
export function staffMonthlyCost(staff: StaffMember[]): number {
  return staff.reduce((s, m) => s + m.salary, 0);
}

/** Recomendação do auxiliar técnico baseada na partida anterior e no próximo adversário. */
function squadRating(squad: Player[], formation?: string): number {
  const by = (pos: string) => squad.filter((x) => x.pos === pos).sort((x, y) => y.rating - x.rating);
  const [d, m, a] = (formation ?? '4-3-3').split('-').map(Number);
  const pick = [...by('GOL').slice(0, 1), ...by('DEF').slice(0, d ?? 4), ...by('MEI').slice(0, m ?? 3), ...by('ATA').slice(0, a ?? 3)];
  return pick.length ? Math.round(pick.reduce((s, p) => s + p.rating, 0) / pick.length) : 60;
}

export function assistantRecommendation(career: CareerV2, nextFixture: { home: string; away: string; competition: string } | null): string {
  const squad = career.squad;
  const avgAge = squad.length ? squad.reduce((s, p) => s + p.age, 0) / squad.length : 25;
  const avgRating = squadRating(squad, career.formation);
  const recent = career.news.filter(n => n.kind === 'result').slice(0, 3);
  const losing = recent.filter(n => n.title.startsWith('Derrota')).length;

  const assistant = DEFAULT_STAFF.find(s => s.role === 'Auxiliar Técnico');
  if (!assistant) return "Acompanhe o desempenho do elenco nas próximas partidas.";

  const tips: string[] = [];
  if (losing >= 2) tips.push("O time vem de resultados ruins. Considere mudar a postura para mais ofensiva ou dar oportunidade a jogadores com maior consistência.");
  if (avgAge > 28) tips.push("Elenco experiente. Aposte na posse de bola e no controle do jogo para preservar o condicionamento.");
  if (avgAge < 24) tips.push("Elenco jovem. Priorize treinos físicos e dê minutos de jogo para o desenvolvimento.");
  if (avgRating >= 78) tips.push("Elenco forte. Pode arriscar pressão alta e marcação individual contra adversários mais fracos.");
  if (avgRating <= 70) tips.push("Elenco limitado. Prefira uma postura defensiva, compactação e exploração de contra-ataques.");

  const mySide = nextFixture ? (nextFixture.home === career.clubId ? 'home' : 'away') : null;
  if (mySide === 'home') tips.push("Jogando em casa, aproveite o apoio da torcida para impor ritmo desde o início.");
  if (mySide === 'away') tips.push("Fora de casa, foque na solidez defensiva e explore os contra-ataques.");

  return tips.length ? tips.join(' ') : "Mantenha a formação atual e observe o rendimento dos jogadores nos próximos jogos.";
}

/** Influência do preparador físico na recuperação de lesões. */
export function fitnessRecoveryBonus(staff: StaffMember[]): number {
  const prep = staff.find(s => s.role === 'Preparador Físico');
  if (!prep) return 0;
  // A qualificação da função conta junto com a especialidade. Sem equipe
  // dedicada a recuperação padrão continua disponível.
  const readiness = (prep.rating + prep.attributes.fitness) / 2;
  return Math.max(0, Math.round((readiness - 50) / 2));
}

/** Influência do departamento médico na redução de lesões. */
export function medicalInjuryReduction(staff: StaffMember[]): number {
  const medico = staff.find(s => s.role === 'Departamento Médico' || s.role === 'Fisioterapeuta');
  if (!medico) return 0;
  return Math.round((medico.attributes.medical - 50) / 3);
}

/** Influence do diretor esportivo na avaliação de mercado. */
export function marketEvaluationBonus(staff: StaffMember[]): number {
  const diretor = staff.find(s => s.role === 'Diretor Esportivo');
  if (!diretor) return 0;
  return Math.round((diretor.attributes.market - 50) / 4);
}

/** Influence do analista de desempenho na leitura tática. */
export function tacticsAnalysisBonus(staff: StaffMember[]): number {
  const analista = staff.find(s => s.role === 'Analista de Desempenho');
  if (!analista) return 0;
  return Math.round((analista.attributes.tactics - 50) / 5);
}

