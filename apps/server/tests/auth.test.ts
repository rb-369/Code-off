import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/index';
import { AccountType } from '@code-off/shared';

describe('Auth API & Service', () => {
  const uniquePrefix = `test_${Date.now()}`;
  const testUser = {
    email: `${uniquePrefix}@example.com`,
    password: 'securePassword123',
    username: `Duelist_${Math.floor(Math.random() * 8999 + 1000)}`,
  };

  let authToken = '';

  it('1. registers a new user successfully', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(testUser);

    expect(res.status).toBe(201);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe(testUser.email);
    expect(res.body.user.username).toBe(testUser.username);
    expect(res.body.user.accountType).toBe(AccountType.REGISTERED);
    expect(res.body.user.trophies).toBe(1200);
    expect(res.body.token).toBeDefined();
    expect(typeof res.body.token).toBe('string');

    authToken = res.body.token;
  });

  it('2. rejects registration with duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: testUser.email,
        password: 'anotherPassword99',
        username: 'SomeoneElse',
      });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('EMAIL_EXISTS');
  });

  it('3. rejects registration with invalid payload', async () => {
    const resShortPass = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'valid@example.com',
        password: '123',
      });
    expect(resShortPass.status).toBe(400);

    const resBadEmail = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'not-an-email',
        password: 'validPassword123',
      });
    expect(resBadEmail.status).toBe(400);
  });

  it('4. logs in with email and password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        emailOrUsername: testUser.email,
        password: testUser.password,
      });

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBeDefined();
    expect(res.body.user.email).toBe(testUser.email);
    expect(res.body.token).toBeDefined();
  });

  it('5. logs in with username and password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        emailOrUsername: testUser.username,
        password: testUser.password,
      });

    expect(res.status).toBe(200);
    expect(res.body.user.username).toBe(testUser.username);
    expect(res.body.token).toBeDefined();
  });

  it('6. rejects login with wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        emailOrUsername: testUser.email,
        password: 'wrongPasswordXYZ',
      });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('INVALID_CREDENTIALS');
  });

  it('7. authenticates OAuth sign-in (GitHub & Google)', async () => {
    const githubRes = await request(app)
      .post('/api/auth/oauth')
      .send({
        provider: 'github',
        email: `octo_${Date.now()}@users.noreply.github.com`,
        username: 'octocat_warrior',
        avatarUrl: 'https://avatars.githubusercontent.com/u/583231',
        oauthId: 'gh_987654321',
      });

    expect(githubRes.status).toBe(200);
    expect(githubRes.body.user.oauthProvider).toBe('github');
    expect(githubRes.body.token).toBeDefined();

    const googleRes = await request(app)
      .post('/api/auth/oauth')
      .send({
        provider: 'google',
        email: `google_${Date.now()}@gmail.com`,
        username: 'GoogleCoder',
        oauthId: 'goog_123456789',
      });

    expect(googleRes.status).toBe(200);
    expect(googleRes.body.user.oauthProvider).toBe('google');
  });

  it('8. verifies session with GET /api/auth/me', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(testUser.email);
    expect(res.body.user.username).toBe(testUser.username);
  });

  it('9. rejects GET /api/auth/me with invalid or missing token', async () => {
    const missing = await request(app).get('/api/auth/me');
    expect(missing.status).toBe(401);

    const tampered = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.fake.token');
    expect(tampered.status).toBe(401);
  });

  it('10. logs out cleanly', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
