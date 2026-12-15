import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler'; // unified — was split across two imports
import _ from 'lodash';
import axios from 'axios';
import FormData from 'form-data';
import * as bcrypt from 'bcryptjs';

import Dentist, { IDentist } from '../models/dentist';
import Patient, { IPatient } from '../models/patient';
import { patientValidation, feedbackValidation } from '../middlewares/validateData';
import { generateUserName } from '../helpers/generateUserName';
import { calculateAge } from '../helpers/calculateAge';
import Feedback, { IFeedback } from '../models/feedback';
import XRay, { IXRay } from '../models/xray';
import { uploadToCloudinary, deleteFromCloudinary } from '../helpers/uploadImage';
import { cacheGet, cacheSet, cacheDelPrefix, dentistCacheKeys } from '../helpers/cache';

// Allowed fields for patient update — prevents mass-assignment of _id, __v, etc.
const PATIENT_UPDATE_WHITELIST = [
    'firstName', 'middleName', 'lastName', 'clinicId',
    'gender', 'email', 'birthDate', 'phone',
    'medicalHistory', 'dentalHistory',
];

const AI_MODEL_URL = process.env.AI_MODEL_URL || 'http://localhost:4002/detect';

// ================= ADD PATIENT =================
export const addPatient = asyncHandler(async (req: Request, res: Response) => {
    const dentistId = req.dentistId;
    const patient = req.body;

    const error = patientValidation(patient);
    if (error) {
        res.status(400).json({ error: error.details[0].message });
        return;
    }

    const dentist: IDentist | null = await Dentist.findById(dentistId);
    if (!dentist) {
        res.status(404).json({ error: 'Dentist not found!' });
        return;
    }

    const patientExists = _.find(
        dentist.patients,
        (dentistPatient: any) => dentistPatient.patientClinicId === patient.clinicId,
    );
    if (patientExists) {
        res.status(400).json({ error: 'Patient clinic id already exists!' });
        return;
    }

    patient.userName = generateUserName(patient.firstName, patient.middleName, patient.lastName);
    patient.age = calculateAge(patient.birthDate);

    // Store dentistId on the patient document for DB-level ownership checks
    const createdPatient: IPatient = await Patient.create({
        ...patient,
        dentistId,
    });

    dentist.patients.push({
        patientId: createdPatient._id,
        patientName: createdPatient.userName,
        patientClinicId: createdPatient.clinicId,
    });
    await dentist.save();
    await cacheDelPrefix(dentistCacheKeys(dentistId).prefix);

    res.json(createdPatient);
});

// ================= ADD FEEDBACK =================
export const addFeedback = asyncHandler(async (req: Request, res: Response) => {
    const dentistId = req.dentistId;
    const feedback = req.body;

    const error = feedbackValidation(feedback);
    if (error) {
        res.status(400).json({ error: error.details[0].message });
        return;
    }

    feedback.dentistId = dentistId;
    const createdFeedback: IFeedback = await Feedback.create(feedback);

    res.json(createdFeedback);
});

// ================= GET PATIENT =================
export const getPatient = asyncHandler(async (req: Request, res: Response) => {
    const dentistId = req.dentistId;
    const { patientClinicId } = req.params;
    const cacheKey = dentistCacheKeys(dentistId).patient(patientClinicId);
    const cached = await cacheGet<IPatient>(cacheKey);
    if (cached) {
        res.json(cached);
        return;
    }

    const dentist: IDentist | null = await Dentist.findById(dentistId);
    if (!dentist) {
        res.status(404).json({ error: 'Dentist not found!' });
        return;
    }

    const patientRef = _.find(
        dentist.patients,
        (patient: any) => patient.patientClinicId === Number(patientClinicId)
    );
    if (!patientRef) {
        res.status(400).json({ error: 'Wrong patient clinic id!' });
        return;
    }

    // DB-level ownership: query includes dentistId so a patient can never
    // be retrieved by a dentist who doesn't own them, even if a patientId
    // is somehow guessed or injected.
    const patient: IPatient | null = await Patient.findOne({
        _id: patientRef.patientId,
        dentistId,
    });
    if (!patient) {
        res.status(404).json({ error: 'Patient not found!' });
        return;
    }

    await cacheSet(cacheKey, patient.toObject(), 180);
    res.json(patient);
});

