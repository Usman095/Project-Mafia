import React, { useState } from 'react';
import { User } from '../types';
import { Button } from '../components/Button';
import { UserCircle2 } from 'lucide-react';
import { STORAGE_KEY_USER } from '../constants';

interface LoginProps {
  onLogin: (user: User) => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const user: User = {
      id: crypto.randomUUID(),
      name: name.trim()
    };
    
    // Persist for next session
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
    onLogin(user);
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950">
      <div className="max-w-md w-full bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-8 rounded-2xl shadow-2xl animate-in slide-in-from-bottom-10 fade-in duration-500">
        <div className="text-center mb-8">
          <div className="mx-auto w-16 h-16 bg-indigo-500/10 rounded-full flex items-center justify-center mb-4 border border-indigo-500/20">
            <UserCircle2 className="w-10 h-10 text-indigo-400" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Welcome to Mafia</h1>
          <p className="text-slate-400">Enter your identity to begin</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">Display Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all placeholder:text-slate-600"
              placeholder="e.g. Don Corleone"
              autoFocus
            />
          </div>
          <Button type="submit" fullWidth disabled={!name.trim()}>
            Enter the Underworld
          </Button>
        </form>
      </div>
    </div>
  );
};