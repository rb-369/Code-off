import { prisma, disconnectPrisma } from '../src/client';

async function main() {
  console.log('[Neon E2E Test] Connecting to live Neon PostgreSQL database...');
  const start = Date.now();
  await prisma.$connect();
  console.log(`[Neon E2E Test] Connected in ${Date.now() - start}ms.`);

  // 1. Query seeded problems
  const problems = await prisma.problem.findMany({
    select: { id: true, title: true, slug: true, difficulty: true },
  });
  console.log(`[Neon E2E Test] Successfully queried ${problems.length} problems from Neon:`);
  for (const p of problems) {
    console.log(`  - [${p.difficulty}] ${p.title} (${p.slug})`);
  }

  // 2. Test Write Operation
  const testUser = await prisma.user.create({
    data: {
      username: `neon_e2e_tester_${Date.now()}`,
      accountType: 'GUEST',
      trophies: 120,
      mmr: 1250,
    },
  });
  console.log(`[Neon E2E Test] Successfully created test user ${testUser.username} (ID: ${testUser.id})`);

  // 3. Test Read Operation
  const readUser = await prisma.user.findUnique({
    where: { id: testUser.id },
  });
  if (!readUser) throw new Error('Failed to read back test user!');
  console.log(`[Neon E2E Test] Successfully verified test user in Neon database.`);

  // 4. Test Cleanup
  await prisma.user.delete({
    where: { id: testUser.id },
  });
  console.log(`[Neon E2E Test] Cleaned up test user.`);

  await disconnectPrisma();
  console.log('[Neon E2E Test] ALL NEON POSTGRESQL E2E CHECKS PASSED SUCCESSFULLY! ✓');
}

main().catch((err) => {
  console.error('[Neon E2E Test] FAILED:', err);
  process.exit(1);
});
