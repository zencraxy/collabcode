import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Terminal, Code, Users, Plus, ArrowRight, Sparkles } from 'lucide-react';
import { useStore } from '../../store';

export default function Landing() {
  const navigate = useNavigate();
  const setUserInfo = useStore((state) => state.setUserInfo);
  const theme = useStore((state) => state.theme);
  
  const [usernameInput, setUsernameInput] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Generates a developer-friendly 6-character Room Code (e.g. CX49D2)
  const generateRoomCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const handleCreateNewRoom = () => {
    const newCode = generateRoomCode();
    setRoomCodeInput(newCode);
    setErrorMsg('');
  };

  const handleJoinRoom = (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!usernameInput.trim()) {
      setErrorMsg('Please enter a username');
      return;
    }
    if (!roomCodeInput.trim()) {
      setErrorMsg('Please enter or create a room code');
      return;
    }

    const cleanRoomCode = roomCodeInput.trim().toUpperCase();
    const cleanUsername = usernameInput.trim();

    // Generate unique user ID for session mapping
    const generatedUserId = `user_${Math.random().toString(36).substring(2, 9)}`;

    // Store in Zustand
    setUserInfo({
      userId: generatedUserId,
      username: cleanUsername,
      userColor: '' // Let the server assign color
    });

    // Navigate to Room page
    navigate(`/room/${cleanRoomCode}`);
  };

  return (
    <div className="relative flex min-h-screen w-screen flex-col items-center justify-center overflow-hidden bg-earthy-linen bg-gradient-to-br from-earthy-linen via-earthy-linen to-earthy-sand/35 px-4 text-earthy-bark dark:bg-earthy-dark dark:from-earthy-dark dark:via-earthy-dark dark:to-earthy-shadow dark:text-earthy-ivory transition-colors duration-200">
      
      {/* Decorative Organic Blurs */}
      <div className="absolute top-1/4 left-1/4 h-[35rem] w-[35rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-earthy-moss/5 dark:bg-earthy-sage/5 blur-[120px]" />
      <div className="absolute bottom-1/4 right-1/4 h-[35rem] w-[35rem] translate-x-1/2 translate-y-1/2 rounded-full bg-earthy-clay/5 blur-[120px]" />

      <div className="z-10 w-full max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
        
        {/* Left column: Branding & Details */}
        <div className="text-left space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-earthy-moss/30 dark:border-earthy-sage/30 bg-earthy-moss/10 dark:bg-earthy-sage/10 text-earthy-moss dark:text-earthy-sage text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5" />
            Real-time coding workspace
          </div>
          
          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight">
            Collab<span className="bg-gradient-to-r from-earthy-moss to-earthy-clay bg-clip-text text-transparent">Code</span>
          </h1>
          
          <p className="text-base text-earthy-bark/70 dark:text-earthy-ivory/70 leading-relaxed max-w-md">
            Write, execute, and compile code collaboratively with your team in real-time. Share code, see live cursors, and run output instantly.
          </p>

          {/* Feature badges */}
          <div className="grid grid-cols-2 gap-5 pt-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-earthy-moss/10 dark:bg-earthy-sage/10 border border-earthy-moss/20 dark:border-earthy-sage/20 text-earthy-moss dark:text-earthy-sage">
                <Code className="h-5 w-5" />
              </div>
              <span className="font-semibold text-sm">Monaco Editor</span>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-earthy-clay/10 border border-earthy-clay/20 text-earthy-clay">
                <Users className="h-5 w-5" />
              </div>
              <span className="font-semibold text-sm">Live Cursors</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-earthy-moss/10 dark:bg-earthy-sage/10 border border-earthy-moss/20 dark:border-earthy-sage/20 text-earthy-moss dark:text-earthy-sage">
                <Terminal className="h-5 w-5" />
              </div>
              <span className="font-semibold text-sm">Code Execution</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-earthy-clay/10 border border-earthy-clay/20 text-earthy-clay">
                <Sparkles className="h-5 w-5" />
              </div>
              <span className="font-semibold text-sm">OT Sync Engine</span>
            </div>
          </div>
        </div>

        {/* Right column: Card UI */}
        <div className="w-full">
          <div className="glass border border-earthy-sand dark:border-earthy-sand/10 rounded-2xl shadow-2xl p-8 space-y-6 transition-colors">
            <div className="text-center md:text-left">
              <h2 className="text-2xl font-bold">Join or Create Room</h2>
              <p className="text-earthy-bark/70 dark:text-earthy-ivory/60 text-xs mt-1">Get started by setting your handle</p>
            </div>

            {errorMsg && (
              <div className="p-3 text-xs bg-red-500/10 border border-red-500/20 rounded-lg text-red-600 dark:text-red-400">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleJoinRoom} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-earthy-bark/70 dark:text-earthy-ivory/60">Username</label>
                <input
                  type="text"
                  maxLength={15}
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="e.g. dev_octocat"
                  className="w-full rounded-lg bg-white dark:bg-earthy-shadow border border-earthy-sand dark:border-earthy-sand/20 px-4 py-3 text-sm text-earthy-bark dark:text-earthy-ivory placeholder-earthy-sand/60 focus:outline-none focus:border-earthy-moss transition-colors"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold uppercase tracking-wider text-earthy-bark/70 dark:text-earthy-ivory/60">Room Code</label>
                  <button
                    type="button"
                    onClick={handleCreateNewRoom}
                    className="text-xs font-semibold text-earthy-clay hover:opacity-85 transition-opacity flex items-center gap-1"
                  >
                    <Plus className="h-3 w-3" />
                    Create New
                  </button>
                </div>
                <input
                  type="text"
                  maxLength={10}
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value)}
                  placeholder="Enter 6-char Room Code"
                  className="w-full rounded-lg bg-white dark:bg-earthy-shadow border border-earthy-sand dark:border-earthy-sand/20 px-4 py-3 text-sm text-earthy-bark dark:text-earthy-ivory uppercase tracking-widest placeholder-normal placeholder-earthy-sand/60 focus:outline-none focus:border-earthy-moss transition-colors"
                />
              </div>

              <button
                type="submit"
                className="w-full mt-6 bg-gradient-to-r from-earthy-moss to-earthy-clay hover:opacity-90 text-white font-bold rounded-lg px-4 py-3 text-sm transition-all duration-200 shadow-md shadow-earthy-moss/10 flex items-center justify-center gap-2"
              >
                Join Collaborative Session
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
}
