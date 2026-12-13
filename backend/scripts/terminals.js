import { db } from '../src/db/index.js';
import { terminals } from '../src/db/schema.js';

async function seed() {
  await db
    .insert(terminals)
    .values([
      { name: 'JNPT (Nhava Sheva)', city: 'Navi Mumbai', country: IN },
      { name: 'Mundra Port', city: 'Mundra', country: IN },
      { name: 'Chennai Port', city: 'Chennai', country: IN },
      { name: 'Kattupalli Port', city: 'Chennai', country: IN },
      { name: 'ICD Tughlakabad', city: 'Delhi', country: IN },
      { name: 'ICD Dadri', city: 'Greater Noida', country: IN },
      { name: 'ICD Garhi Harsaru', city: 'Gurugram', country: IN },
      { name: 'ICD Khodiyar', city: 'Ahmedabad', country: IN },
      { name: 'ICD Sanand', city: 'Sanand', country: IN },
      { name: 'ICD Dighi', city: 'Pune', country: IN },
      { name: 'ICD Whitefield', city: 'Bengaluru', country: IN },
      { name: 'ICD Dhandarikalan', city: 'Ludhiana', country: IN },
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