// ================= EDIT PATIENT =================
export const editPatient = asyncHandler(async (req: Request, res: Response) => {
    const dentistId = req.dentistId;
    const { patientClinicId } = req.params;

    const dentist: IDentist | null = await Dentist.findById(dentistId);
    if (!dentist) {
        res.status(404).json({ error: 'Dentist not found!' });
        return;
    }

    const patientIndex = _.findIndex(
        dentist.patients,
        (patient: any) => patient.patientClinicId === Number(patientClinicId),
    );

    if (patientIndex === -1) {
        res.status(400).json({ error: 'Wrong patient clinic id!' });
        return;
    }

    const patient: IPatient | null = await Patient.findOne({
        _id: dentist.patients[patientIndex].patientId,
        dentistId, // DB-level ownership check
    });
    if (!patient) {
        res.status(404).json({ error: 'Patient not found!' });
        return;
    }

    // Only allow whitelisted fields — prevents mass-assignment of _id, __v, dentistId, etc.
    const safeUpdates = _.pick(req.body, PATIENT_UPDATE_WHITELIST);

    if (safeUpdates.clinicId && safeUpdates.clinicId !== Number(patientClinicId)) {
        const patientExists = _.find(
            dentist.patients,
            (p: any) => p.patientClinicId === safeUpdates.clinicId
        );
        if (patientExists) {
            res.status(400).json({ error: 'Another patient with this clinic id already exists!' });
            return;
        }
    }

    const updatedPatient = {
        ...patient.toObject(),
        ...safeUpdates,
    };

    updatedPatient.userName = generateUserName(
        updatedPatient.firstName,
        updatedPatient.middleName,
        updatedPatient.lastName,
    );

    // Recalculate age if birthDate changed
    if (safeUpdates.birthDate) {
        updatedPatient.age = calculateAge(updatedPatient.birthDate);
    }

    await Patient.updateOne({ _id: patient._id }, updatedPatient);

    dentist.patients[patientIndex].patientName = updatedPatient.userName;
    dentist.patients[patientIndex].patientClinicId = updatedPatient.clinicId;
    await dentist.save();
    await cacheDelPrefix(dentistCacheKeys(dentistId).prefix);

    res.json(updatedPatient);
});

