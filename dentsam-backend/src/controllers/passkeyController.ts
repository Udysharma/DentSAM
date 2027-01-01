import * as bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { Request, Response } from 'express';
import {
    generateRegistrationOptions,
    verifyRegistrationResponse,
    generateAuthenticationOptions,
    verifyAuthenticationResponse,
    type RegistrationResponseJSON,
    type AuthenticationResponseJSON,
} from '@simplewebauthn/server';

import { asyncHandler } from '../utils/asyncHandler';
import Dentist, { IDentist } from '../models/dentist';
import Passkey from '../models/passkey';
import WebAuthnChallenge from '../models/webauthnChallenge';
import { issueAuthSession } from '../helpers/session';

const CHALLENGE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const RP_NAME = (process.env.WEBAUTHN_RP_NAME || 'DentSAM').trim();

// Trusted DentSAM production origins (matches CORS allowlist in index.ts)
const VERCEL_DENTSAM_RE = /^https:\/\/(?:dent-?sam|dentsamu)(?:-[a-z0-9-]+)?\.vercel\.app$/i;

const EXPLICIT_RP_ID = (process.env.WEBAUTHN_RP_ID || '').trim();
const EXPLICIT_ORIGINS = (process.env.WEBAUTHN_ORIGIN || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

const TRUSTED_ORIGINS = new Set(
    [
        'http://localhost:5173',
        'https://dent-sam-two.vercel.app',
        'https://dentsamu.vercel.app',
        ...(process.env.FRONTEND_URL || '').split(','),
        ...(process.env.FRONTEND_URLS || '').split(','),
    ]
        .map((o) => o.trim().replace(/\/+$/, ''))
        .filter(Boolean)
);

function resolveWebAuthnConfig(
    req: Request,
    res: Response
): { rpID: string; expectedOrigin: string | string[] } | null {
    // 1. Explicit env vars always take strict priority
    if (EXPLICIT_RP_ID && EXPLICIT_ORIGINS.length > 0) {
        return {
            rpID: EXPLICIT_RP_ID,
            expectedOrigin: EXPLICIT_ORIGINS.length === 1 ? EXPLICIT_ORIGINS[0] : EXPLICIT_ORIGINS,
        };
    }

    const rawOrigin = typeof req.headers.origin === 'string'
        ? req.headers.origin.trim().replace(/\/+$/, '')
        : '';

    // 2. No Origin header (e.g., server-side smoke tests): fall back to localhost dev defaults
    if (!rawOrigin) {
        return {
            rpID: EXPLICIT_RP_ID || 'localhost',
            expectedOrigin: EXPLICIT_ORIGINS.length > 0 ? EXPLICIT_ORIGINS : 'http://localhost:5173',
        };
    }

    let hostname: string;
    try {
        hostname = new URL(rawOrigin).hostname;
    } catch {
        res.status(400).json({ message: 'Invalid request origin.' });
        return null;
    }

    // 3. Browsers disallow IP literals (like 127.0.0.1) as WebAuthn RP ID
    if (hostname === '127.0.0.1' || hostname === '::1') {
        res.status(400).json({
            message: 'Passkeys cannot run on 127.0.0.1. Please open http://localhost:5173 instead.',
        });
        return null;
    }

    // 4. Match strictly against trusted DentSAM origins (never arbitrary origins!)
    if (TRUSTED_ORIGINS.has(rawOrigin) || VERCEL_DENTSAM_RE.test(rawOrigin)) {
        return {
            rpID: EXPLICIT_RP_ID || hostname,
            expectedOrigin: rawOrigin,
        };
    }

    res.status(403).json({
        message: 'Untrusted origin for passkey authentication. Configure WEBAUTHN_RP_ID and WEBAUTHN_ORIGIN.',
    });
    return null;
}

const GOOGLE_ONLY_PASSWORD_HINT =
    'Password verification failed. If you signed up with Google and have not set a password yet, use Forgot Password to set one first.';

function extractChallengeFromClientData(clientDataJSON: unknown): string | null {
    if (typeof clientDataJSON !== 'string' || !clientDataJSON) return null;
    try {
        const decoded = Buffer.from(clientDataJSON, 'base64url').toString('utf8');
        const parsed = JSON.parse(decoded);
        return typeof parsed?.challenge === 'string' && parsed.challenge.length > 0
            ? parsed.challenge
            : null;
    } catch {
        return null;
    }
}

async function verifyPasswordForDentist(
    dentist: IDentist,
    password: unknown,
    res: Response
): Promise<boolean> {
    if (typeof password !== 'string' || password.length === 0) {
        res.status(400).json({
            message: 'Please enter your current password to continue.',
        });
        return false;
    }

    const ok = await bcrypt.compare(password, dentist.password);
    if (!ok) {
        res.status(401).json({
            message: GOOGLE_ONLY_PASSWORD_HINT,
        });
        return false;
    }

    return true;
}

// ================= REGISTER PASSKEY — OPTIONS (Protected) =================
export const getPasskeyRegisterOptions = asyncHandler(async (req: Request, res: Response) => {
    const config = resolveWebAuthnConfig(req, res);
    if (!config) return;

    const dentistId = req.dentistId;
    const dentist = await Dentist.findById(dentistId);
    if (!dentist) {
        res.status(404).json({ message: 'Account not found.' });
        return;
    }

    if (!dentist.isVerified) {
        res.status(403).json({ message: 'Please verify your email before adding a passkey.' });
        return;
    }

    // Require password re-entry before creating a new passkey
    const passwordOk = await verifyPasswordForDentist(dentist, req.body?.password, res);
    if (!passwordOk) return;

    const existingPasskeys = await Passkey.find({ userId: dentist._id }).select(
        'credentialId transports'
    );

    const displayName =
        `${dentist.firstName || ''} ${dentist.lastName || ''}`.trim() ||
        dentist.userName ||
        dentist.email;

    const options = await generateRegistrationOptions({
        rpName: RP_NAME,
        rpID: config.rpID,
        userID: new Uint8Array(Buffer.from(dentist._id.toString(), 'utf8')),
        userName: dentist.email,
        userDisplayName: displayName,
        attestationType: 'none',
        timeout: CHALLENGE_TTL_MS,
        excludeCredentials: existingPasskeys.map((pk) => ({
            id: pk.credentialId,
            transports: pk.transports as AuthenticatorTransport[] | undefined,
        })),
        authenticatorSelection: {
            residentKey: 'required',
            userVerification: 'required',
        },
    });

    await WebAuthnChallenge.create({
        challenge: options.challenge,
        userId: dentist._id,
        type: 'register',
        expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS),
    });

    res.json(options);
});

