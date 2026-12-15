import express from 'express';
import passport from 'passport';
import '../config/passportConfig';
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

const router = express.Router();
const FRONTEND_URL = (process.env.FRONTEND_URL || 'http://localhost:4000').trim();

router.post('/signup', signUp);
router.post('/signin', signIn);
router.post('/verify', verifyAccount);
router.post('/generateNewOTP', generateNewOTP);
router.post('/forgot-password', requestPasswordReset);
router.post('/verify-reset-otp', verifyResetOTP);
router.post('/reset-password', resetPassword);

// Token management — outside the strict auth limiter:
// refresh is called automatically by the frontend interceptor (high frequency)
// logout is a trusted user action that should never be blocked
router.post('/refresh', refreshAccessToken);
router.post('/logout', logout);

// Google OAuth routes
router.get('/google', passport.authenticate('google', { 
    scope: ['profile', 'email'],
    session: false 
}));

router.get('/google/callback', 
    passport.authenticate('google', { 
        failureRedirect: `${FRONTEND_URL}/Login?error=google_auth_failed`,
        session: false 
    }),
    googleAuthCallback
);

export default router;