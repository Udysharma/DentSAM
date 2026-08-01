import mongoose, { Document, Schema } from 'mongoose';

// Define the interface for Feedback document
export interface IFeedback extends Document {
    _id: mongoose.Types.ObjectId;
    feedback: string;
    dentistId: mongoose.Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
}

const feedbackSchema = new Schema<IFeedback>({
    feedback: {
        type: String,
        required: true,
    },
    dentistId: {
        type: Schema.Types.ObjectId,
        ref: 'dentists',
    },
}, { timestamps: true });

const Feedback = mongoose.model<IFeedback>('feedbacks', feedbackSchema);
export default Feedback;