// ================= REGISTER PASSKEY — VERIFY (Protected) =================
export const verifyPasskeyRegister = asyncHandler(async (req: Request, res: Response) => {
    const config = resolveWebAuthnConfig(req, res);
    if (!config) return;

    const dentistId = req.dentistId;
    const credential = req.body?.credential as RegistrationResponseJSON | undefined;
    const rawDeviceName =
        typeof req.body?.deviceName === 'string' ? req.body.deviceName.trim().slice(0, 60) : '';

    if (!credential || !credential.response?.clientDataJSON) {
        res.status(400).json({ message: 'Invalid passkey registration payload.' });
        return;
    }

    const clientChallenge = extractChallengeFromClientData(credential.response.clientDataJSON);
    if (!clientChallenge) {
        res.status(400).json({ message: 'Missing WebAuthn challenge.' });
        return;
    }

    // Atomic single-use challenge consumption scoped to this user & registration type
    const storedChallenge = await WebAuthnChallenge.findOneAndDelete({
        challenge: clientChallenge,
        userId: dentistId,
        type: 'register',
        expiresAt: { $gt: new Date() },
    });

    if (!storedChallenge) {
        res.status(400).json({
            message: 'Passkey challenge expired, invalid, or already used. Please try again.',
        });
        return;
    }

    let verification;
    try {
        verification = await verifyRegistrationResponse({
            response: credential,
            expectedChallenge: storedChallenge.challenge,
            expectedOrigin: config.expectedOrigin,
            expectedRPID: config.rpID,
            requireUserVerification: true,
        });
    } catch (err: any) {
        res.status(400).json({
            message: err?.message || 'Passkey verification failed.',
        });
        return;
    }

    if (!verification.verified || !verification.registrationInfo) {
        res.status(400).json({ message: 'Passkey could not be verified.' });
        return;
    }

    const { credential: verifiedCred } = verification.registrationInfo;

    const alreadyExists = await Passkey.findOne({ credentialId: verifiedCred.id });
    if (alreadyExists) {
        res.status(409).json({ message: 'This passkey is already registered.' });
        return;
    }

    const created = await Passkey.create({
        credentialId: verifiedCred.id,
        userId: dentistId,
        publicKey: Buffer.from(verifiedCred.publicKey),
        counter: verifiedCred.counter,
        transports: Array.isArray(verifiedCred.transports) ? verifiedCred.transports : [],
        deviceName: rawDeviceName || 'Passkey device',
    });

    res.status(201).json({
        message: 'Passkey added successfully.',
        passkey: {
            id: created._id.toString(),
            credentialIdPreview: `…${created.credentialId.slice(-8)}`,
            deviceName: created.deviceName,
            transports: created.transports,
            createdAt: created.createdAt,
        },
    });
});

