import mongoose, { Document, Schema } from 'mongoose';

export enum Gender {
    MALE = 'MALE',
    FEMALE = 'FEMALE',
}

// Define the X-ray reference interface
export interface IXRayRef {
    xrayId: mongoose.Types.ObjectId;
}

// Define the interface for Patient document
export interface IPatient extends Document {
    _id: mongoose.Types.ObjectId;
    firstName: string;
    middleName?: string;
    lastName: string;
    userName: string;
    clinicId: number;
    gender: Gender;
    email?: string;
    birthDate: Date;
    age?: number;
    phone?: string;
    medicalHistory?: string;
    dentalHistory?: string;
    xRays: IXRayRef[];
    dentistId: mongoose.Types.ObjectId; // DB-level ownership
    createdAt: Date;
    updatedAt: Date;
}

const patientSchema = new Schema<IPatient>({
    firstName: {
        type: String,
        required: true,
        minlength: 2,
        maxlength: 20,
    },
    middleName: {
        type: String,
        required: false,
    },
    lastName: {
        type: String,
        required: true,
        minlength: 2,
        maxlength: 20,
    },
    userName: {
        type: String,
    },
    clinicId: {
        type: Number,
        required: true,
    },
    gender: {
        type: String,
        enum: Object.values(Gender),
        required: true,
    },
    email: {
        type: String,
        minlength: 5,
        maxlength: 120,
    },
    birthDate: {
        type: Date,
        required: true,
    },
    age: {
        type: Number,
    },
    phone: {
        type: String,
    },
    medicalHistory: {
        type: String,
    },
    dentalHistory: {
        type: String,
    },
    xRays: [{
        xrayId: {
            type: Schema.Types.ObjectId,
            ref: 'xrays',
        },
    }],
    dentistId: {
        type: Schema.Types.ObjectId,
        ref: 'dentists',
        required: true,
        index: true, // enables fast dentist-scoped queries
    },
}, { timestamps: true });

const Patient = mongoose.model<IPatient>('patients', patientSchema);
export default Patient;
