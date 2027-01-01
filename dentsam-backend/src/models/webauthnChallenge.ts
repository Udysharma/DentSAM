import mongoose, { Document, Schema } from 'mongoose';

export type WebAuthnChallengeType = 'register' | 'authenticate';

export interface IWebAuthnChallenge extends Document {
    _id: mongoose.Types.ObjectId;
    challenge: string;
    userId?: mongoose.Types.ObjectId;
    type: WebAuthnChallengeType;
    expiresAt: Date;
    createdAt: Date;
}

const webAuthnChallengeSchema = new Schema<IWebAuthnChallenge>(
    {
        challenge: {
            type: String,
            required: true,
            unique: true,
            index: true,
        },
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'dentists',
            required: false,
            index: true,
        },
        type: {
            type: String,
            enum: ['register', 'authenticate'],
            required: true,
        },
        expiresAt: {
            type: Date,
            required: true,
            index: { expireAfterSeconds: 0 }, // MongoDB TTL removes expired challenges automatically
        },
    },
    {
        collection: 'webauthn_challenges',
        timestamps: true,
    }
);

const WebAuthnChallenge = mongoose.model<IWebAuthnChallenge>(
    'webauthn_challenges',
    webAuthnChallengeSchema
);
export default WebAuthnChallenge;
