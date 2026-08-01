import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

interface JWTPayload {
    dentistId: string;
}

const validateToken = async (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        res.status(401).json({ message: 'Access denied.' });
        return;
    }

    const secret = process.env.ACCESS_TOKEN_SECRET;
    if (!secret) {
        // This is a server misconfiguration, not a client error
        console.error('FATAL: ACCESS_TOKEN_SECRET is not set.');
        res.status(500).json({ message: 'Server configuration error.' });
        return;
    }

    try {
        const payload = jwt.verify(token, secret) as JWTPayload;
        req.dentistId = payload.dentistId;
        next();
    } catch (err) {
        res.status(401).json({ message: 'Access denied.' });
    }
};

export default validateToken;