import { create } from 'zustand';

// Slices grouped by application feature areas
const createUserSlice = (set) => ({
  userId: '',
  username: '',
  userColor: '',
  setUserInfo: (info) => set((state) => ({ ...state, ...info })),
});

const createRoomSlice = (set) => ({
  roomId: '',
  users: [], // Array of { userId, username, color, socketId }
  activeLanguage: 'javascript',
  code: '',
  revision: 0,
  remoteCursors: {}, // Map of userId -> { line, column, username, color }
  setRoomId: (roomId) => set({ roomId }),
  setUsers: (users) => set({ users }),
  setLanguage: (activeLanguage) => set({ activeLanguage }),
  setCode: (code) => set({ code }),
  setRevision: (revision) => set({ revision }),
  setRemoteCursor: (userId, cursor) => set((state) => ({
    remoteCursors: {
      ...state.remoteCursors,
      [userId]: cursor
    }
  })),
  removeRemoteCursor: (userId) => set((state) => {
    const updated = { ...state.remoteCursors };
    delete updated[userId];
    return { remoteCursors: updated };
  }),
  resetRoom: () => set({ 
    roomId: '', 
    users: [], 
    activeLanguage: 'javascript', 
    code: '', 
    revision: 0,
    remoteCursors: {} 
  }),
});

const createChatSlice = (set) => ({
  messages: [], // Array of { id, username, text, timestamp, color }
  addMessage: (msg) => set((state) => ({ messages: [...state.messages, msg] })),
  clearMessages: () => set({ messages: [] }),
});

const createTerminalSlice = (set) => ({
  isRunning: false,
  output: [], // Array of { text, type: 'stdout' | 'stderr' | 'system' }
  executionTime: null,
  memoryUsage: null,
  setRunning: (isRunning) => set({ isRunning }),
  setOutput: (output) => set({ output }),
  addOutputLine: (line) => set((state) => ({ output: [...state.output, line] })),
  setMetrics: (time, memory) => set({ executionTime: time, memoryUsage: memory }),
  clearTerminal: () => set({ output: [], executionTime: null, memoryUsage: null, isRunning: false }),
});

const createThemeSlice = (set) => ({
  theme: 'dark', // Dark is the default
  setTheme: (theme) => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    set({ theme });
  },
  toggleTheme: () => set((state) => {
    const nextTheme = state.theme === 'dark' ? 'light' : 'dark';
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    return { theme: nextTheme };
  }),
});

// Main combined store hook
export const useStore = create((...a) => ({
  ...createUserSlice(...a),
  ...createRoomSlice(...a),
  ...createChatSlice(...a),
  ...createTerminalSlice(...a),
  ...createThemeSlice(...a),
}));