// ================= ADD PATIENT X-RAY =================
export const addPatientXray = asyncHandler(async (req: Request, res: Response) => {
    const dentistId = req.dentistId;
    const { patientClinicId } = req.params;

    const reqWithFile = req as any;
    const xrayFile = reqWithFile.files?.['xray']?.[0];
    const reportPdfFile = reqWithFile.files?.['reportPdf']?.[0];

    if (!xrayFile || !xrayFile.buffer) {
        res.status(400).json({ error: 'Image file not provided in the request!' });
        return;
    }

    const dentist: IDentist | null = await Dentist.findById(dentistId);
    if (!dentist) {
        res.status(404).json({ error: 'Dentist not found!' });
        return;
    }

    const patientRef = _.find(
        dentist.patients,
        (p: any) => p.patientClinicId === Number(patientClinicId)
    );
    if (!patientRef) {
        res.status(404).json({ error: 'Patient not found!' });
        return;
    }

    const patient: IPatient | null = await Patient.findOne({
        _id: patientRef.patientId,
        dentistId, // DB-level ownership check
    });
    if (!patient) {
        res.status(404).json({ error: 'Patient not found!' });
        return;
    }

    // Upload file to Cloudinary
    let imageUrl = '';
    let reportPdfUrl = '';
    try {
        imageUrl = await uploadToCloudinary(xrayFile.buffer, 'image');
        if (reportPdfFile && reportPdfFile.buffer) {
            reportPdfUrl = await uploadToCloudinary(reportPdfFile.buffer, 'auto');
        }
    } catch (error) {
        console.error('Error uploading to Cloudinary:', error);
        res.status(500).json({ error: 'Failed to upload files to Cloudinary' });
        return;
    }

    // Prefer client-supplied detections when the studio already ran /detect,
    // avoiding a duplicate Modal round-trip on save.
    let detectionResult: any = undefined;
    let aiStatus: 'success' | 'failed' | 'no_detections' = 'failed';

    if (req.body?.detectionResult !== undefined) {
        try {
            const parsed =
                typeof req.body.detectionResult === 'string'
                    ? JSON.parse(req.body.detectionResult)
                    : req.body.detectionResult;
            if (Array.isArray(parsed)) {
                detectionResult = parsed;
                aiStatus = parsed.length > 0 ? 'success' : 'no_detections';
            }
        } catch {
            // Fall through cleanly to backend AI call if malformed
        }
    }

    if (detectionResult === undefined) {
        try {
            const formData = new FormData();
            formData.append(
                'image_file', xrayFile.buffer,
                { filename: xrayFile.originalname || 'image.jpg' });

            const aiResponse = await axios.post(AI_MODEL_URL, formData, {
                headers: { ...formData.getHeaders() },
                timeout: 120000, // 2 min timeout for cold-starts
            });
            detectionResult = aiResponse.data;

            if (Array.isArray(detectionResult) && detectionResult.length > 0) {
                aiStatus = 'success';
                console.log(`✅ AI model detection successful: ${detectionResult.length} objects found.`);
            } else {
                aiStatus = 'no_detections';
                console.log('✅ AI model ran successfully — no objects detected.');
            }
        } catch (error: any) {
            aiStatus = 'failed';
            console.error('❌ Error calling AI model:', error?.message);
        }
    }

    let taggedTeeth: string[] = [];
    if (req.body?.taggedTeeth) {
        try {
            const parsed = typeof req.body.taggedTeeth === 'string'
                ? JSON.parse(req.body.taggedTeeth)
                : req.body.taggedTeeth;
            if (Array.isArray(parsed)) {
                taggedTeeth = parsed.map((t: unknown) => String(t)).slice(0, 32);
            }
        } catch { /* ignore malformed metadata */ }
    }

    let treatmentPlan: unknown[] | undefined = undefined;
    if (req.body?.treatmentPlan) {
        try {
            const parsed = typeof req.body.treatmentPlan === 'string'
                ? JSON.parse(req.body.treatmentPlan)
                : req.body.treatmentPlan;
            if (Array.isArray(parsed)) {
                treatmentPlan = parsed;
            }
        } catch { /* ignore malformed metadata */ }
    }

    const xray: IXRay = await XRay.create({
        imageUrl,
        reportPdfUrl: reportPdfUrl || undefined,
        patientId: patient._id,
        dentistId,
        detectionResult,
        taggedTeeth,
        treatmentPlan,
    });

    patient.xRays.push({ xrayId: xray._id });
    await patient.save();
    await cacheDelPrefix(dentistCacheKeys(dentistId).prefix);

    res.status(201).json({ ...xray.toObject(), aiStatus });
});

// ================= GET PATIENT X-RAYS =================
export const getPatientXrays = asyncHandler(async (req: Request, res: Response) => {
    const dentistId = req.dentistId;
    const { patientClinicId } = req.params;
    const cacheKey = dentistCacheKeys(dentistId).xrays(patientClinicId);
    const cached = await cacheGet<IXRay[]>(cacheKey);
    if (cached) {
        res.json(cached);
        return;
    }

    const dentist: IDentist | null = await Dentist.findById(dentistId);
    if (!dentist) {
        res.status(404).json({ error: 'Dentist not found!' });
        return;
    }

    const patientRef = _.find(
        dentist.patients,
        (p: any) => p.patientClinicId === Number(patientClinicId)
    );
    if (!patientRef) {
        res.status(404).json({ error: 'Patient not found!' });
        return;
    }

    const xrays = await XRay.find({ patientId: patientRef.patientId, dentistId });
    await cacheSet(cacheKey, xrays.map((x) => x.toObject()), 120);

    res.json(xrays);
});

// ================= ADD DETECTION COMMENT =================
export const addDetectionComment = asyncHandler(async (req: Request, res: Response) => {
    const dentistId = req.dentistId;
    const { xrayId } = req.params;
    const { comment } = req.body;

    const xray: IXRay | null = await XRay.findById(xrayId);
    if (!xray) {
        res.status(404).json({ error: 'X-ray not found!' });
        return;
    }

    // Ownership check: only the dentist who uploaded the X-ray can add a comment
    if (xray.dentistId?.toString() !== dentistId) {
        res.status(403).json({ error: 'Access denied: you do not own this X-ray.' });
        return;
    }

    xray.detectionComment = comment;
    await xray.save();
    await cacheDelPrefix(dentistCacheKeys(dentistId).prefix);

    res.json(xray);
});

