import mongoose, { Document, Schema } from 'mongoose';

export interface IPatientRef {
    patientId: mongoose.Types.ObjectId;
    patientName: string;
    patientClinicId: number;
}

export interface IDentist extends Document {
    _id: mongoose.Types.ObjectId;
    firstName?: string;
    lastName?: string;
    userName: string;
    email: string;
    password: string;
    isVerified: boolean;
    OTP?: string;
    OTPCreationTime?: Date;
    // OTP brute-force throttling
    otpAttempts?: number;
    otpLockoutUntil?: Date;
    // Refresh token (stored as SHA-256 hash for fast indexed lookup)
    refreshToken?: string;
    refreshTokenExpiry?: Date;
    yearsOfExperience?: number;
    medicalId?: string;
    clinicAddress?: string;
    clinicPhone?: string;
    patients: IPatientRef[];
    createdAt: Date;
    updatedAt: Date;
}

const dentistSchema = new Schema<IDentist>({
    firstName: {
        type: String,
        minlength: 2,
        maxlength: 20
    },
    lastName: {
        type: String,
        minlength: 2,
        maxlength: 20
    },
    userName: {
        type: String,
    },
    email: {
        type: String,
        required: true,
        minlength: 10,
        maxlength: 30,
        unique: true
    },
    password: {
        type: String,
        required: true,
        minlength: 6,
        maxlength: 100, // hashed passwords are long; Joi validates plain-text length at API layer
    },
    isVerified: {
        type: Boolean,
        default: false,
    },
    OTP: {
        type: String,
    },
    OTPCreationTime: {
        type: Date,
    },
    // OTP brute-force throttling
    otpAttempts: {
        type: Number,
        default: 0,
    },
    otpLockoutUntil: {
        type: Date,
    },
    // Refresh token — SHA-256 hashed, indexed for O(1) rotation lookups
    refreshToken: {
        type: String,
        index: true,
        sparse: true,   // allow multiple documents with no refreshToken
    },
    refreshTokenExpiry: {
        type: Date,
    },
    yearsOfExperience: {
        type: Number,
    },
    medicalId: {
        type: String,
    },
    clinicAddress: {
        type: String,
    },
    clinicPhone: {
        type: String,
    },
    patients: [{
        patientId: {
            type: Schema.Types.ObjectId,
            ref: 'patients',
        },
        patientName: String,
        patientClinicId: Number,
    }],
}, { timestamps: true });

const Dentist = mongoose.model<IDentist>('dentists', dentistSchema);
export default Dentist;