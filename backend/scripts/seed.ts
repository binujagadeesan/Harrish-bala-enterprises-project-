import 'dotenv/config';
import { ensureMongoSeed, getStorageMode, initializeDatabase } from '../services/repository.ts';

async function main() {
  const activeMode = await initializeDatabase();
  if (activeMode === 'mongodb') {
    await ensureMongoSeed();
  }
  console.log(`Seed complete using storage mode: ${getStorageMode()}`);
  process.exit(0);
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
