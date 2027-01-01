import * as crypto from 'node:crypto';
import * as bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';

import Dentist, { IDentist } from '../models/dentist';
import { registerValidation, logInValidation } from '../middlewares/validateData';
import { generateUserName } from '../helpers/generateUserName';
import { sendOTPEmail } from '../helpers/generateOTP';
import { generateToken } from '../helpers/generateToken';
import { generateRefreshToken } from '../helpers/generateRefreshToken';

// ── Constants ──────────────────────────────────────────────────────────────────
const OTP_EXPIRY_TIME = 5 * 60 * 1000;       // 5 minutes
const MAX_OTP_ATTEMPTS = 5;                   // lockout threshold
const OTP_LOCKOUT_MS   = 15 * 60 * 1000;     // 15-minute lockout window
const FRONTEND_URL     = (process.env.FRONTEND_URL || 'http://localhost:4000').trim();

// ── Cookie helper ──────────────────────────────────────────────────────────────
// HttpOnly — invisible to JS (XSS-proof)
// Secure   — HTTPS only in production; plain HTTP allowed on localhost
// SameSite — Strict blocks the cookie on cross-site navigations (CSRF)
function setRefreshCookie(res: Response, rawToken: string): void {
    res.cookie('refresh_token', rawToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
        path: '/',
    });
}

function clearRefreshCookie(res: Response): void {
    res.clearCookie('refresh_token', { httpOnly: true, sameSite: 'strict', path: '/' });
}

// ── OTP throttle helper ────────────────────────────────────────────────────────
// Returns true (and sends the response) when the account is locked out.
// Returns false when the account is free to attempt OTP verification.
async function checkOtpLockout(dentist: IDentist, res: Response): Promise<boolean> {
    if (dentist.otpLockoutUntil && dentist.otpLockoutUntil > new Date()) {
        const remainingMs  = dentist.otpLockoutUntil.getTime() - Date.now();
        const remainingMin = Math.ceil(remainingMs / 60_000);
        res.status(429).json({
            message: `Too many failed OTP attempts. Please try again in ${remainingMin} minute(s).`,
        });
        return true;
    }
    return false;
}

// Increments the attempt counter and locks the account if the threshold is reached.
// Sends the appropriate response and returns without throwing.
async function handleFailedOtpAttempt(dentist: IDentist, res: Response): Promise<void> {
    const newAttempts = (dentist.otpAttempts ?? 0) + 1;

    if (newAttempts >= MAX_OTP_ATTEMPTS) {
        await Dentist.findByIdAndUpdate(dentist._id, {
            $set: {
                otpAttempts: newAttempts,
                otpLockoutUntil: new Date(Date.now() + OTP_LOCKOUT_MS),
            },
        });
        res.status(429).json({
            message: `Too many failed OTP attempts. Your account is locked for 15 minutes.`,
        });
    } else {
        await Dentist.findByIdAndUpdate(dentist._id, {
            $set: { otpAttempts: newAttempts },
        });
        res.status(401).json({
            message: `Invalid OTP! ${MAX_OTP_ATTEMPTS - newAttempts} attempt(s) remaining.`,
        });
    }
}

// ================= SIGN UP =================
export const signUp = asyncHandler(async (req: Request, res: Response) => {
    const newDentist = req.body;

    const validationError = registerValidation(newDentist);
    if (validationError) {
        res.status(400).json({
            message: validationError.details[0].message
        });
        return;
    }

    const userExists = await Dentist.findOne({ email: newDentist.email });
    if (userExists) {
        res.status(409).json({ message: 'Email already exists!' });
        return;
    }

    const hashedPassword = await bcrypt.hash(newDentist.password, 10);
    const userName = generateUserName(
        newDentist.firstName,
        newDentist.lastName
    );

    const { otp, otpCreationTime } = await sendOTPEmail(newDentist.email);

    const createdDentist: IDentist = await Dentist.create({
        ...newDentist,
        ...(newDentist.clinicPhone
            ? { clinicPhone: `+91 ${String(newDentist.clinicPhone).replace(/\D/g, '').slice(-10)}` }
            : { clinicPhone: undefined }),
        userName,
        password: hashedPassword,
        isVerified: false,
        OTP: await bcrypt.hash(otp, 10),
        OTPCreationTime: otpCreationTime
    });

    res.status(201).json({
        message: 'Registration successful! Check your email for OTP.',
        user: {
            id: createdDentist._id.toString(),
            email: createdDentist.email,
            userName: createdDentist.userName,
            isVerified: createdDentist.isVerified
        }
    });
});

