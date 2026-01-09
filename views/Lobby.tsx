import React, { useState } from 'react';
import { Game, GameStatus, User } from '../types';
import { Button } from '../components/Button';
import { createGame, joinGame } from '../services/gameStore';
import { Plus, Users, Play, History, RefreshCcw } from 'lucide-react';

interface LobbyProps {
  user: User;
  games: Record<string, Game>;
  onJoin: (gameId: string) => void;
}

export const Lobby: React.FC<LobbyProps> = ({ user, games, onJoin }) => {
  const [isCreating, setIsCreating] = useState(false);
  const [newGameName, setNewGameName] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGameName.trim()) return;
    const game = createGame(user, newGameName);
    onJoin(game.id);
  };

  const handleJoin = (gameId: string) => {
    joinGame(gameId, user);
    onJoin(gameId);
  };

  const availableGames = (Object.values(games) as Game[])
    .filter(g => g.status === GameStatus.LOBBY || g.status === GameStatus.STOPPED)
    .sort((a, b) => b.createdAt - a.createdAt);

  return (
    <div className="flex-1 flex flex-col max-w-5xl mx-auto w-full p-4 md:p-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Game Lobby</h1>
          <p className="text-slate-400">Signed in as <span className="text-indigo-400 font-semibold">{user.name}</span></p>
        </div>
        {!isCreating && (
          <Button onClick={() => setIsCreating(true)} className="flex items-center gap-2">
            <Plus className="w-5 h-5" />
            Create New Game
          </Button>
        )}
      </header>

      {isCreating ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 mb-8 shadow-2xl animate-in fade-in slide-in-from-top-4">
          <h2 className="text-xl font-bold text-white mb-4">Create a New Session</h2>
          <form onSubmit={handleCreate} className="flex flex-col md:flex-row gap-4">
            <input
              type="text"
              value={newGameName}
              onChange={(e) => setNewGameName(e.target.value)}
              placeholder="Game Name (e.g. Friday Night Mafia)"
              className="flex-1 px-4 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              autoFocus
            />
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={() => setIsCreating(false)}>Cancel</Button>
              <Button type="submit" disabled={!newGameName.trim()}>Launch Game</Button>
            </div>
          </form>
        </div>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {availableGames.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-500 border-2 border-dashed border-slate-800 rounded-xl bg-slate-900/50">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-lg">No active games found.</p>
            <p className="text-sm">Create one to get started!</p>
          </div>
        ) : (
          availableGames.map(game => (
            <div 
              key={game.id} 
              className="group bg-slate-900 border border-slate-800 hover:border-indigo-500/50 hover:shadow-lg hover:shadow-indigo-500/10 transition-all duration-200 rounded-xl p-5 flex flex-col"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 bg-slate-800 rounded-lg">
                  {game.status === GameStatus.STOPPED ? (
                     <History className="w-6 h-6 text-amber-500" />
                  ) : (
                     <Play className="w-6 h-6 text-indigo-500" />
                  )}
                </div>
                <span className={`px-2 py-1 rounded text-xs font-medium ${game.status === GameStatus.STOPPED ? 'bg-amber-500/10 text-amber-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
                  {game.status === GameStatus.STOPPED ? 'STOPPED' : 'OPEN'}
                </span>
              </div>
              
              <h3 className="text-lg font-bold text-white mb-1 truncate">{game.name}</h3>
              <div className="flex items-center gap-2 text-slate-400 text-sm mb-6">
                <Users className="w-4 h-4" />
                <span>{game.players.length} Players</span>
              </div>

              <div className="mt-auto">
                <Button fullWidth onClick={() => handleJoin(game.id)}>
                  {game.status === GameStatus.STOPPED ? 'Resume / Join' : 'Join Game'}
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};