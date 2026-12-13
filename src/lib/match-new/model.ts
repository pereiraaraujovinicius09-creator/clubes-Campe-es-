export type MatchSide = "home" | "away";
export type MatchFormation = import("../game/player-positions").Formation;
export type MatchMood = "defensiva" | "equilibrada" | "ofensiva";
export type PlayerRole = "GOL" | "DEF" | "MEI" | "ATA";
export type MatchAthlete = {
  id: string; name: string; role: PlayerRole; naturalRole?:import("../game/player-positions").Role; secondaryRoles?:import("../game/player-positions").Role[]; positionUnknown?:boolean; number: number; rating: number;
  pace: number; passing: number; shooting: number; tackling: number; vision: number;
  reflexes?:number; handling?:number; control?:number; positioning?:number; composure?:number;
  stamina: number; morale: number; energy: number; fatigue?:number; yellow: boolean; red: boolean;
  injured: boolean; injuryDays?: number; goals: number; assists: number; ratingMatch: number;
  traits?: unknown;
};
export type MatchClub = {
  id?:string; name: string; short: string; color: string; color2: string; rating: number;
  formation: MatchFormation; mentality: MatchMood; pressing: number;
  tactics?: import('../game/tactics').TeamTactics;
  replacedIds?: string[];
  starters: MatchAthlete[]; bench: MatchAthlete[]; substitutions: number;
  anchors: Record<string,{x:number;y:number}>;
  energyDrainMult: number; halftimeEnergyBonus: number;
};
export type MatchBall = {
  x: number; y: number; z: number; side: MatchSide;
  ownerId: string | null; targetId: string | null; lastPasserId: string | null;
  mode: "held" | "pass" | "shot" | "loose" | "kickoff";
  vx: number; vy: number; vz: number; spin?:number;
  passDestination?: {x:number;y:number}; passTicks?:number; postShot?:boolean;
};
export type MatchEventKind = "kickoff" | "pass" | "dribble" | "tackle" | "shot" | "goal" | "save" | "miss" | "foul" | "yellow" | "red" | "corner" | "offside" | "throwin" | "goalkick" | "penalty" | "injury" | "sub" | "tactic" | "halftime" | "fulltime";
export type MatchLog = { id: number; minute: number; side?: MatchSide; kind: MatchEventKind; text: string; playerId?:string; assistPlayerId?:string; outgoingPlayerId?:string; highlight?:boolean };
export type MatchNumbers = { shots: number; target: number; possession: number; passes: number; completedPasses: number; tackles: number; fouls: number; corners: number; xg: number; saves?:number; offsides?:number; yellows?:number; reds?:number };
export type MatchGoal = { side: MatchSide; playerId: string; player: string; assistId?: string; assist?: string; minute: number };
export type MatchWorld = {
  seed: number; elapsed: number; minute: number; half: 1 | 2; added: number;
  halftimeReviewed?:boolean;
  playbackSpeed?:1|2|4;
  highlights?:MatchLog[];
  running: boolean; finished: boolean; score: Record<MatchSide, number>;
  ball: MatchBall; clubs: Record<MatchSide, MatchClub>;
  positions: Record<MatchSide, Record<string, {x:number;y:number;tx:number;ty:number;facing:number;vx?:number;vy?:number}>>;
  stats: Record<MatchSide, MatchNumbers>; events: MatchLog[]; goals: MatchGoal[];
  momentum: number; managed: MatchSide; nextEvent: number;
  playingTicks?: Record<string,number>;
  restart?: {side:MatchSide;kind:"freekick"|"penalty"|"corner"|"goalkick"|"throwin";x:number;y:number;takerId:string;ticks:number};
  shotHistory?: {side:MatchSide;minute:number;xg:number;outcome:"goal"|"saved"|"miss";distance:number;angle:number}[];
  pendingShot?: { side: MatchSide; shooterId: string; keeperId: string; result: "goal" | "save" | "miss"; ticks: number };
};
export type ClubInput = { id?:string; name:string; short:string; color:string; color2?:string; rating:number; supporters?:import("../game/supporters").SupportersProfile };
export type SquadInput = { id:string; name:string; pos:PlayerRole; role?:import("../game/player-positions").Role; secondaryRoles?:import("../game/player-positions").Role[]; positionUnknown?:boolean; rating:number; stamina?:number; energy?:number; fatigue?:number; injured?:boolean; injuryDays?:number; traits?:unknown };
