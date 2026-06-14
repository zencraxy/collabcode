# CollabCode 🚀

CollabCode is a high-performance, real-time collaborative code editor that enables multiple developers to write, edit, and compile code in the browser simultaneously.

Features include **real-time synchronization (powered by an Operational Transformation engine)**, cursor tracking with colorized badges, integrated group chats, multi-language support (JavaScript, Python, Java, C++), and in-browser code compilation using Judge0 CE.

---

## Workspace Structure

```bash
CollabCode/
├── client/          # Vite + React Client SPA
│   ├── src/
│   │   ├── components/  # Monaco Editor, Chat, UserList, Terminal, Navbar
│   │   ├── hooks/       # useSocket, useEditorSync, useCursorTracking
│   │   ├── store/       # Sliced Zustand global store
│   │   └── services/    # Judge0 execution API client
│   └── vercel.json  # Client deployment overrides
└── server/          # Node.js + Express + Socket.io Server
    ├── src/
    │   ├── socket/      # Websocket handlers & cleanup routines
    │   ├── redis/       # Redis database adapter (with RAM database fallback)
    │   └── utils/       # Server OT reconciliation utilities
    ├── index.js     # Server entry point
    └── Dockerfile   # Deployment containerization script
```

---

## Getting Started

### Prerequisites

- **Node.js**: Version 18+
- **Redis (Optional)**: A Redis instance running at `127.0.0.1:6379`.
  - To launch Redis quickly using Docker:
    ```bash
    docker run -d -p 6379:6379 --name collab-redis redis
    ```
  - *Note: If Redis is unavailable, the server automatically degrades to a robust in-memory Javascript store, keeping the collaborative editor fully operational.*

---

## Environment Configuration

Create `.env` configuration files inside their respective folders.

### Server Config (`server/.env`)

```env
PORT=5000
CLIENT_URL=http://localhost:5173
REDIS_URL=redis://127.0.0.1:6379
```

### Client Config (`client/.env`)

```env
VITE_BACKEND_URL=http://localhost:5000

# Judge0 CE RapidAPI Configuration (Optional)
# If omitted, CollabCode falls back to a simulated executor for testing.
VITE_JUDGE0_API_KEY=your_rapid_api_key_here
VITE_JUDGE0_API_HOST=judge0-ce.p.rapidapi.com
VITE_JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com
```

---

## Local Development Execution

All npm packages are already pre-installed on this system. To run the development instances:

### 1. Launch the Server

Navigate to the `server` directory and run nodemon:
```bash
cd server
npm run dev
```
The server will boot on `http://localhost:5000`.

### 2. Launch the Client

Navigate to the `client` directory and start the Vite development server:
```bash
cd client
npm run dev
```
The application will launch on `http://localhost:5173`. Open two browser windows side-by-side to test real-time typing conflicts and live cursor paths!
