export enum GameStatus {
  LOBBY = 'LOBBY',
  IN_PROGRESS = 'IN_PROGRESS',
  FINISHED = 'FINISHED',
  STOPPED = 'STOPPED'
}

export enum PlayerStatus {
  ALIVE = 'ALIVE',
  DEAD = 'DEAD',
  MAFIA = 'MAFIA', // Revealed as Mafia
}

export enum PlayerRole {
  VILLAGER = 'VILLAGER',
  MAFIA = 'MAFIA',
  DETECTIVE = 'DETECTIVE',
  ANGEL = 'ANGEL'
}

export interface Player {
  id: string;
  name: string;
  status: PlayerStatus;
  role?: PlayerRole; // Secret role
  joinedAt: number;
}

export interface Game {
  id: string;
  name: string;
  adminId: string;
  status: GameStatus;
  round: number;
  players: Player[];
  votes: Record<string, string>; // voterId -> targetId
  votingOpen: boolean;
  createdAt: number;
}

export interface User {
  id: string;
  name: string;
}

export type VoteResult = {
  playerId: string;
  playerName: string;
  count: number;
};
