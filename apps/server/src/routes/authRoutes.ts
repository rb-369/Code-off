// ==========================================
// Code Off - Authentication Routes
// ==========================================

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authService } from '../services/authService';

export const authRouter = Router();

const registerSchema = z
  .object({
    email: z.string().email('Please enter a valid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    username: z.string().min(2).max(24).optional(),
  })
  .strict();

const loginSchema = z
  .object({
    emailOrUsername: z.string().min(1, 'Email or username is required'),
    password: z.string().min(1, 'Password is required'),
  })
  .strict();

const oauthSchema = z
  .object({
    provider: z.enum(['github', 'google']),
    code: z.string().optional(),
    email: z.string().email().optional(),
    username: z.string().optional(),
    avatarUrl: z.string().url().optional().or(z.literal('')),
    oauthId: z.string().optional(),
  })
  .strict();

// ------------------------------------------
// 1. Email / Password Registration
// ------------------------------------------
authRouter.post('/register', async (req: Request, res: Response) => {
  const parseResult = registerSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: parseResult.error.issues[0]?.message || 'Invalid registration details',
      issues: parseResult.error.issues,
    });
  }

  try {
    const authResponse = await authService.register(parseResult.data);
    return res.status(201).json(authResponse);
  } catch (err: any) {
    if (err.message === 'EMAIL_EXISTS') {
      return res.status(409).json({
        error: 'EMAIL_EXISTS',
        message: 'An account with this email address already exists.',
      });
    }
    return res.status(500).json({
      error: 'SERVER_ERROR',
      message: 'Failed to create account. Please try again.',
    });
  }
});

// ------------------------------------------
// 2. Email / Password Login
// ------------------------------------------
authRouter.post('/login', async (req: Request, res: Response) => {
  const parseResult = loginSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: parseResult.error.issues[0]?.message || 'Invalid login details',
      issues: parseResult.error.issues,
    });
  }

  try {
    const authResponse = await authService.login(parseResult.data);
    return res.status(200).json(authResponse);
  } catch (err: any) {
    if (err.message === 'INVALID_CREDENTIALS') {
      return res.status(401).json({
        error: 'INVALID_CREDENTIALS',
        message: 'Invalid email/username or password.',
      });
    }
    return res.status(500).json({
      error: 'SERVER_ERROR',
      message: 'Authentication failed. Please try again.',
    });
  }
});

// ------------------------------------------
// 3. OAuth Login / Mock Callback (GitHub & Google)
// ------------------------------------------
authRouter.post('/oauth', async (req: Request, res: Response) => {
  const parseResult = oauthSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: parseResult.error.issues[0]?.message || 'Invalid OAuth parameters',
      issues: parseResult.error.issues,
    });
  }

  try {
    const { provider, email, username, avatarUrl, oauthId } = parseResult.data;
    const authResponse = await authService.oauthLogin({
      provider,
      email,
      username,
      avatarUrl: avatarUrl || undefined,
      oauthId,
    });
    return res.status(200).json(authResponse);
  } catch {
    return res.status(500).json({
      error: 'SERVER_ERROR',
      message: 'OAuth authorization failed. Please try again.',
    });
  }
});

// ------------------------------------------
// 4. Session Verification (GET /me)
// ------------------------------------------
authRouter.get('/me', async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Authentication token missing or malformed',
    });
  }

  const token = authHeader.substring(7);
  const payload = authService.verifyToken(token);
  if (!payload) {
    return res.status(401).json({
      error: 'INVALID_TOKEN',
      message: 'Session has expired or is invalid',
    });
  }

  try {
    const user = await authService.getUserById(payload.sub);
    if (!user) {
      return res.status(404).json({
        error: 'USER_NOT_FOUND',
        message: 'Account no longer exists',
      });
    }
    return res.status(200).json({ user, token });
  } catch {
    return res.status(500).json({
      error: 'SERVER_ERROR',
      message: 'Failed to retrieve user profile',
    });
  }
});

// ------------------------------------------
// 5. Logout
// ------------------------------------------
authRouter.post('/logout', (_req: Request, res: Response) => {
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});
