import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { json, urlencoded } from 'body-parser';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import passport from 'passport';
import 'dotenv/config';

import helmet from 'helmet';
import authRouter from './routes/authRoutes';
import dentistRouter from './routes/dentistRoutes';
import chatRouter from './routes/chatRoutes';
import './config/passportConfig';
import dns from 'node:dns';

// Workaround for localhost DNS issue on Windows (guarded so it doesn't break Linux/K8s container DNS)
if (process.platform === 'win32') {
    dns.setServers(['8.8.8.8', '8.8.4.4']);
}

// ================= ENVIRONMENT VALIDATION =================
// Fail fast at startup rather than silently using insecure defaults.
function validateEnv() {
    const required = [
        'ACCESS_TOKEN_SECRET',
        'REFRESH_TOKEN_SECRET',
        'MONGOURI',
        'GEMINI_API_KEY',
    ];
    const missing = required.filter((key) => !process.env[key]);
    if (missing.length > 0) {
        console.error(
            `\n❌ FATAL: Missing required environment variables:\n  ${missing.join('\n  ')}\n` +
            'Please set them in your .env file and restart the server.\n'
        );
        process.exit(1);
    }
}
validateEnv();

const app: Application = express();
app.set('trust proxy', 1); // Trust proxy header for Render / reverse proxies

const PORT = Number(process.env.PORT) || 4001;
const MONGODB_URI = process.env.MONGOURI || 'mongodb://localhost:27017/dentsam';

// ================= RATE LIMITERS =================

// Chat: 10 requests per minute
const chatLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: 429,
        message: '⏳ Too many requests, please wait a moment and try again!'
    }
});

// Auth: 20 requests per 15 minutes — prevents OTP brute-force (1M combinations)
// and credential stuffing on sign-in.
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: 429,
        message: '⏳ Too many authentication attempts. Please wait 15 minutes and try again.'
    }
});

// ================= MIDDLEWARE =================
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use('/uploads', express.static('uploads'));

// CORS — must use a specific origin list (not '*') when credentials: true,
// otherwise browsers will block all credentialed requests in production.
// De-duplicated: use a Set so the same origin never appears twice.
const envOrigins = [
    ...(process.env.FRONTEND_URL || '').split(','),
    ...(process.env.FRONTEND_URLS || '').split(','),
]
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);

const ALLOWED_ORIGINS = [
    ...new Set([
        'http://localhost:3000',
        'http://localhost:4000',
        'http://localhost:5173',
        'https://dent-sam-two.vercel.app',
        'https://dentsamu.vercel.app',
        ...envOrigins,
    ]),
];

const VERCEL_DENTSAM_RE = /^https:\/\/(?:dent-?sam|dentsamu)(?:-[a-z0-9-]+)?\.vercel\.app$/i;

app.use(
    cors({
        origin: (origin, callback) => {
            // Allow requests with no origin (curl, Postman, mobile apps)
            if (!origin) return callback(null, true);
            const normalized = origin.trim().replace(/\/+$/, '');
            if (ALLOWED_ORIGINS.includes(normalized) || VERCEL_DENTSAM_RE.test(normalized)) {
                return callback(null, true);
            }
            callback(new Error(`CORS blocked for origin: ${origin}`));
        },
        exposedHeaders: ['auth-token'],
        credentials: true,
    })
);

app.use(json());
app.use(urlencoded({ extended: true }));
app.use(cookieParser()); // required for req.cookies in refresh/logout handlers

// ================= ROUTES =================

// Google OAuth entry route — NOT rate-limited (it's a browser redirect, not a
// credential submission; throttling it breaks the multi-step OAuth flow).
app.get('/api/auth/google',
    passport.authenticate('google', { scope: ['profile', 'email'], session: false })
);

// All other auth routes (signin, signup, OTP, refresh, etc.) are rate-limited.
app.use('/api/auth', authLimiter, authRouter);
app.use('/api/dentists', dentistRouter);

// Chat rate limiter + router — mounted together so the limiter
// cannot be bypassed by path differences.
app.use('/api/chat', chatLimiter, chatRouter);

// ================= HEALTH CHECK =================
const healthHandler = (_req: Request, res: Response) => {
    res.json({
        status: 'OK',
        message: 'Dentsam Backend API is running',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
};

app.get('/', healthHandler);
app.get('/health', healthHandler);
app.get('/api/health', healthHandler);

// ================= 404 HANDLER =================
app.use((_req: Request, res: Response) => {
    res.status(404).json({
        status: 404,
        message: 'Route not found',
    });
});

// ================= GLOBAL ERROR HANDLER =================
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Server error:', err);

    const status = err.status || 500;
    const message = err.message || 'Internal Server Error';

    res.status(status).json({
        status,
        message,
    });
});

// ================= RENDER KEEP-ALIVE WORKER =================
// Render Free Tier puts web services to sleep after 15 minutes of inactivity.
// This self-pinging timer fires every 14 minutes to keep the instance warm 24/7.
function startKeepAliveWorker() {
    const targetUrl = process.env.RENDER_EXTERNAL_URL || process.env.BACKEND_URL || 'https://dentsam-backend.onrender.com';
    const intervalMs = 14 * 60 * 1000; // 14 minutes

    console.log(`📡 Keep-alive worker initialized for: ${targetUrl}/health (Interval: 14m)`);

    setInterval(async () => {
        try {
            const res = await fetch(`${targetUrl}/health`);
            if (res.ok) {
                console.log(`⏰ [Keep-Alive Ping OK] ${new Date().toLocaleTimeString()} - Status: ${res.status}`);
            }
        } catch (err: any) {
            console.warn(`⚠️ [Keep-Alive Ping Failed] ${err?.message}`);
        }
    }, intervalMs);
}

// ================= SERVER START =================
async function startServer() {
    let mongoUri = MONGODB_URI;

    try {
        await mongoose.connect(mongoUri, { family: 4 });

        console.log('MongoDB connected successfully to:', mongoUri);
    } catch (err) {
        console.warn('Could not connect to MongoDB at', mongoUri);
        console.log('Starting in-memory MongoDB server...');

        const { MongoMemoryServer } = await import('mongodb-memory-server');
        const mongod = await MongoMemoryServer.create();
        mongoUri = mongod.getUri();

        await mongoose.connect(mongoUri, { family: 4 });

        console.log('In-memory MongoDB connected successfully');
        console.warn('⚠️  Using in-memory database — data will be lost on restart!');
    }

    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
        startKeepAliveWorker();
    });
}

startServer();