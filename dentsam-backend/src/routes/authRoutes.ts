import express from 'express';
import rateLimit from 'express-rate-limit';
import passport from 'passport';
import '../config/passportConfig';
import validateToken from '../middlewares/validateToken';
import {
    signUp,
    signIn,
    verifyAccount,
    generateNewOTP,
    requestPasswordReset,
    verifyResetOTP,
    resetPassword,
    googleAuthCallback,
    refreshAccessToken,
    logout,
} from '../controllers/authController';
import {
    getPasskeyRegisterOptions,
    verifyPasskeyRegister,
    listPasskeys,
    deletePasskey,
    getPasskeyLoginOptions,
    verifyPasskeyLogin,
} from '../controllers/passkeyController';

const router = express.Router();
const FRONTEND_URL = (process.env.FRONTEND_URL || 'http://localhost:4000').trim();

// Strict rate limit for login, signup, OTP, password reset, and passkey ceremony/password-check routes
const strictAuthLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: 429,
        message: 'Too many authentication attempts. Please wait 15 minutes and try again.',
    },
});

// Generous limit for routine session management & reading own passkey list
// so normal app refreshes / page visits are never blocked.
const sessionLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: 429,
        message: 'Too many requests. Please try again shortly.',
    },
});

// Standard auth routes
router.post('/signup', strictAuthLimiter, signUp);
router.post('/signin', strictAuthLimiter, signIn);
router.post('/verify', strictAuthLimiter, verifyAccount);
router.post('/generateNewOTP', strictAuthLimiter, generateNewOTP);
router.post('/forgot-password', strictAuthLimiter, requestPasswordReset);
router.post('/verify-reset-otp', strictAuthLimiter, verifyResetOTP);
router.post('/reset-password', strictAuthLimiter, resetPassword);

// Token management — generous limit so silent refreshes don't lock doctors out
router.post('/refresh', sessionLimiter, refreshAccessToken);
router.post('/logout', sessionLimiter, logout);

// Passkey (WebAuthn) — Protected management routes (logged-in doctor only)
router.get('/passkey', sessionLimiter, validateToken, listPasskeys);
router.post('/passkey/register/options', strictAuthLimiter, validateToken, getPasskeyRegisterOptions);
router.post('/passkey/register/verify', strictAuthLimiter, validateToken, verifyPasskeyRegister);
router.delete('/passkey/:id', strictAuthLimiter, validateToken, deletePasskey);

// Passkey (WebAuthn) — Public discoverable login routes (strictly rate-limited)
router.post('/passkey/login/options', strictAuthLimiter, getPasskeyLoginOptions);
router.post('/passkey/login/verify', strictAuthLimiter, verifyPasskeyLogin);

// Google OAuth routes
router.get(
    '/google',
    passport.authenticate('google', {
        scope: ['profile', 'email'],
        session: false,
    })
);

router.get(
    '/google/callback',
    passport.authenticate('google', {
        failureRedirect: `${FRONTEND_URL}/Login?error=google_auth_failed`,
        session: false,
    }),
    googleAuthCallback
);

export default router;
