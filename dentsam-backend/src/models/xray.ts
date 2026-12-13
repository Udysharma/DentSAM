import mongoose, { Document, Schema } from 'mongoose';

export interface IXRay extends Document {
    _id: mongoose.Types.ObjectId;
    imageUrl: string;
    patientId: mongoose.Types.ObjectId;
    dentistId: mongoose.Types.ObjectId;
    reportPdfUrl?: string;
    detectionComment?: string;
    detectionResult?: Record<string, unknown>;
    taggedTeeth?: string[];
    treatmentPlan?: unknown[];
    createdAt: Date;
    updatedAt: Date;
}

const xraySchema = new Schema<IXRay>({
    imageUrl: {
        type: String,
        required: true,
    },
    patientId: {
        type: Schema.Types.ObjectId,
        ref: 'patients',
        required: true,
    },
    dentistId: {
        type: Schema.Types.ObjectId,
        ref: 'dentists',
        required: true,
    },
    reportPdfUrl: {
        type: String,
    },
    detectionComment: {
        type: String,
    },
    detectionResult: {
        type: Schema.Types.Mixed,
    },
    taggedTeeth: {
        type: [String],
        default: [],
    },
    treatmentPlan: {
        type: Schema.Types.Mixed,
    },
}, { timestamps: true });

const XRay = mongoose.model<IXRay>('xrays', xraySchema);
export default XRay;