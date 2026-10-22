import { prisma, disconnectPrisma } from '../src/client';
import { SEED_PROBLEMS } from '../src/problems';

export async function seedDatabase(client = prisma) {
  console.log(`Starting database seed with ${SEED_PROBLEMS.length} problems...`);

  for (const prob of SEED_PROBLEMS) {
    const record = await client.problem.upsert({
      where: { slug: prob.slug },
      update: {
        version: prob.version,
        title: prob.title,
        difficulty: prob.difficulty,
        description: prob.description,
        timeLimitSec: prob.timeLimitSec,
        memoryLimitMb: prob.memoryLimitMb,
        starterPython: prob.starterPython,
        starterJs: prob.starterJs,
        starterCpp: prob.starterCpp,
        starterJava: prob.starterJava,
        sampleCases: prob.sampleCases,
        hiddenCases: prob.hiddenCases,
      },
      create: {
        slug: prob.slug,
        version: prob.version,
        title: prob.title,
        difficulty: prob.difficulty,
        description: prob.description,
        timeLimitSec: prob.timeLimitSec,
        memoryLimitMb: prob.memoryLimitMb,
        starterPython: prob.starterPython,
        starterJs: prob.starterJs,
        starterCpp: prob.starterCpp,
        starterJava: prob.starterJava,
        sampleCases: prob.sampleCases,
        hiddenCases: prob.hiddenCases,
      },
    });

    console.log(`✓ Seeded problem: [${record.difficulty}] ${record.title} (${record.slug})`);
  }

  console.log('Database seed completed successfully.');
}

if (require.main === module || (typeof process !== 'undefined' && process.argv[1]?.includes('seed'))) {
  seedDatabase()
    .catch((e) => {
      console.error('Failed to seed database:', e);
      process.exit(1);
    })
    .finally(async () => {
      await disconnectPrisma();
    });
}
