import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { createAdmin, findAdminByEmail, initializeDatabase } from '../services/repository.ts';

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || 'Store Admin';

  if (!email || !password || password.length < 8) {
    console.error('Please set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars) in your environment before running this script.');
    process.exit(1);
  }

  await initializeDatabase();
  const existing = await findAdminByEmail(email);
  if (existing) {
    console.log(`Admin account already exists for ${email}`);
    process.exit(0);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await createAdmin({ name, email, passwordHash });
  console.log(`Admin account created for ${email}`);
  process.exit(0);
}

main().catch((err) => {
  console.error('Admin creation failed:', err);
  process.exit(1);
});