// ================= LIST PASSKEYS (Protected) =================
export const listPasskeys = asyncHandler(async (req: Request, res: Response) => {
    const dentistId = req.dentistId;
    const passkeys = await Passkey.find({ userId: dentistId })
        .select('credentialId deviceName transports createdAt')
        .sort({ createdAt: -1 });

    res.json({
        passkeys: passkeys.map((pk) => ({
            id: pk._id.toString(),
            credentialIdPreview: `…${pk.credentialId.slice(-8)}`,
            deviceName: pk.deviceName,
            transports: pk.transports,
            createdAt: pk.createdAt,
        })),
    });
});

// ================= DELETE PASSKEY (Protected + Password Re-verify) =================
export const deletePasskey = asyncHandler(async (req: Request, res: Response) => {
    const dentistId = req.dentistId;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid passkey ID.' });
        return;
    }

    const dentist = await Dentist.findById(dentistId);
    if (!dentist) {
        res.status(404).json({ message: 'Account not found.' });
        return;
    }

    // Require password re-entry before deleting a passkey
    const passwordOk = await verifyPasswordForDentist(dentist, req.body?.password, res);
    if (!passwordOk) return;

    const deleted = await Passkey.findOneAndDelete({
        _id: id,
        userId: dentist._id,
    });

    if (!deleted) {
        res.status(404).json({ message: 'Passkey not found.' });
        return;
    }

    res.json({ message: 'Passkey deleted successfully.' });
});

// ================= LOGIN WITH PASSKEY — OPTIONS (Public, Usernameless) =================
// Deliberately does NOT accept or inspect email so attackers cannot enumerate accounts.
export const getPasskeyLoginOptions = asyncHandler(async (req: Request, res: Response) => {
    const config = resolveWebAuthnConfig(req, res);
    if (!config) return;

    const options = await generateAuthenticationOptions({
        rpID: config.rpID,
        timeout: CHALLENGE_TTL_MS,
        allowCredentials: [], // Discoverable (resident key) flow — no email needed
        userVerification: 'required',
    });

    await WebAuthnChallenge.create({
        challenge: options.challenge,
        type: 'authenticate',
        expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS),
    });

    res.json(options);
});

// ================= LOGIN WITH PASSKEY — VERIFY (Public, Usernameless) =================
export const verifyPasskeyLogin = asyncHandler(async (req: Request, res: Response) => {
    const config = resolveWebAuthnConfig(req, res);
    if (!config) return;

    const credential = req.body?.credential as AuthenticationResponseJSON | undefined;

    if (!credential || !credential.id || !credential.response?.clientDataJSON) {
        res.status(400).json({ message: 'Invalid passkey login payload.' });
        return;
    }

    const clientChallenge = extractChallengeFromClientData(credential.response.clientDataJSON);
    if (!clientChallenge) {
        res.status(400).json({ message: 'Missing WebAuthn challenge.' });
        return;
    }

    // Atomic single-use challenge consumption
    const storedChallenge = await WebAuthnChallenge.findOneAndDelete({
        challenge: clientChallenge,
        type: 'authenticate',
        expiresAt: { $gt: new Date() },
    });

    if (!storedChallenge) {
        res.status(401).json({
            message: 'Passkey challenge expired, invalid, or already used. Please try again.',
        });
        return;
    }

    const passkey = await Passkey.findOne({ credentialId: credential.id });
    if (!passkey) {
        res.status(401).json({ message: 'Passkey authentication failed.' });
        return;
    }

    const dentist = await Dentist.findById(passkey.userId);
    if (!dentist) {
        res.status(401).json({ message: 'Passkey authentication failed.' });
        return;
    }

    if (!dentist.isVerified) {
        res.status(403).json({ message: 'Account not verified. Please verify your email first.' });
        return;
    }

    let verification;
    try {
        verification = await verifyAuthenticationResponse({
            response: credential,
            expectedChallenge: storedChallenge.challenge,
            expectedOrigin: config.expectedOrigin,
            expectedRPID: config.rpID,
            requireUserVerification: true,
            credential: {
                id: passkey.credentialId,
                publicKey: new Uint8Array(passkey.publicKey),
                counter: passkey.counter,
                transports: passkey.transports,
            },
        });
    } catch {
        res.status(401).json({ message: 'Passkey authentication failed.' });
        return;
    }

    if (!verification.verified) {
        res.status(401).json({ message: 'Passkey authentication failed.' });
        return;
    }

    // Persist updated signature counter (replay/clone protection)
    passkey.counter = verification.authenticationInfo.newCounter;
    await passkey.save();

    // Issue the exact same JWT + HttpOnly refresh_token cookie as password login
    const session = await issueAuthSession(res, dentist);

    res.json({
        message: 'Login successful',
        user: session.user,
        token: session.token,
    });
});