// ================= UPDATE X-RAY DETAILS (Notes / Tagged Teeth / Cost Plan) =================
export const updateXrayDetails = asyncHandler(async (req: Request, res: Response) => {
    const dentistId = req.dentistId;
    const { xrayId } = req.params;
    const { detectionComment, taggedTeeth, treatmentPlan } = req.body;

    const xray: IXRay | null = await XRay.findById(xrayId);
    if (!xray) {
        res.status(404).json({ error: 'X-ray not found!' });
        return;
    }

    if (xray.dentistId?.toString() !== dentistId) {
        res.status(403).json({ error: 'Access denied: you do not own this X-ray.' });
        return;
    }

    if (typeof detectionComment === 'string') {
        xray.detectionComment = detectionComment;
    }
    if (Array.isArray(taggedTeeth)) {
        xray.taggedTeeth = taggedTeeth.map((t) => String(t)).slice(0, 32);
    }
    if (Array.isArray(treatmentPlan)) {
        xray.treatmentPlan = treatmentPlan;
    }

    await xray.save();
    await cacheDelPrefix(dentistCacheKeys(dentistId).prefix);
    res.json(xray);
});

// ================= GET ALL PATIENTS =================
export const getPatients = asyncHandler(async (req: Request, res: Response) => {
    const dentistId = req.dentistId;
    const cacheKey = dentistCacheKeys(dentistId).patients;
    const cached = await cacheGet<any[]>(cacheKey);
    if (cached) {
        res.json(cached);
        return;
    }

    const dentist: IDentist | null = await Dentist.findById(dentistId);
    if (!dentist) {
        res.status(404).json({ error: 'Dentist not found!' });
        return;
    }

    // DB-level ownership: filter by dentistId rather than relying solely
    // on the dentist.patients reference array.
    const patientIds = dentist.patients.map((p: any) => p.patientId).filter(Boolean);
    const patients = await Patient.find({
        _id: { $in: patientIds },
        dentistId, // ensures only this dentist's patients are returned
    });

    const countMap = new Map<string, number>();
    if (patientIds.length > 0) {
        try {
            const xrayCounts = await XRay.aggregate([
                { $match: { patientId: { $in: patientIds }, dentistId: dentist._id } },
                { $group: { _id: '$patientId', count: { $sum: 1 } } },
            ]);
            for (const row of xrayCounts) {
                countMap.set(String(row._id), row.count);
            }
        } catch {
            // Fall back cleanly to patient.xRays array lengths
        }
    }

    const enriched = patients.map((p) => ({
        ...p.toObject(),
        xrayCount: countMap.get(String(p._id)) ?? p.xRays?.length ?? 0,
    }));

    await cacheSet(cacheKey, enriched, 120);
    res.json(enriched);
});

// ================= DELETE PATIENT =================
export const deletePatient = asyncHandler(async (req: Request, res: Response) => {
    const dentistId = req.dentistId;
    const { patientClinicId } = req.params;

    const dentist: IDentist | null = await Dentist.findById(dentistId);
    if (!dentist) {
        res.status(404).json({ error: 'Dentist not found!' });
        return;
    }

    const patientIndex = _.findIndex(
        dentist.patients,
        (p: any) => p.patientClinicId === Number(patientClinicId)
    );
    if (patientIndex === -1) {
        res.status(404).json({ error: 'Patient not found!' });
        return;
    }

    const patientId = dentist.patients[patientIndex].patientId;

    const patientXrays = await XRay.find({ patientId });
    await Promise.allSettled(
        patientXrays.flatMap((x) => [
            deleteFromCloudinary(x.imageUrl),
            deleteFromCloudinary(x.reportPdfUrl),
        ])
    );

    // Delete all x-rays belonging to this patient
    await XRay.deleteMany({ patientId });

    // Delete the patient document (ownership enforced by dentistId filter)
    await Patient.findOneAndDelete({ _id: patientId, dentistId });

    // Remove from dentist's patients array
    dentist.patients.splice(patientIndex, 1);
    await dentist.save();
    await cacheDelPrefix(dentistCacheKeys(dentistId).prefix);

    res.json({ message: 'Patient and all associated X-rays deleted successfully.' });
});

