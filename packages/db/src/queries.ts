import { PrismaClient, Prisma, ResultVerdict, MatchStatus } from '@prisma/client';
import { prisma } from './client';

export interface ResolveMatchParams {
  matchId: string;
  verdict: ResultVerdict;
  winnerId?: string | null;
  p1TrophyDelta: number;
  p2TrophyDelta: number;
  p1MmrDelta?: number;
  p2MmrDelta?: number;
  p1NewMmr?: number;
  p2NewMmr?: number;
  status?: MatchStatus;
}

export interface ResolveMatchResult {
  resolved: boolean;
  alreadyCompleted?: boolean;
  match?: any;
  p1NewTrophies?: number;
  p2NewTrophies?: number;
  p1NewMmr?: number;
  p2NewMmr?: number;
  error?: string;
}

/**
 * Creates a temporary guest user account with 24-hour session expiry,
 * initial 1200.0 MMR, and 0 trophies.
 */
export async function createGuestUser(
  username: string,
  client: any = prisma
) {
  const sessionExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return client.user.create({
    data: {
      username,
      accountType: 'GUEST',
      trophies: 0,
      highestTrophies: 0,
      mmr: 1200.0,
      sessionExpiry,
    },
  });
}

/**
 * Executes the atomic match resolution transaction (PRD Section 8.2).
 * Guards against double resolution (idempotent), verifies match is in
 * ACTIVE or JUDGING status, updates match status to COMPLETED, updates
 * both players' trophies and MMR atomically, and logs versioned RatingHistory entries.
 */
export async function resolveMatchTransaction(
  params: ResolveMatchParams,
  client: PrismaClient | any = prisma
): Promise<ResolveMatchResult> {
  const runTransaction = async (tx: any): Promise<ResolveMatchResult> => {
    // 1. Lock and retrieve match row with players
    const match = await tx.match.findUnique({
      where: { id: params.matchId },
      include: {
        playerA: true,
        playerB: true,
      },
    });

    if (!match) {
      return {
        resolved: false,
        error: `Match with ID ${params.matchId} not found`,
      };
    }

    // Idempotent exit if match is already resolved
    if (
      match.status === MatchStatus.COMPLETED ||
      match.status === MatchStatus.VOID_SYSTEM_OUTAGE ||
      match.status === MatchStatus.FORFEITED
    ) {
      return {
        resolved: false,
        alreadyCompleted: true,
        match,
      };
    }

    // Must be in ACTIVE, JUDGING, or RECONNECTING state to resolve
    if (
      match.status !== MatchStatus.ACTIVE &&
      match.status !== MatchStatus.JUDGING &&
      match.status !== MatchStatus.RECONNECTING
    ) {
      return {
        resolved: false,
        error: `Cannot resolve match in status '${match.status}'. Must be ACTIVE, JUDGING, or RECONNECTING.`,
      };
    }

    const p1 = match.playerA;
    const p2 = match.playerB;

    const p1TrophyDelta = params.p1TrophyDelta;
    const p2TrophyDelta = params.p2TrophyDelta;
    const p1NewTrophies = Math.max(0, p1.trophies + p1TrophyDelta);
    const p2NewTrophies = Math.max(0, p2.trophies + p2TrophyDelta);

    const p1MmrDelta =
      params.p1MmrDelta !== undefined
        ? params.p1MmrDelta
        : params.p1NewMmr !== undefined
          ? params.p1NewMmr - p1.mmr
          : 0;

    const p2MmrDelta =
      params.p2MmrDelta !== undefined
        ? params.p2MmrDelta
        : params.p2NewMmr !== undefined
          ? params.p2NewMmr - p2.mmr
          : 0;

    const rawP1Mmr = params.p1NewMmr !== undefined ? params.p1NewMmr : p1.mmr + p1MmrDelta;
    const rawP2Mmr = params.p2NewMmr !== undefined ? params.p2NewMmr : p2.mmr + p2MmrDelta;
    const p1NewMmr = Math.round(rawP1Mmr * 100) / 100;
    const p2NewMmr = Math.round(rawP2Mmr * 100) / 100;

    const endedAt = new Date();

    // 2. Transition match status
    const targetStatus = params.status ?? MatchStatus.COMPLETED;
    const updatedMatch = await tx.match.update({
      where: { id: params.matchId },
      data: {
        status: targetStatus,
        verdict: params.verdict,
        winnerId: params.winnerId ?? null,
        p1TrophyDelta,
        p2TrophyDelta,
        p1MmrDelta,
        p2MmrDelta,
        endedAt,
      },
    });

    // 3. Update both players' rating state atomically
    await tx.user.update({
      where: { id: p1.id },
      data: {
        trophies: p1NewTrophies,
        highestTrophies: Math.max(p1.highestTrophies, p1NewTrophies),
        mmr: p1NewMmr,
      },
    });

    await tx.user.update({
      where: { id: p2.id },
      data: {
        trophies: p2NewTrophies,
        highestTrophies: Math.max(p2.highestTrophies, p2NewTrophies),
        mmr: p2NewMmr,
      },
    });

    // 4. Record versioned rating audit entries
    await tx.ratingHistory.createMany({
      data: [
        {
          userId: p1.id,
          matchId: params.matchId,
          trophiesBefore: p1.trophies,
          trophiesAfter: p1NewTrophies,
          mmrBefore: p1.mmr,
          mmrAfter: p1NewMmr,
          algorithmVersion: 'ELO_V1',
        },
        {
          userId: p2.id,
          matchId: params.matchId,
          trophiesBefore: p2.trophies,
          trophiesAfter: p2NewTrophies,
          mmrBefore: p2.mmr,
          mmrAfter: p2NewMmr,
          algorithmVersion: 'ELO_V1',
        },
      ],
    });

    return {
      resolved: true,
      match: updatedMatch,
      p1NewTrophies,
      p2NewTrophies,
      p1NewMmr,
      p2NewMmr,
    };
  };

  // If client provides a transaction runner ($transaction), use it
  if (typeof client.$transaction === 'function') {
    return client.$transaction(runTransaction);
  }

  // Otherwise run directly on the provided context (e.g. mock or nested transaction)
  return runTransaction(client);
}
