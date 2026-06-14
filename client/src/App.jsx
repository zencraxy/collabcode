import React, { useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing/Landing';
import Room from './pages/Room/Room';
import { useStore } from './store';

function App() {
  const { theme, setTheme } = useStore();

  useEffect(() => {
    // Initialise default theme preference
    const savedTheme = localStorage.getItem('theme') || 'dark';
    if (setTheme) {
      setTheme(savedTheme);
    } else {
      // Fallback if setTheme is not loaded
      if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }, [setTheme]);

  return (
    <div className="min-h-screen w-screen bg-slate-900 text-slate-100 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-200">
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/room/:roomId" element={<Room />} />
      </Routes>
    </div>
  );
}

export default App;
