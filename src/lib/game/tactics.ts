// Sistema tático avançado — instruções por jogador, marcação, compactação, largura e profundidade.
// Preservado em saves existentes; valores simulados, determinísticos.
import { bestEleven, type CareerV2, type Player } from './career';

export type MarkingStyle = 'individual' | 'zona';
export type BuildUpStyle = 'curto' | 'longo' | 'misto';
export type DefensiveLine = 'alta' | 'media' | 'baixa';
export type PressingStyle = 'alta' | 'media' | 'baixa';
export type Width = 'estreita' | 'equilibrada' | 'ampla';
export type Depth = 'alta' | 'media' | 'baixa';

export type PlayerInstruction = {
  playerId: string;
  /** Função no campo */
  role: 'Goleiro' | 'Zagueiro' | 'Lateral' | 'Volante' | 'Meia' | 'Ponta' | 'Centroavante';
  /** Marcação */
  marking: MarkingStyle;
  /** Subidas ao ataque */
  attackSupport: 'baixa' | 'media' | 'alta';
  /** Cobertura defensiva */
  defensiveCover: 'baixa' | 'media' | 'alta';
  /** Finalização */
  shootFrequency: 'baixa' | 'media' | 'alta';
  /** Pressão */
  pressing: 'baixa' | 'media' | 'alta';
};

export type TeamTactics = {
  formation: CareerV2['formation'];
  mentality: 'defensiva' | 'equilibrada' | 'ofensiva';
  pressing: PressingStyle;
  marking: MarkingStyle;
  buildUp: BuildUpStyle;
  defensiveLine: DefensiveLine;
  width: Width;
  depth: Depth;
  counterAttack: boolean;
  possession: boolean;
  /** Instruções individuais por jogador */
  playerInstructions: Record<string, PlayerInstruction>;
};

export const DEFAULT_TACTICS: TeamTactics = {
  formation: '4-3-3',
  mentality: 'equilibrada',
  pressing: 'media',
  marking: 'zona',
  buildUp: 'curto',
  defensiveLine: 'media',
  width: 'equilibrada',
  depth: 'media',
  counterAttack: false,
  possession: false,
  playerInstructions: {},
};

export const MENTALITY_LABEL: Record<'defensiva' | 'equilibrada' | 'ofensiva', string> = {
  defensiva: 'Defensiva',
  equilibrada: 'Equilibrada',
  ofensiva: 'Ofensiva',
};

export const PRESSING_LABEL: Record<PressingStyle, string> = {
  alta: 'Alta', media: 'Média', baixa: 'Baixa',
};
export const MARKING_LABEL: Record<MarkingStyle, string> = {
  individual: 'Individual', zona: 'Por zona',
};
export const BUILDUP_LABEL: Record<BuildUpStyle, string> = {
  curto: 'Saída curta', longo: 'Saída longa', misto: 'Mista',
};
export const DEFENSIVELINE_LABEL: Record<DefensiveLine, string> = {
  alta: 'Alta', media: 'Média', baixa: 'Baixa',
};
export const WIDTH_LABEL: Record<Width, string> = {
  estreita: 'Estreita', equilibrada: 'Equilibrada', ampla: 'Ampla',
};
export const DEPTH_LABEL: Record<Depth, string> = {
  alta: 'Alta', media: 'Média', baixa: 'Baixa',
};

export const PLAYER_ROLES: PlayerInstruction['role'][] = [
  'Goleiro', 'Zagueiro', 'Lateral', 'Volante', 'Meia', 'Ponta', 'Centroavante',
];

export const ROLE_LABEL: Record<PlayerInstruction['role'], string> = {
  Goleiro: 'Goleiro', Zagueiro: 'Zagueiro', Lateral: 'Lateral', Volante: 'Volante',
  Meia: 'Meia', Ponta: 'Ponta', Centroavante: 'Centroavante',
};

/** Garante que a carreira tenha táticas (saves antigos). */
export function ensureTactics(career: CareerV2): CareerV2 {
  if (career.teamTactics) return {...career,teamTactics:{...DEFAULT_TACTICS,...career.teamTactics,formation:career.formation,playerInstructions:career.teamTactics.playerInstructions??{}}};
  const next = structuredClone(career);
  next.teamTactics = { ...DEFAULT_TACTics(), formation: career.formation };
  // Instruções padrão para os titulares da formação
  next.teamTactics.playerInstructions = defaultInstructions(next.squad, career.formation);
  return next;
}

