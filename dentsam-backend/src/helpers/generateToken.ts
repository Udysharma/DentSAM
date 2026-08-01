import jwt from 'jsonwebtoken';

/**
 * Generates a signed JWT for a dentist.
 * Throws at startup if ACCESS_TOKEN_SECRET is not configured — prevents
 * tokens from being signed with a hardcoded, publicly-known fallback.
 */
export const generateToken = (dentistId: string, name?: string, email?: string): string => {
    const secret = process.env.ACCESS_TOKEN_SECRET;
    if (!secret) {
        throw new Error(
            'ACCESS_TOKEN_SECRET environment variable is not set. ' +
            'Please add it to your .env file before starting the server.'
        );
    }

    return jwt.sign({ dentistId, name, email }, secret, { expiresIn: '15m' });
};