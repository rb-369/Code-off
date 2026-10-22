import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MatchStatus, ResultVerdict, AccountType } from '@prisma/client';
import { createGuestUser, resolveMatchTransaction } from '../src/queries';

describe('Database Queries & Transactions', () => {
  describe('createGuestUser', () => {
    it('creates a guest user with 24-hour TTL, 0 trophies, and 1200.0 MMR', async () => {
      const mockCreate = vi.fn().mockImplementation(async ({ data }) => ({
        id: 'user-guest-123',
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));

      const mockClient = {
        user: { create: mockCreate },
      };

      const beforeTime = Date.now();
      const guest = await createGuestUser('Brawler#9999', mockClient);
      const afterTime = Date.now();

      expect(mockCreate).toHaveBeenCalledTimes(1);
      const passedData = mockCreate.mock.calls[0][0].data;

      expect(passedData.username).toBe('Brawler#9999');
      expect(passedData.accountType).toBe(AccountType.GUEST);
      expect(passedData.trophies).toBe(0);
      expect(passedData.highestTrophies).toBe(0);
      expect(passedData.mmr).toBe(1200.0);

      // Verify 24h TTL
      const expiry = new Date(passedData.sessionExpiry).getTime();
      const expectedMinExpiry = beforeTime + 24 * 60 * 60 * 1000 - 1000;
      const expectedMaxExpiry = afterTime + 24 * 60 * 60 * 1000 + 1000;
      expect(expiry).toBeGreaterThanOrEqual(expectedMinExpiry);
      expect(expiry).toBeLessThanOrEqual(expectedMaxExpiry);
    });
  });

  describe('resolveMatchTransaction', () => {
    let mockTx: any;
    let mockPrisma: any;

    beforeEach(() => {
      mockTx = {
        match: {
          findUnique: vi.fn(),
          update: vi.fn(),
        },
        user: {
          update: vi.fn(),
        },
        ratingHistory: {
          createMany: vi.fn(),
        },
      };

      mockPrisma = {
        $transaction: vi.fn(async (callback: any) => callback(mockTx)),
      };
    });

    it('successfully resolves an ACTIVE match atomically', async () => {
      const mockMatch = {
        id: 'match-1',
        status: MatchStatus.ACTIVE,
        playerAId: 'user-p1',
        playerBId: 'user-p2',
        playerA: {
          id: 'user-p1',
          trophies: 200,
          highestTrophies: 200,
          mmr: 1200.0,
        },
        playerB: {
          id: 'user-p2',
          trophies: 180,
          highestTrophies: 210,
          mmr: 1190.0,
        },
      };

      mockTx.match.findUnique.mockResolvedValue(mockMatch);
      mockTx.match.update.mockResolvedValue({
        ...mockMatch,
        status: MatchStatus.COMPLETED,
        verdict: ResultVerdict.PLAYER_A_WIN,
        winnerId: 'user-p1',
      });
      mockTx.user.update.mockResolvedValue({});
      mockTx.ratingHistory.createMany.mockResolvedValue({ count: 2 });

      const result = await resolveMatchTransaction(
        {
          matchId: 'match-1',
          verdict: ResultVerdict.PLAYER_A_WIN,
          winnerId: 'user-p1',
          p1TrophyDelta: 30,
          p2TrophyDelta: -20,
          p1MmrDelta: 16.5,
          p2MmrDelta: -16.5,
        },
        mockPrisma
      );

      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
      expect(result.resolved).toBe(true);
      expect(result.p1NewTrophies).toBe(230);
      expect(result.p2NewTrophies).toBe(160);
      expect(result.p1NewMmr).toBe(1216.5);
      expect(result.p2NewMmr).toBe(1173.5);

      // Verify match transition
      expect(mockTx.match.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'match-1' },
          data: expect.objectContaining({
            status: MatchStatus.COMPLETED,
            verdict: ResultVerdict.PLAYER_A_WIN,
            winnerId: 'user-p1',
            p1TrophyDelta: 30,
            p2TrophyDelta: -20,
            p1MmrDelta: 16.5,
            p2MmrDelta: -16.5,
          }),
        })
      );

      // Verify player A update (new highest trophies)
      expect(mockTx.user.update).toHaveBeenCalledWith({
        where: { id: 'user-p1' },
        data: {
          trophies: 230,
          highestTrophies: 230,
          mmr: 1216.5,
        },
      });

      // Verify player B update (highest trophies preserved at 210)
      expect(mockTx.user.update).toHaveBeenCalledWith({
        where: { id: 'user-p2' },
        data: {
          trophies: 160,
          highestTrophies: 210,
          mmr: 1173.5,
        },
      });

      // Verify audit logs in RatingHistory
      expect(mockTx.ratingHistory.createMany).toHaveBeenCalledWith({
        data: [
          {
            userId: 'user-p1',
            matchId: 'match-1',
            trophiesBefore: 200,
            trophiesAfter: 230,
            mmrBefore: 1200.0,
            mmrAfter: 1216.5,
            algorithmVersion: 'ELO_V1',
          },
          {
            userId: 'user-p2',
            matchId: 'match-1',
            trophiesBefore: 180,
            trophiesAfter: 160,
            mmrBefore: 1190.0,
            mmrAfter: 1173.5,
            algorithmVersion: 'ELO_V1',
          },
        ],
      });
    });

    it('clamps trophies to minimum 0 when delta is greater than current trophies', async () => {
      const mockMatch = {
        id: 'match-2',
        status: MatchStatus.JUDGING,
        playerAId: 'user-p1',
        playerBId: 'user-p2',
        playerA: { id: 'user-p1', trophies: 10, highestTrophies: 50, mmr: 1200.0 },
        playerB: { id: 'user-p2', trophies: 5, highestTrophies: 10, mmr: 1150.0 },
      };

      mockTx.match.findUnique.mockResolvedValue(mockMatch);
      mockTx.match.update.mockResolvedValue({});
      mockTx.user.update.mockResolvedValue({});
      mockTx.ratingHistory.createMany.mockResolvedValue({ count: 2 });

      const result = await resolveMatchTransaction(
        {
          matchId: 'match-2',
          verdict: ResultVerdict.PLAYER_A_WIN,
          winnerId: 'user-p1',
          p1TrophyDelta: 20,
          p2TrophyDelta: -30, // exceeds current 5 trophies
          p1MmrDelta: 10,
          p2MmrDelta: -10,
        },
        mockPrisma
      );

      expect(result.resolved).toBe(true);
      expect(result.p2NewTrophies).toBe(0); // clamped to 0

      expect(mockTx.user.update).toHaveBeenCalledWith({
        where: { id: 'user-p2' },
        data: {
          trophies: 0,
          highestTrophies: 10,
          mmr: 1140.0,
        },
      });
    });

    it('is idempotent when match is already COMPLETED', async () => {
      const mockMatch = {
        id: 'match-already-done',
        status: MatchStatus.COMPLETED,
        verdict: ResultVerdict.PLAYER_A_WIN,
      };

      mockTx.match.findUnique.mockResolvedValue(mockMatch);

      const result = await resolveMatchTransaction(
        {
          matchId: 'match-already-done',
          verdict: ResultVerdict.PLAYER_A_WIN,
          winnerId: 'user-p1',
          p1TrophyDelta: 30,
          p2TrophyDelta: -20,
        },
        mockPrisma
      );

      expect(result.resolved).toBe(false);
      expect(result.alreadyCompleted).toBe(true);
      expect(mockTx.match.update).not.toHaveBeenCalled();
      expect(mockTx.user.update).not.toHaveBeenCalled();
      expect(mockTx.ratingHistory.createMany).not.toHaveBeenCalled();
    });

    it('rejects resolution if match is in PREPARING status', async () => {
      const mockMatch = {
        id: 'match-prep',
        status: MatchStatus.PREPARING,
      };

      mockTx.match.findUnique.mockResolvedValue(mockMatch);

      const result = await resolveMatchTransaction(
        {
          matchId: 'match-prep',
          verdict: ResultVerdict.PLAYER_A_WIN,
          p1TrophyDelta: 30,
          p2TrophyDelta: -20,
        },
        mockPrisma
      );

      expect(result.resolved).toBe(false);
      expect(result.error).toContain('Cannot resolve match in status');
      expect(mockTx.match.update).not.toHaveBeenCalled();
    });

    it('handles non-existent match gracefully', async () => {
      mockTx.match.findUnique.mockResolvedValue(null);

      const result = await resolveMatchTransaction(
        {
          matchId: 'match-ghost',
          verdict: ResultVerdict.DRAW,
          p1TrophyDelta: 0,
          p2TrophyDelta: 0,
        },
        mockPrisma
      );

      expect(result.resolved).toBe(false);
      expect(result.error).toContain('not found');
      expect(mockTx.match.update).not.toHaveBeenCalled();
    });
  });
});
