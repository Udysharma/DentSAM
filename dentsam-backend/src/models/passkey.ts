import mongoose, { Document, Schema } from 'mongoose';

export interface IPasskey extends Document {
    _id: mongoose.Types.ObjectId;
    credentialId: string;
    userId: mongoose.Types.ObjectId;
    publicKey: Buffer;
    counter: number;
    transports: string[];
    deviceName: string;
    createdAt: Date;
    updatedAt: Date;
}

const passkeySchema = new Schema<IPasskey>(
    {
        credentialId: {
            type: String,
            required: true,
            unique: true,
            index: true,
        },
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'dentists',
            required: true,
            index: true,
        },
        publicKey: {
            type: Buffer,
            required: true,
        },
        counter: {
            type: Number,
            required: true,
            default: 0,
        },
        transports: {
            type: [String],
            default: [],
        },
        deviceName: {
            type: String,
            trim: true,
            maxlength: 60,
            default: 'Passkey device',
        },
    },
    {
        collection: 'passkeys',
        timestamps: true,
    }
);

const Passkey = mongoose.model<IPasskey>('passkeys', passkeySchema);
export default Passkey;
