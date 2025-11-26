export enum GamePhase {
  INIT = 'INIT',           // Start screen
  SCANNING = 'SCANNING',   // "Bluetooth" scanning/hosting
  LOBBY = 'LOBBY',         // Connected, setting up game
  TEAM_SELECT = 'TEAM_SELECT', // Choosing A or B
  COUNTDOWN = 'COUNTDOWN', // 10s countdown
  PLAYING = 'PLAYING',     // Shaking
  FINISHED = 'FINISHED',   // Results
}

export type Team = 'A' | 'B' | null;

export interface Player {
  id: string;
  name: string;
  isHost: boolean;
  team: Team;
  isReady: boolean;
  score: number;
  isLocal: boolean; // To distinguish the current user from simulated peers
}

export interface GameConfig {
  duration: number; // Seconds (30-180)
}

export interface GameState {
  phase: GamePhase;
  config: GameConfig;
  players: Player[];
  timeLeft: number;
  winner: Team | 'DRAW' | null;
}
