import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { SOCKET_EVENTS } from '@code-off/shared';
import { submissionRouter } from './routes/submissionRoutes';
import { authRouter } from './routes/authRoutes';
import { judgeService } from './services/judgeService';
import { rateLimiter, submissionRateLimiter } from './services/submissionRateLimiter';
import { ALLOWED_LANGUAGES, JUDGE_LIMITS } from './config/judgeConfig';
import { setupBattleSockets } from './sockets/battleSocketHandler';
import { matchmakerService } from './services/matchmakerService';
import { battleRoomManager } from './services/battleRoomManager';
import { battleResolutionService } from './services/battleResolutionService';
import { antiCheatService } from './services/antiCheatService';
import { prisma } from '@code-off/db';

dotenv.config();

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 4000;

const rawClientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:3000';
const configuredOrigins = rawClientOrigin
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

export const isOriginAllowed = (
  origin: string | undefined,
  callback: (err: Error | null, allow?: boolean) => void
) => {
  if (!origin) return callback(null, true);
  const cleanOrigin = origin.replace(/\/$/, '');
  const isExplicitlyAllowed = configuredOrigins.includes(cleanOrigin) || configuredOrigins.includes('*');
  const isVercelDeploy = cleanOrigin.endsWith('.vercel.app');
  const isRenderDeploy = cleanOrigin.endsWith('.onrender.com');
  const isLocalhost = cleanOrigin.startsWith('http://localhost:') || cleanOrigin.startsWith('http://127.0.0.1:');

  if (isExplicitlyAllowed || isVercelDeploy || isRenderDeploy || isLocalhost) {
    return callback(null, true);
  }
  return callback(null, false);
};

app.use(
  cors({
    origin: isOriginAllowed,
    methods: ['GET', 'POST'],
    credentials: true,
  })
);
app.use(express.json());

// Health check endpoint
app.get('/health', async (_req: express.Request, res: express.Response) => {
  let dbStatus = 'unconfigured';
  let problemCount: number | undefined;

  if (process.env.DATABASE_URL) {
    try {
      problemCount = await prisma.problem.count();
      dbStatus = 'connected';
    } catch (err: any) {
      dbStatus = `error: ${err.message}`;
    }
  }

  res.json({
    status: 'ok',
    database: {
      status: dbStatus,
      problemCount,
    },
    timestamp: new Date().toISOString(),
  });
});

// REST API routes
app.use('/api', submissionRouter);
app.use('/api/auth', authRouter);

const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: isOriginAllowed,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  transports: ['polling', 'websocket'],
  allowEIO3: true,
});

// Wire up real-time battle arena sockets
const battleSockets = setupBattleSockets(io);

if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, () => {
    console.log(`[Server] Code Off API & Socket.IO running on port ${PORT}`);
  });
}

export {
  app,
  server,
  io,
  submissionRouter,
  judgeService,
  rateLimiter,
  submissionRateLimiter,
  ALLOWED_LANGUAGES,
  JUDGE_LIMITS,
  setupBattleSockets,
  battleSockets,
  matchmakerService,
  battleRoomManager,
  battleResolutionService,
  antiCheatService,
};
