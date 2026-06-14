import React, { useState } from 'react';
import { Play, Copy, Check, Moon, Sun, LogOut, Terminal } from 'lucide-react';
import { useStore } from '../../store';

export default function Navbar({ onRunCode, isConnected, onLeaveRoom }) {
  const { 
    roomId, 
    activeLanguage, 
    setLanguage, 
    theme, 
    toggleTheme 
  } = useStore();
  
  const [copied, setCopied] = useState(false);

  const languages = [
    { value: 'javascript', label: 'JavaScript' },
    { value: 'python', label: 'Python 3' },
    { value: 'java', label: 'Java' },
    { value: 'cpp', label: 'C++' }
  ];

  const handleCopyCode = async () => {
    try {
      const shareLink = `${window.location.origin}/room/${roomId}`;
      await navigator.clipboard.writeText(shareLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy room link:', err);
    }
  };

  const handleLanguageChange = (e) => {
    setLanguage(e.target.value);
    if (window.sendLanguageChangeFn) {
      window.sendLanguageChangeFn(e.target.value);
    }
  };

  return (
    <header className="flex h-16 w-full items-center justify-between border-b border-earthy-sand dark:border-earthy-sand/15 bg-white dark:bg-[#191d17] px-6 shadow-sm transition-colors duration-200">
      
      {/* Brand Logo */}
      <div className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-tr from-earthy-moss to-earthy-clay text-white shadow-sm">
          <Terminal className="h-5 w-5" />
        </div>
        <span className="text-lg font-bold tracking-wider text-earthy-bark dark:text-earthy-ivory">
          Collab<span className="bg-gradient-to-r from-earthy-moss to-earthy-clay bg-clip-text text-transparent">Code</span>
        </span>
      </div>

      {/* Action Controls */}
      <div className="flex items-center gap-4">
        
        {/* Language Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-earthy-bark/60 dark:text-earthy-ivory/60 uppercase tracking-wider hidden md:inline">Language:</span>
          <select
            value={activeLanguage}
            onChange={handleLanguageChange}
            className="rounded-lg border border-earthy-sand dark:border-earthy-sand/20 bg-earthy-linen dark:bg-earthy-shadow px-3 py-1.5 text-xs text-earthy-bark dark:text-earthy-ivory font-bold focus:outline-none focus:border-earthy-moss cursor-pointer"
          >
            {languages.map((lang) => (
              <option key={lang.value} value={lang.value}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        {/* Room Link Share */}
        <div className="flex items-center gap-1 rounded-lg border border-earthy-sand dark:border-earthy-sand/20 bg-earthy-linen dark:bg-earthy-shadow px-2.5 py-1 text-earthy-bark dark:text-earthy-ivory">
          <span className="text-[10px] font-bold text-earthy-bark/50 dark:text-earthy-ivory/50 uppercase mr-1 hidden sm:inline">Room Link:</span>
          <span className="text-xs font-bold font-mono tracking-widest text-earthy-clay dark:text-earthy-sage pl-1">{roomId}</span>
          <button
            onClick={handleCopyCode}
            title={copied ? "Link Copied!" : "Copy Room Share Link"}
            className="ml-2 flex h-6 w-6 items-center justify-center rounded hover:bg-earthy-sand dark:hover:bg-earthy-dark text-earthy-bark/40 hover:text-earthy-bark dark:text-earthy-ivory/40 dark:hover:text-earthy-ivory transition-colors"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Network status */}
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-earthy-sand/65 dark:border-earthy-sand/15 bg-earthy-linen dark:bg-earthy-shadow text-xs font-medium">
          <span className={`h-2.5 w-2.5 rounded-full ${isConnected ? 'bg-[#7E8F74] animate-pulse' : 'bg-red-500'}`} />
          <span className="text-earthy-bark/60 dark:text-earthy-ivory/60 font-semibold text-[10px] uppercase tracking-wider hidden sm:inline">
            {isConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>

        {/* Dark Mode toggle */}
        <button
          onClick={toggleTheme}
          title="Toggle Light/Dark Theme"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-earthy-sand dark:border-earthy-sand/20 bg-earthy-linen dark:bg-earthy-shadow text-earthy-bark/70 dark:text-earthy-ivory/70 hover:text-earthy-bark dark:hover:text-earthy-ivory transition-colors"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>

        {/* Leave Room session button */}
        <button
          onClick={onLeaveRoom}
          title="Leave Room Session"
          className="flex h-9 items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-800/40 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/40 px-3 text-xs font-bold transition-all duration-200 active:scale-95"
        >
          <LogOut className="h-3.5 w-3.5" />
          Leave
        </button>

        {/* Run code trigger */}
        <button
          onClick={onRunCode}
          className="flex h-9 items-center gap-2 rounded-lg bg-earthy-moss hover:bg-earthy-moss/90 px-4 text-xs font-bold text-white transition-all shadow-md shadow-earthy-moss/10 active:scale-95"
        >
          <Play className="h-4 w-4 fill-white" />
          Run
        </button>

      </div>
    </header>
  );
}
