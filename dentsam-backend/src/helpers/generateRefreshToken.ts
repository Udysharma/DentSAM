import * as crypto from 'node:crypto';

const REFRESH_TOKEN_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/**
 * Generates a cryptographically random refresh token.
 *
 * Returns:
 *   rawToken   — placed in the HttpOnly cookie sent to the client.
 *   hashedToken — SHA-256 hash stored in the database. Using SHA-256 (not
 *                bcrypt) is correct here because the input is already a
 *                128-char (512-bit) random hex string — far more entropy
 *                than any password. SHA-256 lets us index and look up
 *                the hash in O(1) without bcrypt's intentional slowness.
 *   expiry     — 7 days from now, stored alongside the hash so an
 *                expired token can be rejected at the DB layer before
 *                any hash comparison.
 */
export function generateRefreshToken(): {
    rawToken: string;
    hashedToken: string;
    expiry: Date;
} {
    const rawToken = crypto.randomBytes(64).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiry = new Date(Date.now() + REFRESH_TOKEN_EXPIRY_MS);
    return { rawToken, hashedToken, expiry };
}
