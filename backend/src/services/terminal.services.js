import { db } from '../db/index.js';
import { terminals } from '../db/schema.js';
import { asc } from 'drizzle-orm';

export function listTerminals() {
  return db.select().from(terminals).orderBy(asc(terminals.name));
}