function DEFAULT_TACTics(): TeamTactics {
  return { ...DEFAULT_TACTICS };
}

/** Gera instruções padrão para o time com base na formação. */
function defaultInstructions(squad: Player[], formation: CareerV2['formation']): Record<string, PlayerInstruction> {
  const xi = bestEleven(squad,formation);
  const instructions: Record<string, PlayerInstruction> = {};
  for (const p of xi) {
    const role=naturalInstruction(p);
    instructions[p.id] = {
      playerId: p.id, role,
      marking: p.pos === 'DEF' ? 'individual' : 'zona',
      attackSupport: p.pos === 'ATA' ? 'alta' : p.pos === 'MEI' ? 'media' : 'baixa',
      defensiveCover: p.pos === 'DEF' ? 'alta' : p.pos === 'MEI' ? 'media' : 'baixa',
      shootFrequency: p.pos === 'ATA' ? 'alta' : 'media',
      pressing: p.pos === 'ATA' ? 'alta' : 'media',
    };
  }
  return instructions;
}

function naturalInstruction(p:Player):PlayerInstruction["role"]{
 const r=p.role;
 if(r==="LD"||r==="LE")return "Lateral";
 if(r==="ZAG"||p.pos==="DEF")return "Zagueiro";
 if(r==="VOL")return "Volante";
 if(r==="PE"||r==="PD")return "Ponta";
 if(p.pos==="GOL")return "Goleiro";
 if(p.pos==="ATA")return "Centroavante";
 return "Meia";
}
/** Cria instruções para um jogador específico. */
export function instructionFor(player: Player, tactics: TeamTactics): PlayerInstruction {
  return tactics.playerInstructions[player.id] ?? {
    playerId: player.id, role: naturalInstruction(player), marking: 'zona',
    attackSupport: 'media', defensiveCover: 'media', shootFrequency: 'media', pressing: 'media',
  };
}

/** Aplica o estilo tático ao estado da partida (ajusta mentality, pressing, formação). */
export function applyTacticsToMatch(tactics: TeamTactics): { mentality: 'defensiva' | 'equilibrada' | 'ofensiva'; pressing: number; formation: CareerV2['formation'] } {
  const pressingMap: Record<PressingStyle, number> = { alta: 2, media: 1, baixa: 0 };
  return {
    mentality: tactics.mentality,
    pressing: pressingMap[tactics.pressing],
    formation: tactics.formation,
  };
}

/** Avaliação tática do time contra o adversário (para IA). */
export function tacticalMatchup(my: TeamTactics, opp: TeamTactics): { advantage: number; note: string } {
  let score = 0;
  if (my.pressing === 'alta' && opp.buildUp === 'curto') score += 15;
  if (my.marking === 'individual' && opp.mentality === 'ofensiva') score += 10;
  if (my.defensiveLine === 'alta' && opp.buildUp === 'longo') score -= 10;
  if (my.width === 'ampla' && opp.depth === 'baixa') score += 10;
  if (my.counterAttack && opp.defensiveLine === 'alta') score += 15;
  if (my.possession && opp.pressing === 'alta') score -= 10;
  return {
    advantage: Math.max(-50, Math.min(50, score)),
    note: score > 0 ? 'Vantagem tática leve' : score < 0 ? 'Desvantagem tática leve' : 'Equilíbrio tático',
  };
}

/** Small, explicit tactical adjustments to sector strength. Not a guarantee of victory. */
export function tacticalStrength(base:{attack:number;defense:number;overall:number},my:TeamTactics,opp:TeamTactics,energy:number){
 const advantage=tacticalMatchup(my,opp).advantage*.08;
 const posture=my.mentality==='ofensiva'?2:my.mentality==='defensiva'?-2:0;
 const press=my.pressing==='alta'?Math.max(-2,(energy-60)*.07):my.pressing==='baixa'?-1:0;
 return {...base,attack:base.attack+posture+advantage+press,defense:base.defense-posture+advantage*.5+press*.6};
}
