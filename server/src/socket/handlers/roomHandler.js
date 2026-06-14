const db = require('../../redis/client');
const ot = require('../../utils/ot');

const COLORS = [
  '#EF4444', // Red
  '#F97316', // Orange
  '#F59E0B', // Amber
  '#10B981', // Emerald
  '#06B6D4', // Cyan
  '#3B82F6', // Blue
  '#6366F1', // Indigo
  '#A855F7'  // Purple
];

/**
 * Assign a color to a new user. Tries to pick an unused color, falls back to random.
 * @param {Array} currentUsers 
 */
function assignColor(currentUsers) {
  const usedColors = currentUsers.map(u => u.color);
  for (const color of COLORS) {
    if (!usedColors.includes(color)) {
      return color;
    }
  }
  // Fallback to random color from the palette
  return COLORS[Math.floor(Math.random() * COLORS.length)];
}

module.exports = (io, socket) => {
  // 1. Join Room Handler
  socket.on('join-room', async ({ roomId, username, userId }) => {
    try {
      if (!roomId || !username || !userId) {
        return socket.emit('error', { message: 'Invalid room credentials' });
      }

      console.log(`[Socket] User ${username} (${userId}) requesting to join Room ${roomId}`);
      
      // Join Socket.io room
      socket.join(roomId);

      // Get current users in room to assign a unique color
      const currentUsers = await db.getRoomUsers(roomId);
      const color = assignColor(currentUsers);

      // Add user to Redis list
      const userMeta = await db.addUserToRoom(roomId, userId, username, color, socket.id);

      // Track the active room on socket object for cleanup on disconnect
      socket.activeRoomId = roomId;

      // Get current code document details
      let code = await db.getRoomCode(roomId);
      let language = await db.getRoomLanguage(roomId);
      let revision = await db.getRoomRevision(roomId);

      // Initialize room values if this is the first user
      if (currentUsers.length === 0 && !code) {
        code = '// Welcome to CollabCode! Write code together in real-time.\n\nconsole.log("Hello, World!");\n';
        language = 'javascript';
        revision = 0;
        await db.setRoomCode(roomId, code);
        await db.setRoomLanguage(roomId, language);
        await db.setRoomRevision(roomId, revision);
      }

      // Fetch all users in the room now
      const allUsers = await db.getRoomUsers(roomId);

      // Send join confirmation and full state to the joined user
      socket.emit('room-joined', {
        roomId,
        self: userMeta,
        users: allUsers,
        code,
        language,
        revision
      });

      // Broadcast join event to all other users in the room
      socket.to(roomId).emit('user-joined', { user: userMeta });

      console.log(`[Socket] User ${username} successfully joined Room ${roomId}. Total: ${allUsers.length}`);
    } catch (err) {
      console.error('[Socket] join-room error:', err);
      socket.emit('error', { message: 'Failed to join room' });
    }
  });

  // 2. Code Change Handler with Operational Transformation
  socket.on('code-change', async ({ roomId, revision: clientRevision, changes, userId }) => {
    try {
      if (!roomId || clientRevision === undefined || !changes || !userId) return;

      // Fetch active room metadata
      const serverRevision = await db.getRoomRevision(roomId);
      let doc = await db.getRoomCode(roomId);

      let transformedChanges = [...changes];

      if (clientRevision < serverRevision) {
        // CONCURRENT TYPING DETECTED!
        // Client sent changes based on an older revision. Transform these changes against operations applied in-between.
        console.log(`[OT] Concurrent type: Room ${roomId} (Client Rev: ${clientRevision}, Server Rev: ${serverRevision})`);
        
        const historyOps = await db.getRoomHistory(roomId, clientRevision);
        
        // Transform the incoming operations list against the intervening history
        for (const historyItem of historyOps) {
          transformedChanges = ot.transformList(
            transformedChanges, 
            historyItem.changes, 
            userId, 
            historyItem.userId
          );
        }
      }

      // Apply the transformed operations sequentially to the server master document
      for (const op of transformedChanges) {
        doc = ot.applyOp(doc, op);
      }

      // Save updated code and increment the revision count in Redis
      await db.setRoomCode(roomId, doc);
      const newRevision = await db.incrementRoomRevision(roomId);

      // Save this operation list into the history log at the prior server revision
      await db.addRoomHistoryOp(roomId, serverRevision, {
        revision: serverRevision,
        userId,
        changes: transformedChanges
      });

      // Broadcast the transformed edit to all other users in the room
      socket.to(roomId).emit('code-change', {
        changes: transformedChanges,
        revision: newRevision,
        userId // sender id
      });

      // Send acknowledgement / synchronization confirmation to the sender
      socket.emit('code-change-ack', {
        revision: newRevision,
        originalChanges: changes,
        transformedChanges
      });

    } catch (err) {
      console.error('[Socket] code-change error:', err);
    }
  });

  // 3. Cursor Move Handler
  socket.on('cursor-move', ({ roomId, cursorPosition }) => {
    if (!roomId || !cursorPosition) return;
    // Broadcast cursor position to all other users in the room
    socket.to(roomId).emit('cursor-move', { cursorPosition });
  });

  // 4. Language Change Handler
  socket.on('language-change', async ({ roomId, language }) => {
    try {
      if (!roomId || !language) return;
      
      await db.setRoomLanguage(roomId, language);
      // Broadcast language change to all users in the room
      io.to(roomId).emit('language-change', { language });
      console.log(`[Socket] Room ${roomId} language changed to ${language}`);
    } catch (err) {
      console.error('[Socket] language-change error:', err);
    }
  });

  // 5. Chat Message Handler
  socket.on('chat-message', ({ roomId, message }) => {
    if (!roomId || !message) return;

    const fullMessage = {
      id: `${socket.id}-${Date.now()}`,
      userId: message.userId,
      username: message.username,
      text: message.text,
      color: message.color,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    io.to(roomId).emit('chat-message', fullMessage);
  });

  // 5.5 Update Username Handler
  socket.on('update-username', async ({ roomId, username }) => {
    try {
      if (!roomId || !username) return;
      const updatedUser = await db.updateUserInRoom(roomId, socket.id, username);
      if (updatedUser) {
        io.to(roomId).emit('user-updated', { user: updatedUser });
        console.log(`[Socket] User ${socket.id} in room ${roomId} changed name to ${username}`);
      }
    } catch (err) {
      console.error('[Socket] update-username error:', err);
    }
  });

  // 6. User Leave Handler
  socket.on('leave-room', async ({ roomId }) => {
    try {
      if (!roomId) return;
      socket.leave(roomId);
      
      const removedUser = await db.removeUserFromRoom(roomId, socket.id);
      if (removedUser) {
        socket.to(roomId).emit('user-left', { user: removedUser });
        console.log(`[Socket] User ${removedUser.username} left room ${roomId}`);
        
        // Clean up room if empty
        const remainingUsers = await db.getRoomUsers(roomId);
        if (remainingUsers.length === 0) {
          await db.clearRoom(roomId);
          console.log(`[Redis] Cleaned up empty room: ${roomId}`);
        }
      }
    } catch (err) {
      console.error('[Socket] leave-room error:', err);
    }
  });
};
