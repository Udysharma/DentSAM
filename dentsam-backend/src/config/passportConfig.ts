import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import * as bcrypt from 'bcryptjs';
import Dentist from '../models/dentist';
import { generateToken } from '../helpers/generateToken';

require('dotenv').config();

const BACKEND_BASE_URL = (process.env.BACKEND_BASE_URL || 'http://localhost:4001').trim();
// Prefer GOOGLE_CALLBACK_URL if explicitly set (production), otherwise derive from BACKEND_BASE_URL.
// The value here MUST exactly match the Authorized Redirect URI in Google Cloud Console.
const GOOGLE_CALLBACK_URL = (
    process.env.GOOGLE_CALLBACK_URL ||
    `${BACKEND_BASE_URL}/api/auth/google/callback`
).trim();

passport.use(
    new GoogleStrategy(
        {
            clientID: process.env.CLIENT_ID!,
            clientSecret: process.env.CLIENT_SECRET!,
            callbackURL: GOOGLE_CALLBACK_URL,
        },
        async (accessToken, refreshToken, profile, done) => {
            try {
                const email = profile.emails?.[0].value;
                if (!email) return done(new Error('No email found'));

                let dentist = await Dentist.findOne({ email });

                if (!dentist) {
                    dentist = await Dentist.create({
                        email,
                        userName: profile.displayName,
                        password: await bcrypt.hash(Math.random().toString(36), 10),
                        isVerified: true,
                        firstName: profile.name?.givenName || '',
                        lastName: profile.name?.familyName || '',
                    });
                }

                const dentistName = `${dentist.firstName || ''} ${dentist.lastName || ''}`.trim() || dentist.userName;
                const token = generateToken(dentist._id.toString(), dentistName, dentist.email);
                return done(null, { dentist, token });
            } catch (error) {
                return done(error as Error);
            }
        }
    )
);

export default passport;