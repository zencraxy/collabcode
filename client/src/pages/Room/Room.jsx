import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useStore } from '../../store';
import { useSocket } from '../../hooks/useSocket';
import { useEditorSync } from '../../hooks/useEditorSync';
import { useCursorTracking } from '../../hooks/useCursorTracking';

import Navbar from '../../components/Navbar/Navbar';
import Editor from '../../components/Editor/Editor';
import UserList from '../../components/UserList/UserList';
import Chat from '../../components/Chat/Chat';
import Terminal from '../../components/Terminal/Terminal';
import { executeCode } from '../../services/api';

export default function Room() {
  const { roomId } = useParams();
  const navigate = useNavigate();

  const { 
    userId, 
    username, 
    setUserInfo,
    resetRoom,
    activeLanguage 
  } = useStore();

  // Setup Socket Connection
  const { 
    isConnected, 
    joinRoom, 
    leaveRoom, 
    sendLanguageChange, 
    sendChatMessage 
  } = useSocket();

  // Monaco editor references
  const [editor, setEditor] = useState(null);
  const [monaco, setMonaco] = useState(null);

  // Bind collaborative edit sync hooks
  useEditorSync(editor, monaco);
  
  // Bind cursor location tracking decorations
  useCursorTracking(editor, monaco);

  // Auto-generate nickname if not present (for guest link joining)
  useEffect(() => {
    if (!username) {
      const generatedUserId = `user_${Math.random().toString(36).substring(2, 9)}`;
      const adjectives = ['Curious', 'Clever', 'Swift', 'Bright', 'Nimble', 'Bold', 'Warm', 'Sage', 'Mossy', 'Clay'];
      const nouns = ['Coder', 'Developer', 'Hacker', 'Ninja', 'Guru', 'Pioneer', 'Wizard', 'Architect', 'Samurai'];
      const randomAdj = adjectives[Math.floor(Math.random() * adjectives.length)];
      const randomNoun = nouns[Math.floor(Math.random() * nouns.length)];
      const randomNum = Math.floor(100 + Math.random() * 900);
      const generatedUsername = `${randomAdj}${randomNoun}${randomNum}`;

      setUserInfo({
        userId: generatedUserId,
        username: generatedUsername,
        userColor: ''
      });
    }
  }, [username, setUserInfo]);

  // Establish socket room join on credential mount
  useEffect(() => {
    if (roomId && username && userId) {
      joinRoom(roomId, username, userId);
      
      // Mount global reference for language select
      window.sendLanguageChangeFn = (lang) => {
        sendLanguageChange(roomId, lang);
      };
    }

    return () => {
      if (roomId && username) {
        leaveRoom(roomId);
      }
      window.sendLanguageChangeFn = null;
    };
  }, [roomId, username, userId]);

  // Terminal toggle state
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);

  const {
    code,
    setRunning,
    setOutput,
    setMetrics
  } = useStore();

  const handleRunCode = async () => {
    setIsTerminalOpen(true);
    setRunning(true);
    setOutput([{ text: 'Compiling and executing code...', type: 'system' }]);
    setMetrics(null, null);

    try {
      const result = await executeCode(code, activeLanguage);
      const lines = [];
      
      if (result.compile_output) {
        lines.push({ text: result.compile_output, type: 'stderr' });
      }
      if (result.stdout) {
        lines.push({ text: result.stdout, type: 'stdout' });
      }
      if (result.stderr) {
        lines.push({ text: result.stderr, type: 'stderr' });
      }

      if (lines.length === 0 && result.status?.id === 3) {
        lines.push({ text: 'Program completed with no output (Exit code 0)', type: 'system' });
      } else if (result.status?.id !== 3 && lines.length === 0) {
        lines.push({ text: `Execution failed: ${result.status?.description || 'Unknown error'}`, type: 'stderr' });
      }

      setOutput(lines);
      
      // Map execution metrics
      const execTime = result.time ? Math.round(parseFloat(result.time) * 1000) : null;
      const execMem = result.memory ? parseInt(result.memory, 10) : null;
      setMetrics(execTime, execMem);
      
    } catch (err) {
      setOutput([{ text: `Execution Error: ${err.message}`, type: 'stderr' }]);
      setMetrics(null, null);
    } finally {
      setRunning(false);
    }
  };

  const handleLeaveRoom = () => {
    if (roomId) {
      leaveRoom(roomId);
    }
    navigate('/');
  };

  return (
    <div className="flex h-screen w-screen flex-col bg-[#FAF7F2] text-[#2C2520] dark:bg-[#161914] dark:text-[#E5E0D8] overflow-hidden transition-colors">
      
      {/* 1. Header Navigation Bar */}
      <Navbar 
        isConnected={isConnected} 
        onRunCode={handleRunCode} 
        onLeaveRoom={handleLeaveRoom}
      />

      {/* 2. Main split body */}
      <div className="relative flex flex-1 w-full overflow-hidden">
        
        {/* Left Section: Monaco Editor (70% width) */}
        <div className="relative flex-[7] h-full flex flex-col border-r border-earthy-sand dark:border-earthy-sand/15 bg-earthy-linen dark:bg-earthy-dark overflow-hidden">
          
          <Editor onEditorMount={(ed, mon) => {
            setEditor(ed);
            setMonaco(mon);
          }} />

          {/* Sliding Output Terminal */}
          <Terminal 
            isOpen={isTerminalOpen} 
            onClose={() => setIsTerminalOpen(false)} 
          />
        </div>

        {/* Right Section: Sidebar chat & Users (30% width) */}
        <div className="flex-[3] h-full flex flex-col min-w-[280px] max-w-[420px] bg-white dark:bg-[#191d17] border-l border-earthy-sand dark:border-earthy-sand/10">
          <UserList />
          <Chat onSendMessage={(text) => sendChatMessage(roomId, text)} />
        </div>

      </div>



    </div>
  );
}
