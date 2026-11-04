import { db } from '../db/index.js';
import { terminals } from '../db/schema.js';

async function seed() {
  await db
    .insert(terminals)
    .values([
      { name: 'JNPT Mumbai', city: 'Mumbai', country: 'India' },
      { name: 'Mundra', city: 'Mundra', country: 'India' },
      { name: 'Chennai Port', city: 'Chennai', country: 'India' },
      { name: 'Jebel Ali Dubai', city: 'Dubai', country: 'UAE' },
    ])
    .onConflictDoNothing({ target: terminals.name });

  console.log('Terminals seeded');
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .then(() => process.exit(0));