// ================= DELETE X-RAY =================
export const deleteXray = asyncHandler(async (req: Request, res: Response) => {
    const dentistId = req.dentistId;
    const { xrayId } = req.params;

    const xray: IXRay | null = await XRay.findById(xrayId);
    if (!xray) {
        res.status(404).json({ error: 'X-ray not found!' });
        return;
    }

    if (xray.dentistId?.toString() !== dentistId) {
        res.status(403).json({ error: 'Access denied: you do not own this X-ray.' });
        return;
    }

    // Remove xray ref from patient
    await Patient.updateOne(
        { _id: xray.patientId },
        { $pull: { xRays: { xrayId: xray._id } } }
    );

    // (Optional) Implement Cloudinary deletion here if required.

    await Promise.allSettled([
        deleteFromCloudinary(xray.imageUrl),
        deleteFromCloudinary(xray.reportPdfUrl),
    ]);

    await XRay.findByIdAndDelete(xrayId);
    await cacheDelPrefix(dentistCacheKeys(dentistId).prefix);

    res.json({ message: 'X-ray deleted successfully.' });
});

// ================= GET DENTIST PROFILE =================
export const getDentistProfile = asyncHandler(async (req: Request, res: Response) => {
    const dentistId = req.dentistId;
    const cacheKey = dentistCacheKeys(dentistId).profile;
    const cached = await cacheGet<IDentist>(cacheKey);
    if (cached) {
        res.json(cached);
        return;
    }

    const dentist: IDentist | null = await Dentist.findById(dentistId).select(
        '-password -OTP -OTPCreationTime -otpAttempts -otpLockoutUntil -refreshToken -refreshTokenExpiry'
    );

    if (!dentist) {
        res.status(404).json({ error: 'Dentist profile not found!' });
        return;
    }

    await cacheSet(cacheKey, dentist.toObject(), 180);
    res.json(dentist);
});

// ================= UPDATE DENTIST PROFILE =================
export const updateDentistProfile = asyncHandler(async (req: Request, res: Response) => {
    const dentistId = req.dentistId;
    const {
        firstName,
        lastName,
        yearsOfExperience,
        medicalId,
        clinicAddress,
        clinicPhone,
        currentPassword,
        newPassword
    } = req.body;

    const dentist: IDentist | null = await Dentist.findById(dentistId);
    if (!dentist) {
        res.status(404).json({ error: 'Dentist profile not found!' });
        return;
    }

    if (firstName !== undefined) dentist.firstName = String(firstName).trim();
    if (lastName !== undefined) dentist.lastName = String(lastName).trim();
    if (yearsOfExperience !== undefined) dentist.yearsOfExperience = Number(yearsOfExperience) || 0;
    if (medicalId !== undefined) dentist.medicalId = String(medicalId).trim();
    if (clinicAddress !== undefined) dentist.clinicAddress = String(clinicAddress).trim();
    if (clinicPhone !== undefined) dentist.clinicPhone = String(clinicPhone).trim();

    // Update userName if names changed
    if (dentist.firstName || dentist.lastName) {
        dentist.userName = generateUserName(dentist.firstName || '', dentist.lastName || '');
    }

    // Optional password change
    if (newPassword) {
        if (!currentPassword) {
            res.status(400).json({ error: 'Current password is required to set a new password.' });
            return;
        }
        const isMatch = await bcrypt.compare(currentPassword, dentist.password);
        if (!isMatch) {
            res.status(400).json({ error: 'Incorrect current password.' });
            return;
        }
        if (String(newPassword).length < 6) {
            res.status(400).json({ error: 'New password must be at least 6 characters.' });
            return;
        }
        dentist.password = await bcrypt.hash(newPassword, 10);
    }

    await dentist.save();
    await cacheDelPrefix(dentistCacheKeys(dentistId).prefix);

    const sanitized = dentist.toObject();
    delete (sanitized as any).password;
    delete (sanitized as any).OTP;
    delete (sanitized as any).refreshToken;

    res.json({
        message: 'Profile updated successfully!',
        dentist: sanitized
    });
});