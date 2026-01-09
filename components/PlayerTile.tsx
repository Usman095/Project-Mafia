import React from 'react';
import { Player, PlayerStatus, PlayerRole } from '../types';
import { AVATAR_BASE_URL } from '../constants';
import { Skull, Siren, CheckCircle2, User as UserIcon, Shield, Search, AlertTriangle } from 'lucide-react';

interface PlayerTileProps {
  player: Player;
  isSelected?: boolean;
  onClick?: () => void;
  showAdminControls?: boolean;
  onSetStatus?: (status: PlayerStatus) => void;
  isMe?: boolean;
}

export const PlayerTile: React.FC<PlayerTileProps> = ({ 
  player, 
  isSelected, 
  onClick, 
  showAdminControls,
  onSetStatus,
  isMe
}) => {
  const isDead = player.status === PlayerStatus.DEAD;
  const isMafia = player.status === PlayerStatus.MAFIA; // Publicly declared mafia
  const isAlive = player.status === PlayerStatus.ALIVE;
  
  // Secret role display (only visible to self)
  const role = player.role;
  const showRoleIcon = isMe && isAlive && role;

  return (
    <div className="relative group">
      <div 
        onClick={() => isAlive && onClick && onClick()}
        className={`
          relative overflow-hidden rounded-xl border-2 transition-all duration-300
          flex flex-col items-center p-4 bg-slate-800/50 backdrop-blur-sm
          ${isSelected ? 'border-indigo-500 shadow-[0_0_20px_rgba(99,102,241,0.3)] bg-slate-800' : 'border-slate-700 hover:border-slate-600'}
          ${isDead ? 'opacity-50 grayscale border-slate-800 bg-slate-900' : ''}
          ${isMafia ? 'border-rose-500/50' : ''}
          ${isAlive && onClick ? 'cursor-pointer hover:scale-[1.02]' : 'cursor-default'}
        `}
      >
        <div className="relative w-20 h-20 mb-3">
          <img 
            src={`${AVATAR_BASE_URL}/${player.name}/200`} 
            alt={player.name}
            className={`w-full h-full rounded-full object-cover border-4 ${isMafia ? 'border-rose-500' : isDead ? 'border-slate-600' : 'border-emerald-500'}`}
          />
          {isDead && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-full">
              <Skull className="w-8 h-8 text-slate-300" />
            </div>
          )}
          {isMafia && !isDead && (
             <div className="absolute -top-1 -right-1 bg-rose-600 p-1 rounded-full border-2 border-slate-900 z-10">
               <Siren className="w-3 h-3 text-white" />
             </div>
          )}
          
          {/* Private Role Badge (Only visible to me) */}
          {showRoleIcon && (
             <div className={`
               absolute -bottom-1 -right-1 p-1.5 rounded-full border-2 border-slate-900 z-10
               ${role === PlayerRole.MAFIA ? 'bg-rose-500 text-white' : 
                 role === PlayerRole.DETECTIVE ? 'bg-blue-500 text-white' :
                 role === PlayerRole.ANGEL ? 'bg-yellow-500 text-black' : 
                 'bg-slate-500 text-white'}
             `} title={`You are a ${role}`}>
               {role === PlayerRole.MAFIA && <AlertTriangle className="w-4 h-4" />}
               {role === PlayerRole.DETECTIVE && <Search className="w-4 h-4" />}
               {role === PlayerRole.ANGEL && <Shield className="w-4 h-4" />}
               {role === PlayerRole.VILLAGER && <UserIcon className="w-4 h-4" />}
             </div>
          )}

          {isSelected && (
            <div className="absolute inset-0 flex items-center justify-center bg-indigo-500/30 rounded-full animate-pulse">
              <CheckCircle2 className="w-8 h-8 text-white drop-shadow-lg" />
            </div>
          )}
        </div>
        
        <div className="text-center w-full">
          <h3 className="font-bold text-white truncate px-2">{player.name} {isMe && '(You)'}</h3>
          <p className="text-xs uppercase tracking-wider font-semibold mt-1">
            {isDead ? <span className="text-slate-500">Eliminated</span> : 
             isMafia ? <span className="text-rose-400">Declared Mafia</span> : 
             <span className="text-emerald-400">Alive</span>}
          </p>
        </div>
      </div>

      {/* Admin Overlay Controls */}
      {showAdminControls && isAlive && (
        <div className="absolute -bottom-2 left-0 right-0 flex justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
          <button 
            onClick={(e) => { e.stopPropagation(); onSetStatus?.(PlayerStatus.DEAD); }}
            className="p-2 bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white rounded-full shadow-lg border border-slate-600"
            title="Declare Dead"
          >
            <Skull className="w-4 h-4" />
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); onSetStatus?.(PlayerStatus.MAFIA); }}
            className="p-2 bg-rose-900 hover:bg-rose-800 text-rose-200 hover:text-white rounded-full shadow-lg border border-rose-700"
            title="Declare Mafia"
          >
            <Siren className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};