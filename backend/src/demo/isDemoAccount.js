import { DEMO } from './config.js';
import { DEMO_DOMAIN } from './data/accounts.js';

export const isDemoAccount = (user) =>
  DEMO.enabled && user.email.toLowerCase().endsWith(`@${DEMO_DOMAIN}`);
