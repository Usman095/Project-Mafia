import React, { useState, useMemo } from 'react';
import { Game, GameStatus, PlayerStatus, PlayerRole, User, VoteResult } from '../types';
import { updateGame, deleteGame } from '../services/gameStore';
import { Button } from '../components/Button';
import { PlayerTile } from '../components/PlayerTile';
import { Modal } from '../components/Modal';
import { Play, Pause, RotateCcw, Vote, SkipForward, LogOut, CheckCheck, Crown, Shield, Search, User as UserIcon, AlertTriangle } from 'lucide-react';

interface GameRoomProps {
  user: User;
  game: Game;
  onExit: () => void;
}

export const GameRoom: React.FC<GameRoomProps> = ({ user, game, onExit }) => {
  const isAdmin = game.adminId === user.id;
  
  // Modals state
  const [showResults, setShowResults] = useState(false);
  const [showStartConfig, setShowStartConfig] = useState(false);
  
  // Game config state
  const [numMafia, setNumMafia] = useState(1);
  const [hasDetective, setHasDetective] = useState(false);
  const [hasAngel, setHasAngel] = useState(false);

  const [voteResults, setVoteResults] = useState<VoteResult[]>([]);
  
  // Computed State
  const activePlayers = game.players.filter(p => p.status === PlayerStatus.ALIVE);
  const isGameOver = game.status === GameStatus.IN_PROGRESS && activePlayers.length <= 3 && game.round > 0;
  const myPlayer = game.players.find(p => p.id === user.id);
  const isMeAlive = myPlayer?.status === PlayerStatus.ALIVE;
  const hasVoted = !!game.votes[user.id];

  // Actions
  const handleOpenStartModal = () => {
    // Default reasonable number of mafias based on player count
    setNumMafia(Math.max(1, Math.floor(game.players.length / 4)));
    setShowStartConfig(true);
  };

  const handleStartGame = () => {
    updateGame(game.id, (g) => {
      g.status = GameStatus.IN_PROGRESS;
      g.round = 1;
      g.votingOpen = true;
      g.votes = {};

      // Role Assignment Logic
      const playersToAssign = [...g.players];
      
      // Shuffle players using Fisher-Yates
      for (let i = playersToAssign.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [playersToAssign[i], playersToAssign[j]] = [playersToAssign[j], playersToAssign[i]];
      }

      let assignedCount = 0;

      // Assign Mafias
      for (let i = 0; i < numMafia && assignedCount < playersToAssign.length; i++) {
        playersToAssign[assignedCount].role = PlayerRole.MAFIA;
        assignedCount++;
      }

      // Assign Detective
      if (hasDetective && assignedCount < playersToAssign.length) {
        playersToAssign[assignedCount].role = PlayerRole.DETECTIVE;
        assignedCount++;
      }

      // Assign Angel
      if (hasAngel && assignedCount < playersToAssign.length) {
        playersToAssign[assignedCount].role = PlayerRole.ANGEL;
        assignedCount++;
      }

      // Assign Villagers to the rest
      while (assignedCount < playersToAssign.length) {
        playersToAssign[assignedCount].role = PlayerRole.VILLAGER;
        assignedCount++;
      }

      // Update the original players array with new roles
      // We map back to ensure order doesn't jump randomly in UI, although shuffling array implies ID lookup is safer
      // Since we mutated objects inside playersToAssign which are references to objects in g.players (if shallow copy)
      // BUT g.players comes from JSON.parse usually, so let's be safe and map by ID.
      const roleMap = new Map(playersToAssign.map(p => [p.id, p.role]));
      g.players.forEach(p => {
        p.role = roleMap.get(p.id);
        p.status = PlayerStatus.ALIVE; // Ensure everyone is alive
      });
    });
    setShowStartConfig(false);
  };

  const handleStopGame = () => {
    updateGame(game.id, (g) => {
      g.status = GameStatus.STOPPED;
      g.votingOpen = false;
    });
  };

  const handleResetGame = () => {
    updateGame(game.id, (g) => {
      g.status = GameStatus.LOBBY;
      g.round = 0;
      g.votes = {};
      g.votingOpen = false;
      g.players.forEach(p => {
        p.status = PlayerStatus.ALIVE;
        delete p.role; // Clear roles on reset
      });
    });
  };

  const handleVote = (targetId: string) => {
    if (!game.votingOpen || !isMeAlive || hasVoted) return;
    updateGame(game.id, (g) => {
      g.votes[user.id] = targetId;
    });
  };

  const handleCloseVoting = () => {
    // Calculate Results
    const counts: Record<string, number> = {};
    (Object.values(game.votes) as string[]).forEach(targetId => {
      counts[targetId] = (counts[targetId] || 0) + 1;
    });

    const results: VoteResult[] = Object.entries(counts)
      .map(([playerId, count]) => {
        const p = game.players.find(pl => pl.id === playerId);
        return {
          playerId,
          playerName: p ? p.name : 'Unknown',
          count
        };
      })
      .sort((a, b) => b.count - a.count);

    setVoteResults(results);
    setShowResults(true);

    updateGame(game.id, (g) => {
      g.votingOpen = false;
    });
  };

  const handleNextRound = () => {
    updateGame(game.id, (g) => {
      g.round += 1;
      g.votes = {};
      g.votingOpen = true;
    });
    setShowResults(false);
  };

  const setPlayerStatus = (playerId: string, status: PlayerStatus) => {
    updateGame(game.id, (g) => {
      const p = g.players.find(pl => pl.id === playerId);
      if (p) {
        p.status = status;
      }
    });
  };

  const maxMafia = Math.max(0, game.players.length - (hasDetective ? 1 : 0) - (hasAngel ? 1 : 0) - 1);
  const totalSpecialRoles = numMafia + (hasDetective ? 1 : 0) + (hasAngel ? 1 : 0);
  const isValidConfig = totalSpecialRoles <= game.players.length;

  const getRoleIcon = (role?: PlayerRole) => {
    switch (role) {
      case PlayerRole.MAFIA: return <AlertTriangle className="w-5 h-5 text-rose-500" />;
      case PlayerRole.DETECTIVE: return <Search className="w-5 h-5 text-blue-400" />;
      case PlayerRole.ANGEL: return <Shield className="w-5 h-5 text-yellow-400" />;
      default: return <UserIcon className="w-5 h-5 text-slate-400" />;
    }
  };

  const getRoleName = (role?: PlayerRole) => {
    if (!role) return 'Unknown';
    return role.charAt(0) + role.slice(1).toLowerCase();
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950">
      {/* Top Bar */}
      <div className="bg-slate-900 border-b border-slate-800 p-4 shadow-md sticky top-0 z-20">
        <div className="max-w-7xl mx-auto flex flex-col gap-4">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 w-full lg:w-auto justify-between lg:justify-start">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                {game.name}
                {game.status === GameStatus.IN_PROGRESS && (
                  <span className="px-3 py-1 bg-indigo-500/10 text-indigo-400 text-sm rounded-full border border-indigo-500/20">
                    Round {game.round}
                  </span>
                )}
              </h2>
              <div className="flex gap-2">
                 {isAdmin && <span className="text-xs font-mono bg-slate-800 text-slate-400 px-2 py-1 rounded border border-slate-700">ADMIN</span>}
                 {isGameOver && <span className="text-xs font-mono bg-rose-900 text-rose-200 px-2 py-1 rounded border border-rose-700 animate-pulse">GAME OVER</span>}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 w-full lg:w-auto">
               {isAdmin && (
                 <>
                   {game.status === GameStatus.LOBBY || game.status === GameStatus.STOPPED ? (
                     <>
                      {game.status === GameStatus.STOPPED && (
                           <Button variant="secondary" onClick={handleResetGame} title="Reset all progress">
                               <RotateCcw className="w-4 h-4 mr-2 inline" /> Reset
                           </Button>
                      )}
                      <Button onClick={handleOpenStartModal} disabled={game.players.length < 3}>
                        <Play className="w-4 h-4 mr-2 inline" /> Start Game
                      </Button>
                     </>
                   ) : (
                     <>
                       {game.votingOpen ? (
                          <Button variant="danger" onClick={handleCloseVoting}>
                              <Vote className="w-4 h-4 mr-2 inline" /> Close Votes
                          </Button>
                       ) : (
                          <Button onClick={handleNextRound} disabled={isGameOver}>
                              <SkipForward className="w-4 h-4 mr-2 inline" /> Next Round
                          </Button>
                       )}
                       <Button variant="secondary" onClick={handleStopGame}>
                         <Pause className="w-4 h-4 mr-2 inline" /> Stop
                       </Button>
                     </>
                   )}
                 </>
               )}
               <Button variant="ghost" onClick={onExit} className="ml-2">
                 <LogOut className="w-4 h-4" />
               </Button>
            </div>
          </div>
          
          {/* My Role Banner */}
          {game.status === GameStatus.IN_PROGRESS && myPlayer?.role && (
            <div className={`
              w-full p-3 rounded-lg border flex items-center justify-center gap-3 shadow-lg animate-in slide-in-from-top-2
              ${myPlayer.role === PlayerRole.MAFIA ? 'bg-rose-950/50 border-rose-900/50 text-rose-200' : 
                myPlayer.role === PlayerRole.DETECTIVE ? 'bg-blue-950/50 border-blue-900/50 text-blue-200' :
                myPlayer.role === PlayerRole.ANGEL ? 'bg-yellow-950/50 border-yellow-900/50 text-yellow-200' :
                'bg-slate-800/50 border-slate-700 text-slate-300'}
            `}>
              <span className="font-semibold uppercase tracking-wider text-sm opacity-70">Your Role:</span>
              <div className="flex items-center gap-2 font-bold text-lg">
                {getRoleIcon(myPlayer.role)}
                {getRoleName(myPlayer.role)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Grid */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto">
          {game.status === GameStatus.IN_PROGRESS && (
            <div className="mb-8 text-center">
               <h3 className="text-2xl text-slate-200 font-light mb-2">
                 {isGameOver 
                    ? <span className="text-rose-500 font-bold">Endgame Reached! 3 Players Remain.</span> 
                    : game.votingOpen 
                        ? (hasVoted ? "Waiting for others..." : "Cast your vote!") 
                        : "Voting closed. Check results."}
               </h3>
            </div>
          )}

          <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
            {game.players.map(player => (
              <PlayerTile
                key={player.id}
                player={player}
                isMe={player.id === user.id}
                isSelected={game.votes[user.id] === player.id}
                onClick={() => handleVote(player.id)}
                showAdminControls={isAdmin && game.status === GameStatus.IN_PROGRESS}
                onSetStatus={(status) => setPlayerStatus(player.id, status)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Results Modal */}
      <Modal 
        isOpen={showResults} 
        onClose={() => setShowResults(false)}
        title={`Round ${game.round} Results`}
      >
        <div className="space-y-4">
          {voteResults.length === 0 ? (
            <p className="text-slate-500 text-center py-4">No votes were cast this round.</p>
          ) : (
            voteResults.map((result, idx) => (
              <div key={result.playerId} className="flex items-center justify-between p-3 bg-slate-800 rounded-lg border border-slate-700">
                 <div className="flex items-center gap-3">
                   <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center font-bold text-slate-300">
                     {idx + 1}
                   </div>
                   <span className="text-white font-medium">{result.playerName}</span>
                 </div>
                 <div className="px-3 py-1 bg-indigo-500/20 text-indigo-300 rounded-full text-sm font-bold">
                   {result.count} {result.count === 1 ? 'Vote' : 'Votes'}
                 </div>
              </div>
            ))
          )}
          
          <div className="pt-4 mt-4 border-t border-slate-800 text-center">
             <p className="text-sm text-slate-500 mb-4">Admin can now declare players Dead or Mafia before starting next round.</p>
             {isAdmin && !isGameOver && (
               <Button onClick={handleNextRound} fullWidth>Start Next Round</Button>
             )}
          </div>
        </div>
      </Modal>

      {/* Start Game Configuration Modal */}
      <Modal
        isOpen={showStartConfig}
        onClose={() => setShowStartConfig(false)}
        title="Game Setup"
      >
        <div className="space-y-6">
           <div>
             <label className="block text-sm font-medium text-slate-300 mb-2">
               Number of Mafia
             </label>
             <div className="flex items-center gap-4">
               <button 
                 onClick={() => setNumMafia(n => Math.max(1, n - 1))}
                 className="p-2 rounded bg-slate-800 hover:bg-slate-700 text-white"
               >-</button>
               <span className="text-xl font-bold w-8 text-center">{numMafia}</span>
               <button 
                 onClick={() => setNumMafia(n => Math.min(maxMafia, n + 1))}
                 className="p-2 rounded bg-slate-800 hover:bg-slate-700 text-white"
               >+</button>
             </div>
             <p className="text-xs text-slate-500 mt-2">At least 1 Mafia required.</p>
           </div>

           <div className="space-y-3">
             <label className="flex items-center justify-between p-3 rounded-lg border border-slate-700 bg-slate-800/50 cursor-pointer hover:bg-slate-800">
               <div className="flex items-center gap-3">
                 <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400">
                   <Search className="w-5 h-5" />
                 </div>
                 <div>
                   <span className="block font-medium text-white">Detective</span>
                   <span className="text-xs text-slate-400">Can investigate one player per night</span>
                 </div>
               </div>
               <input 
                 type="checkbox" 
                 checked={hasDetective} 
                 onChange={(e) => setHasDetective(e.target.checked)}
                 className="w-5 h-5 rounded border-slate-600 text-indigo-600 focus:ring-indigo-500 bg-slate-700"
               />
             </label>

             <label className="flex items-center justify-between p-3 rounded-lg border border-slate-700 bg-slate-800/50 cursor-pointer hover:bg-slate-800">
               <div className="flex items-center gap-3">
                 <div className="p-2 bg-yellow-500/20 rounded-lg text-yellow-400">
                   <Shield className="w-5 h-5" />
                 </div>
                 <div>
                   <span className="block font-medium text-white">Angel</span>
                   <span className="text-xs text-slate-400">Can save one player per night</span>
                 </div>
               </div>
               <input 
                 type="checkbox" 
                 checked={hasAngel} 
                 onChange={(e) => setHasAngel(e.target.checked)}
                 className="w-5 h-5 rounded border-slate-600 text-indigo-600 focus:ring-indigo-500 bg-slate-700"
               />
             </label>
           </div>

           <div className="pt-4 border-t border-slate-800">
             <div className="flex justify-between text-sm text-slate-400 mb-4">
               <span>Total Players: {game.players.length}</span>
               <span className={!isValidConfig ? "text-rose-500" : "text-emerald-500"}>
                 Roles Assigned: {totalSpecialRoles} Special / {game.players.length - totalSpecialRoles} Villager
               </span>
             </div>
             
             {!isValidConfig && (
               <p className="text-rose-400 text-sm mb-4 text-center">
                 Too many special roles for the number of players!
               </p>
             )}

             <Button 
                onClick={handleStartGame} 
                fullWidth 
                disabled={!isValidConfig}
             >
               Start Game
             </Button>
           </div>
        </div>
      </Modal>
    </div>
  );
};