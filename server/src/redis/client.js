const Redis = require('ioredis');
require('dotenv').config();

const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
let redis = null;
let useFallback = false;

// Graceful fallback in-memory database
const memoryDb = {
  rooms: {} // roomId: { code, language, revision, history: {}, users: {} }
};

const getMemoryRoom = (roomId) => {
  if (!memoryDb.rooms[roomId]) {
    memoryDb.rooms[roomId] = {
      code: '',
      language: 'javascript',
      revision: 0,
      history: {},
      users: {}
    };
  }
  return memoryDb.rooms[roomId];
};

try {
  console.log(`[Redis] Connecting to ${REDIS_URL}...`);
  redis = new Redis(REDIS_URL, {
    maxRetriesPerRequest: 1,
    retryStrategy(times) {
      console.warn(`[Redis] Connection attempt ${times} failed. Falling back to in-memory store.`);
      useFallback = true;
      return null; // Stop retrying, use fallback
    }
  });

  redis.on('error', (err) => {
    // Suppress spamming logs, but flag fallback
    if (!useFallback) {
      console.error('[Redis] Connection Error:', err.message);
      useFallback = true;
    }
  });

  redis.on('connect', () => {
    console.log('[Redis] Successfully connected to Redis server');
    useFallback = false;
  });
} catch (error) {
  console.error('[Redis] Failed to initialize Redis client. Using in-memory fallback.', error);
  useFallback = true;
}

// Helper methods with fallback implementation
const client = {
  async getRoomCode(roomId) {
    if (useFallback) {
      return getMemoryRoom(roomId).code;
    }
    return (await redis.get(`room:${roomId}:code`)) || '';
  },

  async setRoomCode(roomId, code) {
    if (useFallback) {
      getMemoryRoom(roomId).code = code;
      return;
    }
    await redis.set(`room:${roomId}:code`, code);
  },

  async getRoomLanguage(roomId) {
    if (useFallback) {
      return getMemoryRoom(roomId).language;
    }
    return (await redis.get(`room:${roomId}:language`)) || 'javascript';
  },

  async setRoomLanguage(roomId, language) {
    if (useFallback) {
      getMemoryRoom(roomId).language = language;
      return;
    }
    await redis.set(`room:${roomId}:language`, language);
  },

  async getRoomRevision(roomId) {
    if (useFallback) {
      return getMemoryRoom(roomId).revision;
    }
    const rev = await redis.get(`room:${roomId}:revision`);
    return rev ? parseInt(rev, 10) : 0;
  },

  async setRoomRevision(roomId, revision) {
    if (useFallback) {
      getMemoryRoom(roomId).revision = revision;
      return;
    }
    await redis.set(`room:${roomId}:revision`, revision);
  },

  async incrementRoomRevision(roomId) {
    if (useFallback) {
      const room = getMemoryRoom(roomId);
      room.revision += 1;
      return room.revision;
    }
    return await redis.incr(`room:${roomId}:revision`);
  },

  async addRoomHistoryOp(roomId, revision, op) {
    if (useFallback) {
      const room = getMemoryRoom(roomId);
      room.history[revision] = JSON.stringify(op);
      return;
    }
    await redis.hset(`room:${roomId}:history`, revision.toString(), JSON.stringify(op));
  },

  async getRoomHistory(roomId, startRevision) {
    if (useFallback) {
      const room = getMemoryRoom(roomId);
      const history = [];
      let rev = startRevision;
      while (room.history[rev] !== undefined) {
        history.push(JSON.parse(room.history[rev]));
        rev++;
      }
      return history;
    }
    const rawHistory = await redis.hgetall(`room:${roomId}:history`);
    const historyKeys = Object.keys(rawHistory)
      .map(k => parseInt(k, 10))
      .filter(k => k >= startRevision)
      .sort((a, b) => a - b);
    
    return historyKeys.map(k => JSON.parse(rawHistory[k.toString()]));
  },

  async addUserToRoom(roomId, userId, username, color, socketId) {
    const userMeta = { userId, username, color, socketId };
    if (useFallback) {
      const room = getMemoryRoom(roomId);
      room.users[socketId] = JSON.stringify(userMeta);
      return userMeta;
    }
    await redis.hset(`room:${roomId}:users`, socketId, JSON.stringify(userMeta));
    return userMeta;
  },

  async removeUserFromRoom(roomId, socketId) {
    if (useFallback) {
      const room = getMemoryRoom(roomId);
      const userStr = room.users[socketId];
      if (userStr) {
        delete room.users[socketId];
        return JSON.parse(userStr);
      }
      return null;
    }
    const userStr = await redis.hget(`room:${roomId}:users`, socketId);
    if (userStr) {
      await redis.hdel(`room:${roomId}:users`, socketId);
      return JSON.parse(userStr);
    }
    return null;
  },

  async updateUserInRoom(roomId, socketId, username) {
    if (useFallback) {
      const room = getMemoryRoom(roomId);
      const userStr = room.users[socketId];
      if (userStr) {
        const user = JSON.parse(userStr);
        user.username = username;
        room.users[socketId] = JSON.stringify(user);
        return user;
      }
      return null;
    }
    const userStr = await redis.hget(`room:${roomId}:users`, socketId);
    if (userStr) {
      const user = JSON.parse(userStr);
      user.username = username;
      await redis.hset(`room:${roomId}:users`, socketId, JSON.stringify(user));
      return user;
    }
    return null;
  },

  async getRoomUsers(roomId) {
    if (useFallback) {
      const room = getMemoryRoom(roomId);
      return Object.values(room.users).map(u => JSON.parse(u));
    }
    const rawUsers = await redis.hgetall(`room:${roomId}:users`);
    return Object.values(rawUsers).map(u => JSON.parse(u));
  },

  async clearRoom(roomId) {
    if (useFallback) {
      delete memoryDb.rooms[roomId];
      return;
    }
    await redis.del(
      `room:${roomId}:code`,
      `room:${roomId}:language`,
      `room:${roomId}:revision`,
      `room:${roomId}:history`,
      `room:${roomId}:users`
    );
  }
};

module.exports = client;
