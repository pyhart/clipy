import crypto from 'node:crypto';

/* The fingerprint of a secret. The database only holds these, so nobody can log in with a stolen copy of it. */
export const keyOf = (token) => `h:${crypto.createHash('sha256').update(String(token)).digest('hex')}`;
