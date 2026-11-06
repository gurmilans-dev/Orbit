import { z } from 'zod';

// Run before browser/worker schemas are created. Production CSP forbids eval;
// avoid Zod's optional JIT probe and use its supported interpreted validator.
z.config({ jitless: true });