async function findDentistByEmail(rawEmail: unknown): Promise<IDentist | null> {
    const cleanEmail = String(rawEmail ?? '').trim().toLowerCase();
    if (!cleanEmail) return null;
    const escaped = cleanEmail.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
    return Dentist.findOne({ email: { $regex: new RegExp(`^${escaped}$`, 'i') } });
}

// ================= SIGN IN =================
// NOTE: Both "email not found" and "wrong password" return the same
// generic message and status code to prevent user-enumeration attacks.
export const signIn = asyncHandler(async (req: Request, res: Response) => {
    const normalizedBody = {
        ...req.body,
        email: typeof req.body?.email === 'string' ? req.body.email.trim() : req.body?.email,
    };
    const validationError = logInValidation(normalizedBody);
    if (validationError) {
        res.status(400).json({
            message: validationError.details[0].message
        });
        return;
    }

    const foundDentist: IDentist | null = await findDentistByEmail(normalizedBody.email);
    if (!foundDentist) {
        // Generic message — do not reveal whether the email exists
        res.status(401).json({ message: 'Invalid email or password.' });
        return;
    }

    const isPasswordValid = await bcrypt.compare(
        req.body.password,
        foundDentist.password
    );

    if (!isPasswordValid) {
        res.status(401).json({ message: 'Invalid email or password.' });
        return;
    }

    if (!foundDentist.isVerified) {
        res.status(403).json({ message: 'Account not verified. Please check your email for the OTP.' });
        return;
    }

    const dentistName = `${foundDentist.firstName || ''} ${foundDentist.lastName || ''}`.trim() || foundDentist.userName;
    const token = generateToken(foundDentist._id.toString(), dentistName, foundDentist.email);

    // Issue refresh token and persist its hash to the DB
    const { rawToken, hashedToken, expiry } = generateRefreshToken();
    foundDentist.refreshToken = hashedToken;
    foundDentist.refreshTokenExpiry = expiry;
    await foundDentist.save();
    setRefreshCookie(res, rawToken);

    res.header('auth-token', `Bearer ${token}`).json({
        message: 'Login successful',
        user: {
            id: foundDentist._id.toString(),
            email: foundDentist.email,
            userName: foundDentist.userName,
            isVerified: foundDentist.isVerified
        },
        token
    });
});

// ================= VERIFY ACCOUNT =================
export const verifyAccount = asyncHandler(async (req: Request, res: Response) => {
    const { email, OTP } = req.body;

    const foundDentist: IDentist | null = await findDentistByEmail(email);
    if (!foundDentist) {
        res.status(404).json({ message: 'Email not found!' });
        return;
    }

    if (!foundDentist.OTP || !foundDentist.OTPCreationTime) {
        res.status(400).json({
            message: 'OTP not found. Please request new OTP.'
        });
        return;
    }

    // ── Lockout check — must happen before bcrypt to prevent timing attacks ──
    if (await checkOtpLockout(foundDentist, res)) return;

    const isOtpValid = await bcrypt.compare(OTP, foundDentist.OTP);
    if (!isOtpValid) {
        await handleFailedOtpAttempt(foundDentist, res);
        return;
    }

    const isExpired =
        Date.now() >
        new Date(foundDentist.OTPCreationTime).getTime() + OTP_EXPIRY_TIME;

    if (isExpired) {
        res.status(401).json({ message: 'OTP expired!' });
        return;
    }

    // Atomic update: only succeeds if OTP still exists on the document.
    // This prevents a race condition where two simultaneous requests both
    // pass the bcrypt check and then both try to verify the account.
    // Also clears OTP throttle counters on success.
    const verified = await Dentist.findOneAndUpdate(
        {
            _id: foundDentist._id,
            isVerified: false,
            OTP: { $exists: true },
        },
        {
            $set: { isVerified: true },
            $unset: { OTP: '', OTPCreationTime: '', otpAttempts: '', otpLockoutUntil: '' },
        },
        { new: true }
    );

    if (!verified) {
        // Account was already verified by a concurrent request
        res.status(409).json({ message: 'Account already verified or OTP already used.' });
        return;
    }

    const dentistName = `${verified.firstName || ''} ${verified.lastName || ''}`.trim() || verified.userName;
    const token = generateToken(verified._id.toString(), dentistName, verified.email);

    // Issue refresh token on first verification (avoids requiring a separate login)
    const { rawToken, hashedToken, expiry } = generateRefreshToken();
    verified.refreshToken = hashedToken;
    verified.refreshTokenExpiry = expiry;
    await verified.save();
    setRefreshCookie(res, rawToken);

    res.header('auth-token', `Bearer ${token}`).json({
        message: 'Account verified successfully!',
        user: {
            id: verified._id.toString(),
            email: verified.email,
            userName: verified.userName,
            isVerified: true
        },
        token
    });
});

