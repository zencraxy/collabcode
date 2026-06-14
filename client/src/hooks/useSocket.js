import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useStore } from '../store';

// Retrieve socket connection url from vite config environment
const SOCKET_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

// Singleton instance to prevent socket leak on React hot reloads
export const socket = io(SOCKET_URL, {
  autoConnect: false,
  withCredentials: true
});

/**
 * Socket.io state synchronization hook.
 */
export function useSocket() {
  const [isConnected, setIsConnected] = useState(socket.connected);
  const { 
    setUsers, 
    setRoomId, 
    setLanguage, 
    setCode, 
    setRevision, 
    addMessage,
    setUserInfo,
    setRemoteCursor,
    removeRemoteCursor
  } = useStore();

  useEffect(() => {
    function onConnect() {
      setIsConnected(true);
      console.log('[Socket] Connected to server');
    }

    // Force updates on disconnect
    function onDisconnect() {
      setIsConnected(false);
      console.log('[Socket] Disconnected from server');
    }

    function onRoomJoined(data) {
      const { roomId, self, users, code, language, revision } = data;
      const store = useStore.getState();
      store.setRoomId(roomId);
      store.setUserInfo({ userId: self.userId, username: self.username, userColor: self.color });
      store.setUsers(users);
      store.setCode(code);
      store.setLanguage(language);
      store.setRevision(revision);
    }

    function onUserJoined({ user }) {
      // Append the new user to state safely
      useStore.setState((state) => {
        const exists = state.users.some(u => u.userId === user.userId || u.socketId === user.socketId);
        return {
          users: exists ? state.users : [...state.users, user]
        };
      });
    }

    function onUserLeft({ user }) {
      // Filter out user from store list and wipe their remote cursor decoration
      useStore.setState((state) => ({
        users: state.users.filter(u => u.userId !== user.userId)
      }));
      useStore.getState().removeRemoteCursor(user.userId);
    }

    function onUserUpdated({ user }) {
      // Update collaborator info dynamically
      useStore.setState((state) => ({
        users: state.users.map((u) => u.userId === user.userId ? { ...u, username: user.username } : u)
      }));
    }

    function onLanguageChange({ language }) {
      useStore.getState().setLanguage(language);
    }

    function onChatMessage(message) {
      useStore.getState().addMessage(message);
    }

    function onCursorMove({ cursorPosition }) {
      const { userId, line, column, username, color } = cursorPosition;
      useStore.getState().setRemoteCursor(userId, { line, column, username, color });
    }

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('room-joined', onRoomJoined);
    socket.on('user-joined', onUserJoined);
    socket.on('user-left', onUserLeft);
    socket.on('user-updated', onUserUpdated);
    socket.on('language-change', onLanguageChange);
    socket.on('chat-message', onChatMessage);
    socket.on('cursor-move', onCursorMove);

    // Initial connection activation
    if (socket.connected) {
      setIsConnected(true);
    } else {
      socket.connect();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('room-joined', onRoomJoined);
      socket.off('user-joined', onUserJoined);
      socket.off('user-left', onUserLeft);
      socket.off('user-updated', onUserUpdated);
      socket.off('language-change', onLanguageChange);
      socket.off('chat-message', onChatMessage);
      socket.off('cursor-move', onCursorMove);
    };
  }, []);

  const joinRoom = (roomId, username, userId) => {
    socket.emit('join-room', { roomId, username, userId });
  };

  const leaveRoom = (roomId) => {
    socket.emit('leave-room', { roomId });
    useStore.getState().resetRoom();
  };

  const sendLanguageChange = (roomId, language) => {
    socket.emit('language-change', { roomId, language });
  };

  const sendChatMessage = (roomId, text) => {
    const { userId, username, userColor } = useStore.getState();
    socket.emit('chat-message', {
      roomId,
      message: {
        userId,
        username,
        text,
        color: userColor
      }
    });
  };

  const updateUsername = (roomId, username) => {
    socket.emit('update-username', { roomId, username });
    useStore.getState().setUserInfo({ username });
  };

  return {
    socket,
    isConnected,
    joinRoom,
    leaveRoom,
    sendLanguageChange,
    sendChatMessage,
    updateUsername
  };
}
