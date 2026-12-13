import { seedBase } from '../src/demo/seedBase.js';
import { topUpDemo } from '../src/demo/topUp.js';

await seedBase();
const { created, extra } = await topUpDemo();
console.log(`New containers: ${created.length}`, extra ?? '');
process.exit(0);
