import crypto from 'crypto';
import { prisma, AccountType as DbAccountType } from '@code-off/db';
import {
  AccountType,
  UserSession,
  AuthResponse,
  RegisterPayload,
  LoginPayload,
  OAuthPayload,
} from '@code-off/shared';

const JWT_SECRET = process.env.JWT_SECRET || 'code-off-secret-jwt-key-2026-production';
const JWT_EXPIRES_IN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// In-memory fallback registry for offline / test environments
interface StoredUser {
  id: string;
  username: string;
  email: string | null;
  passwordHash: string | null;
  avatarUrl: string | null;
  oauthProvider: string | null;
  oauthId: string | null;
  accountType: AccountType;
  trophies: number;
  highestTrophies: number;
  mmr: number;
  createdAt: Date;
  updatedAt: Date;
}

export class AuthService {
  private inMemoryUsers: Map<string, StoredUser> = new Map();

  constructor() {
    // Seed default admin/demo accounts in memory
    const demoSalt = crypto.randomBytes(16).toString('hex');
    const demoHash = crypto.scryptSync('password123', demoSalt, 64).toString('hex');
    const demoUser: StoredUser = {
      id: 'usr_demo_01',
      username: 'Grandmaster#001',
      email: 'demo@code-off.dev',
      passwordHash: `${demoSalt}:${demoHash}`,
      avatarUrl: null,
      oauthProvider: null,
      oauthId: null,
      accountType: AccountType.REGISTERED,
      trophies: 1540,
      highestTrophies: 1600,
      mmr: 1520,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.inMemoryUsers.set(demoUser.id, demoUser);
  }

  // ==========================================
  // Cryptographic Helpers
  // ==========================================

  public hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${hash}`;
  }

  public verifyPassword(password: string, combinedHash: string): boolean {
    const parts = combinedHash.split(':');
    if (parts.length !== 2) return false;
    const [salt, expectedHash] = parts;
    const computedHash = crypto.scryptSync(password, salt, 64).toString('hex');
    const a = Buffer.from(computedHash, 'hex');
    const b = Buffer.from(expectedHash, 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  public createToken(user: { id: string; username: string; email?: string | null; accountType: AccountType }): string {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const now = Date.now();
    const payload = Buffer.from(
      JSON.stringify({
        sub: user.id,
        username: user.username,
        email: user.email,
        accountType: user.accountType,
        iat: Math.floor(now / 1000),
        exp: Math.floor((now + JWT_EXPIRES_IN_MS) / 1000),
      })
    ).toString('base64url');

    const signature = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(`${header}.${payload}`)
      .digest('base64url');

    return `${header}.${payload}.${signature}`;
  }

  public verifyToken(token: string): { sub: string; username: string; email?: string; accountType: AccountType } | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const [header, payload, signature] = parts;

      const expectedSig = crypto
        .createHmac('sha256', JWT_SECRET)
        .update(`${header}.${payload}`)
        .digest('base64url');

      if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))) {
        return null;
      }

      const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      if (decoded.exp && decoded.exp * 1000 < Date.now()) {
        return null; // Expired
      }
      return decoded;
    } catch {
      return null;
    }
  }

  // ==========================================
  // Authentication Actions
  // ==========================================

  public async register(payload: RegisterPayload): Promise<AuthResponse> {
    const email = payload.email.trim().toLowerCase();
    const password = payload.password;
    let username = payload.username?.trim();

    if (!username) {
      const emailPrefix = email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '');
      const callsign = (emailPrefix.slice(0, 8) || 'Operator') + '#' + Math.random().toString(36).substring(2, 6).toUpperCase();
      username = callsign;
    }

    // 1. Try Prisma Database if configured and not test mode
    if (process.env.DATABASE_URL && process.env.NODE_ENV !== 'test') {
      try {
        const existingByEmail = await prisma.user.findUnique({ where: { email } });
        if (existingByEmail) {
          throw new Error('EMAIL_EXISTS');
        }

        const existingByUsername = await prisma.user.findUnique({ where: { username } });
        if (existingByUsername) {
          username = `${username}_${Math.floor(Math.random() * 900 + 100)}`;
        }

        const passwordHash = this.hashPassword(password);
        const newUser = await prisma.user.create({
          data: {
            username,
            email,
            passwordHash,
            accountType: DbAccountType.REGISTERED,
            trophies: 1200,
            highestTrophies: 1200,
            mmr: 1200.0,
          },
        });

        const userSession: UserSession = {
          id: newUser.id,
          username: newUser.username,
          email: newUser.email,
          avatarUrl: newUser.avatarUrl,
          accountType: AccountType.REGISTERED,
          trophies: newUser.trophies,
          mmr: newUser.mmr,
        };

        const token = this.createToken(userSession);
        return { user: userSession, token };
      } catch (err: any) {
        if (err.message === 'EMAIL_EXISTS') throw err;
        // Fall back to in-memory store if DB unreachable
      }
    }

    // 2. Fallback in-memory storage (for tests & detached mode)
    for (const u of this.inMemoryUsers.values()) {
      if (u.email && u.email.toLowerCase() === email) {
        throw new Error('EMAIL_EXISTS');
      }
    }

    let candidateUsername = username;
    while ([...this.inMemoryUsers.values()].some((u) => u.username === candidateUsername)) {
      candidateUsername = `${username}_${Math.floor(Math.random() * 900 + 100)}`;
    }

    const id = 'usr_' + crypto.randomUUID().slice(0, 8);
    const passwordHash = this.hashPassword(password);
    const stored: StoredUser = {
      id,
      username: candidateUsername,
      email,
      passwordHash,
      avatarUrl: null,
      oauthProvider: null,
      oauthId: null,
      accountType: AccountType.REGISTERED,
      trophies: 1200,
      highestTrophies: 1200,
      mmr: 1200.0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.inMemoryUsers.set(id, stored);

    const userSession: UserSession = {
      id: stored.id,
      username: stored.username,
      email: stored.email,
      avatarUrl: stored.avatarUrl,
      accountType: AccountType.REGISTERED,
      trophies: stored.trophies,
      mmr: stored.mmr,
    };

    const token = this.createToken(userSession);
    return { user: userSession, token };
  }

  public async login(payload: LoginPayload): Promise<AuthResponse> {
    const ident = payload.emailOrUsername.trim().toLowerCase();
    const password = payload.password;

    // 1. Try Prisma Database if configured
    if (process.env.DATABASE_URL && process.env.NODE_ENV !== 'test') {
      try {
        const user = await prisma.user.findFirst({
          where: {
            OR: [
              { email: { equals: ident, mode: 'insensitive' } },
              { username: { equals: ident, mode: 'insensitive' } },
            ],
          },
        });

        if (user && user.passwordHash) {
          const isValid = this.verifyPassword(password, user.passwordHash);
          if (!isValid) {
            throw new Error('INVALID_CREDENTIALS');
          }

          const userSession: UserSession = {
            id: user.id,
            username: user.username,
            email: user.email,
            avatarUrl: user.avatarUrl,
            accountType: user.accountType === DbAccountType.REGISTERED ? AccountType.REGISTERED : AccountType.GUEST,
            trophies: user.trophies,
            mmr: user.mmr,
          };

          const token = this.createToken(userSession);
          return { user: userSession, token };
        }
      } catch (err: any) {
        if (err.message === 'INVALID_CREDENTIALS') throw err;
      }
    }

    // 2. In-memory check
    for (const u of this.inMemoryUsers.values()) {
      const match =
        (u.email && u.email.toLowerCase() === ident) ||
        u.username.toLowerCase() === ident;

      if (match) {
        if (!u.passwordHash || !this.verifyPassword(password, u.passwordHash)) {
          throw new Error('INVALID_CREDENTIALS');
        }

        const userSession: UserSession = {
          id: u.id,
          username: u.username,
          email: u.email,
          avatarUrl: u.avatarUrl,
          accountType: u.accountType,
          trophies: u.trophies,
          mmr: u.mmr,
        };

        const token = this.createToken(userSession);
        return { user: userSession, token };
      }
    }

    throw new Error('INVALID_CREDENTIALS');
  }

  public async oauthLogin(payload: OAuthPayload): Promise<AuthResponse> {
    const provider = payload.provider;
    const email = payload.email ? payload.email.trim().toLowerCase() : `${provider}_${Math.random().toString(36).substring(2, 8)}@code-off.auth`;
    const oauthId = payload.oauthId || `${provider}_id_${Math.random().toString(36).substring(2, 10)}`;
    const username = payload.username || `${provider === 'github' ? 'Octo' : 'Goog'}Combatant#${Math.floor(Math.random() * 9000 + 1000)}`;
    const avatarUrl = payload.avatarUrl || null;

    // 1. Try Prisma Database if configured
    if (process.env.DATABASE_URL && process.env.NODE_ENV !== 'test') {
      try {
        let user = await prisma.user.findFirst({
          where: {
            OR: [
              { email },
              { AND: [{ oauthProvider: provider }, { oauthId }] },
            ],
          },
        });

        if (!user) {
          user = await prisma.user.create({
            data: {
              username,
              email,
              avatarUrl,
              oauthProvider: provider,
              oauthId,
              accountType: DbAccountType.REGISTERED,
              trophies: 1200,
              highestTrophies: 1200,
              mmr: 1200.0,
            },
          });
        }

        const userSession: UserSession = {
          id: user.id,
          username: user.username,
          email: user.email,
          avatarUrl: user.avatarUrl,
          oauthProvider: user.oauthProvider,
          accountType: AccountType.REGISTERED,
          trophies: user.trophies,
          mmr: user.mmr,
        };

        const token = this.createToken(userSession);
        return { user: userSession, token };
      } catch {
        // Fall back to in-memory
      }
    }

    // 2. In-memory check
    for (const u of this.inMemoryUsers.values()) {
      if ((u.email && u.email.toLowerCase() === email) || (u.oauthProvider === provider && u.oauthId === oauthId)) {
        const userSession: UserSession = {
          id: u.id,
          username: u.username,
          email: u.email,
          avatarUrl: u.avatarUrl,
          oauthProvider: u.oauthProvider,
          accountType: AccountType.REGISTERED,
          trophies: u.trophies,
          mmr: u.mmr,
        };
        const token = this.createToken(userSession);
        return { user: userSession, token };
      }
    }

    const id = 'usr_' + crypto.randomUUID().slice(0, 8);
    const stored: StoredUser = {
      id,
      username,
      email,
      passwordHash: null,
      avatarUrl,
      oauthProvider: provider,
      oauthId,
      accountType: AccountType.REGISTERED,
      trophies: 1200,
      highestTrophies: 1200,
      mmr: 1200.0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.inMemoryUsers.set(id, stored);

    const userSession: UserSession = {
      id: stored.id,
      username: stored.username,
      email: stored.email,
      avatarUrl: stored.avatarUrl,
      oauthProvider: stored.oauthProvider,
      accountType: AccountType.REGISTERED,
      trophies: stored.trophies,
      mmr: stored.mmr,
    };

    const token = this.createToken(userSession);
    return { user: userSession, token };
  }

  public async getUserById(userId: string): Promise<UserSession | null> {
    if (process.env.DATABASE_URL && process.env.NODE_ENV !== 'test') {
      try {
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (user) {
          return {
            id: user.id,
            username: user.username,
            email: user.email,
            avatarUrl: user.avatarUrl,
            oauthProvider: user.oauthProvider,
            accountType: user.accountType === DbAccountType.REGISTERED ? AccountType.REGISTERED : AccountType.GUEST,
            trophies: user.trophies,
            mmr: user.mmr,
          };
        }
      } catch {}
    }

    const stored = this.inMemoryUsers.get(userId);
    if (!stored) return null;
    return {
      id: stored.id,
      username: stored.username,
      email: stored.email,
      avatarUrl: stored.avatarUrl,
      oauthProvider: stored.oauthProvider,
      accountType: stored.accountType,
      trophies: stored.trophies,
      mmr: stored.mmr,
    };
  }
}

export const authService = new AuthService();
