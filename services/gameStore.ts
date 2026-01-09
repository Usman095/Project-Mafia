import { Game, GameStatus, Player, PlayerStatus, User } from '../types';
import { STORAGE_KEY_GAMES } from '../constants';

// Helper to read games from storage
export const getGames = (): Record<string, Game> => {
  try {
    const data = localStorage.getItem(STORAGE_KEY_GAMES);
    return data ? JSON.parse(data) : {};
  } catch (e) {
    console.error("Failed to parse games", e);
    return {};
  }
};

// Helper to write games to storage and dispatch event for other tabs
export const saveGames = (games: Record<string, Game>) => {
  localStorage.setItem(STORAGE_KEY_GAMES, JSON.stringify(games));
  // Dispatch custom event for same-tab updates
  window.dispatchEvent(new Event('storage_local_update'));
};

const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

export const createGame = (user: User, gameName: string): Game => {
  const games = getGames();
  const gameId = generateId();
  
  const newGame: Game = {
    id: gameId,
    name: gameName,
    adminId: user.id,
    status: GameStatus.LOBBY,
    round: 0,
    players: [{
      id: user.id,
      name: user.name,
      status: PlayerStatus.ALIVE,
      joinedAt: Date.now()
    }],
    votes: {},
    votingOpen: false,
    createdAt: Date.now(),
  };

  games[gameId] = newGame;
  saveGames(games);
  return newGame;
};

export const joinGame = (gameId: string, user: User) => {
  // Always read fresh state to minimize race conditions
  const games = getGames();
  const game = games[gameId];
  if (!game) return;

  const existingPlayer = game.players.find(p => p.id === user.id);
  if (!existingPlayer) {
    game.players.push({
      id: user.id,
      name: user.name,
      status: PlayerStatus.ALIVE,
      joinedAt: Date.now()
    });
    saveGames(games);
  }
};

export const updateGame = (gameId: string, updater: (game: Game) => void) => {
  // Always read fresh state to minimize race conditions
  const games = getGames();
  const game = games[gameId];
  if (game) {
    updater(game);
    saveGames(games);
  }
};

export const deleteGame = (gameId: string) => {
  const games = getGames();
  delete games[gameId];
  saveGames(games);
};