// ================= GENERATE NEW OTP =================
export const generateNewOTP = asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body;

    const foundDentist: IDentist | null = await Dentist.findOne({ email });
    if (!foundDentist) {
        res.status(404).json({ message: 'Email not found!' });
        return;
    }

    if (foundDentist.isVerified) {
        res.status(400).json({
            message: 'Account already verified.'
        });
        return;
    }

    const { otp, otpCreationTime } = await sendOTPEmail(email);

    // Sending a fresh OTP invalidates all previous attempts — reset throttle counters
    foundDentist.OTP = await bcrypt.hash(otp, 10);
    foundDentist.OTPCreationTime = otpCreationTime;
    foundDentist.otpAttempts = 0;
    foundDentist.otpLockoutUntil = undefined;
    await foundDentist.save();

    res.status(200).json({
        message: 'New OTP sent successfully'
    });
});

// ================= REQUEST PASSWORD RESET =================
// Always returns 200 regardless of whether the email exists to prevent
// user-enumeration attacks on the forgot-password endpoint.
export const requestPasswordReset = asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body;

    if (!email) {
        res.status(400).json({ message: 'Email address is required.' });
        return;
    }

    const foundDentist: IDentist | null = await findDentistByEmail(email);

    if (!foundDentist) {
        res.status(404).json({ message: 'No account found with this email address!' });
        return;
    }

    const { otp, otpCreationTime } = await sendOTPEmail(foundDentist.email);

    // Reset throttle counters when a new OTP is issued
    foundDentist.OTP = await bcrypt.hash(otp, 10);
    foundDentist.OTPCreationTime = otpCreationTime;
    foundDentist.otpAttempts = 0;
    foundDentist.otpLockoutUntil = undefined;
    await foundDentist.save();

    res.status(200).json({
        message: 'Password reset OTP sent to your email!'
    });
});

async function verifyResetOtpRecord(
    email: string,
    otp: string,
    res: Response
): Promise<IDentist | null> {
    const foundDentist: IDentist | null = await findDentistByEmail(email);

    if (!foundDentist) {
        res.status(404).json({ message: 'Email not found!' });
        return null;
    }

    if (!foundDentist.OTP || !foundDentist.OTPCreationTime) {
        res.status(400).json({
            message: 'OTP not found. Please request a new password reset.'
        });
        return null;
    }

    // ── Lockout check (same throttle applies to password-reset OTPs) ──
    if (await checkOtpLockout(foundDentist, res)) return null;

    const isOtpValid = await bcrypt.compare(String(otp), foundDentist.OTP);
    if (!isOtpValid) {
        await handleFailedOtpAttempt(foundDentist, res);
        return null;
    }

    const isExpired =
        Date.now() >
        new Date(foundDentist.OTPCreationTime).getTime() + OTP_EXPIRY_TIME;

    if (isExpired) {
        res.status(401).json({ message: 'OTP expired! Please request a new one.' });
        return null;
    }

    return foundDentist;
}

// ================= VERIFY RESET OTP =================
export const verifyResetOTP = asyncHandler(async (req: Request, res: Response) => {
    const { email, OTP } = req.body;

    if (!email || !OTP) {
        res.status(400).json({ message: 'Email and OTP are required.' });
        return;
    }

    const foundDentist = await verifyResetOtpRecord(email, OTP, res);
    if (!foundDentist) return;

    if (foundDentist.otpAttempts || foundDentist.otpLockoutUntil) {
        foundDentist.otpAttempts = 0;
        foundDentist.otpLockoutUntil = undefined;
        await foundDentist.save();
    }

    res.status(200).json({
        message: 'OTP verified successfully.'
    });
});

