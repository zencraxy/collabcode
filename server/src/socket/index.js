const db = require('../redis/client');
const registerRoomHandlers = require('./handlers/roomHandler');

/**
 * Bootstrap Socket.io namespaces and connection routing
 * @param {import('socket.io').Server} io 
 */
module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log(`[Socket] User connected: ${socket.id}`);

    // Register modular feature handlers
    registerRoomHandlers(io, socket);

    // Disconnection cleanup logic
    socket.on('disconnect', async () => {
      console.log(`[Socket] User disconnected: ${socket.id}`);
      
      const roomId = socket.activeRoomId;
      if (roomId) {
        try {
          // Remove the user from the room lists in database
          const removedUser = await db.removeUserFromRoom(roomId, socket.id);
          if (removedUser) {
            // Inform other clients that the user departed
            socket.to(roomId).emit('user-left', { user: removedUser });
            console.log(`[Socket] Cleaned up user ${removedUser.username} from Room ${roomId}`);

            // If the room has no users left, drop the keys entirely
            const remaining = await db.getRoomUsers(roomId);
            if (remaining.length === 0) {
              await db.clearRoom(roomId);
              console.log(`[Redis] Room ${roomId} is empty. Deleted room keys.`);
            }
          }
        } catch (err) {
          console.error(`[Socket] Error cleaning up disconnected user:`, err.message);
        }
      }
    });
  });
};
