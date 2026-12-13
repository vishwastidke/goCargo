import 'dotenv/config';
import bcrypt from 'bcrypt';
import { eq } from 'drizzle-orm';
import { db } from '../src/db/index.js';
import { users } from '../src/db/schema.js';
import { UserRolesEnum } from '../src/utils/constants.js';

const SALT_ROUNDS = 10;

async function seedAdmin() {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env first');
  }

  const email = ADMIN_EMAIL.toLowerCase().trim();

  // Safe to run twice: does nothing if the admin already exists
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));

  if (existing) {
    console.log('Admin already exists, nothing to do.');
    return;
  }

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, SALT_ROUNDS);

  await db.insert(users).values({
    name: ADMIN_NAME || 'Platform Admin',
    email,
    passwordHash,
    role: UserRolesEnum.ADMIN,
    emailVerifiedAt: new Date(), // skips the email verification step
  });

  console.log(`Admin created: ${email}`);
}

seedAdmin()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