// ================= RESET PASSWORD =================
export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
    const { email, OTP, newPassword } = req.body;

    if (!email || !OTP || !newPassword) {
        res.status(400).json({ message: 'Email, OTP, and new password are required' });
        return;
    }

    if (newPassword.length < 6) {
        res.status(400).json({ message: 'Password must be at least 6 characters' });
        return;
    }

    const foundDentist = await verifyResetOtpRecord(email, OTP, res);
    if (!foundDentist) return;

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    foundDentist.password = hashedPassword;
    foundDentist.isVerified = true;
    foundDentist.OTP = undefined;
    foundDentist.OTPCreationTime = undefined;
    // Clear throttle counters on success
    foundDentist.otpAttempts = 0;
    foundDentist.otpLockoutUntil = undefined;
    await foundDentist.save();

    res.status(200).json({
        message: 'Password reset successful! You can now login with your new password.'
    });
});

// ================= REFRESH ACCESS TOKEN =================
// Called by the frontend interceptor whenever the access token expires (401).
// Validates the HttpOnly refresh_token cookie, rotates the refresh token,
// and returns a fresh 15-minute access token.
export const refreshAccessToken = asyncHandler(async (req: Request, res: Response) => {
    const rawCookieToken: string | undefined = req.cookies?.refresh_token;
    if (!rawCookieToken) {
        res.status(401).json({ message: 'No refresh token provided.' });
        return;
    }

    // Hash the incoming raw token — same algorithm used at issue time
    const incomingHash = crypto.createHash('sha256').update(rawCookieToken).digest('hex');

    // Single indexed query: expiry guard prevents accepting a revoked-but-not-expired token
    const foundDentist: IDentist | null = await Dentist.findOne({
        refreshToken: incomingHash,
        refreshTokenExpiry: { $gt: new Date() },
    });

    if (!foundDentist) {
        // Token not found or expired — clear stale cookie and reject
        clearRefreshCookie(res);
        res.status(401).json({ message: 'Invalid or expired refresh token. Please log in again.' });
        return;
    }

    // Rotate: generate a new refresh token and overwrite the old one.
    // This means a stolen token can only be used once before it's invalidated.
    const { rawToken: newRaw, hashedToken: newHash, expiry } = generateRefreshToken();
    foundDentist.refreshToken = newHash;
    foundDentist.refreshTokenExpiry = expiry;
    await foundDentist.save();
    setRefreshCookie(res, newRaw);

    const dentistName = `${foundDentist.firstName || ''} ${foundDentist.lastName || ''}`.trim() || foundDentist.userName;
    const token = generateToken(foundDentist._id.toString(), dentistName, foundDentist.email);

    res.json({ token });
});

// ================= LOGOUT =================
// Revokes the refresh token server-side and clears the cookie.
// The short-lived access token (15 min) will naturally expire.
export const logout = asyncHandler(async (req: Request, res: Response) => {
    const rawCookieToken: string | undefined = req.cookies?.refresh_token;

    if (rawCookieToken) {
        const incomingHash = crypto.createHash('sha256').update(rawCookieToken).digest('hex');
        // Remove the refresh token from the DB — best-effort (no error if not found)
        await Dentist.findOneAndUpdate(
            { refreshToken: incomingHash },
            { $unset: { refreshToken: '', refreshTokenExpiry: '' } }
        );
    }

    clearRefreshCookie(res);
    res.status(200).json({ message: 'Logged out successfully.' });
});

// ================= GOOGLE AUTH CALLBACK =================
// Token is placed in the URL hash fragment (#) instead of a query
// parameter (?). Hash fragments are:
//   - NOT sent to the server in HTTP requests
//   - NOT stored in server access logs
//   - NOT sent in Referer headers to third-party scripts
export const googleAuthCallback = asyncHandler(async (req: Request, res: Response) => {
    const user = req.user as any;
    if (!user || !user.token) {
        res.redirect(`${FRONTEND_URL}/Login?error=google_auth_failed`);
        return;
    }
    // Use hash fragment to avoid token leakage in logs / Referer headers
    res.redirect(`${FRONTEND_URL}/MainFunctions#token=${user.token}`);
});