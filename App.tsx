import React, { useEffect, useState } from 'react';
import { Game, User } from './types';
import { STORAGE_KEY_USER, STORAGE_KEY_GAMES } from './constants';
import { Login } from './views/Login';
import { Lobby } from './views/Lobby';
import { GameRoom } from './views/GameRoom';
import { getGames } from './services/gameStore';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [currentGameId, setCurrentGameId] = useState<string | null>(null);
  const [games, setGames] = useState<Record<string, Game>>({});

  // Initialize User from Storage
  useEffect(() => {
    const storedUser = localStorage.getItem(STORAGE_KEY_USER);
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  // Initialize Games, set up listener, and polling
  useEffect(() => {
    const loadGames = () => setGames(getGames());

    // Initial load
    loadGames();

    // Listener for cross-tab sync
    const handleStorageChange = (e: StorageEvent | Event) => {
      // If it's a StorageEvent, only update if the key matches
      if (e instanceof StorageEvent) {
        if (e.key === STORAGE_KEY_GAMES) {
          loadGames();
        }
        return;
      }
      // If it's a custom event (storage_local_update), always update
      loadGames();
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('storage_local_update', handleStorageChange);

    // Polling interval to ensure consistency (handles race conditions/missed events)
    const intervalId = setInterval(loadGames, 1000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('storage_local_update', handleStorageChange);
      clearInterval(intervalId);
    };
  }, []);

  // URL Hash routing for game joining
  useEffect(() => {
    const handleHashChange = () => {
       const hash = window.location.hash;
       if (hash.startsWith('#game/')) {
         const id = hash.replace('#game/', '');
         if (games[id]) {
           setCurrentGameId(id);
         }
       } else {
         setCurrentGameId(null);
       }
    };

    window.addEventListener('hashchange', handleHashChange);
    handleHashChange(); // Check on mount
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [games]);

  const handleJoinGame = (gameId: string) => {
    window.location.hash = `game/${gameId}`;
  };

  const handleExitGame = () => {
    window.location.hash = '';
  };

  if (!user) {
    return <Login onLogin={setUser} />;
  }

  if (currentGameId && games[currentGameId]) {
    return (
      <GameRoom 
        user={user} 
        game={games[currentGameId]} 
        onExit={handleExitGame} 
      />
    );
  }

  return (
    <Lobby 
      user={user} 
      games={games} 
      onJoin={handleJoinGame} 
    />
  );
}