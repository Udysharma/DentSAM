import express, { Request, Response, NextFunction } from 'express';
import multer from 'multer';

import validateToken from '../middlewares/validateToken';
import {
    addPatient,
    addFeedback,
    getPatient,
    getPatients,
    editPatient,
    deletePatient,
    addPatientXray,
    getPatientXrays,
    addDetectionComment,
    updateXrayDetails,
    deleteXray,
    getDentistProfile,
    updateDentistProfile,
} from '../controllers/dentistControllers';

const router = express.Router();

// Doctor Profile
router.get('/profile', validateToken, getDentistProfile);
router.patch('/profile', validateToken, updateDentistProfile);

// ── Multer configuration ──────────────────────────────────────────────────────
// • memoryStorage: buffers in memory so we can stream to Cloudinary
// • limits:        rejects files > 10 MB before they hit the controller
// • fileFilter:    only allows X-ray images and PDF reports
const ALLOWED_MIME_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/bmp',
    'image/tiff',
    'application/pdf',
]);

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024, // 10 MB per file
        files: 2,                    // max 2 files per request (xray + reportPdf)
    },
    fileFilter: (_req, file, cb) => {
        if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
            cb(null, true);
        } else {
            // Passing an Error rejects the file and triggers the multer error handler below
            cb(new Error(`Unsupported file type: ${file.mimetype}. Allowed: JPEG, PNG, WEBP, BMP, TIFF, PDF.`));
        }
    },
});

// Patient CRUD
router.get('/patients',                         validateToken, getPatients);
router.post('/patients',                         validateToken, addPatient);
router.get('/patients/:patientClinicId',          validateToken, getPatient);
router.patch('/patients/:patientClinicId',        validateToken, editPatient);
router.delete('/patients/:patientClinicId',       validateToken, deletePatient);

// X-Ray routes
router.post(
    '/patients/:patientClinicId/xrays',
    validateToken,
    upload.fields([{ name: 'xray', maxCount: 1 }, { name: 'reportPdf', maxCount: 1 }]),
    addPatientXray
);
router.get('/patients/:patientClinicId/xrays',   validateToken, getPatientXrays);
router.delete('/xrays/:xrayId',                  validateToken, deleteXray);

// Detection comment & clinical plan sync
router.post('/xrays/:xrayId/comments',           validateToken, addDetectionComment);
router.patch('/xrays/:xrayId',                   validateToken, updateXrayDetails);

// ── Multer error handler ──────────────────────────────────────────────────────
// Multer errors have a specific shape; map them to descriptive HTTP responses
// instead of the generic 500 that would otherwise be returned by the global handler.
router.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            res.status(413).json({ error: 'File too large. Maximum allowed size is 10 MB.' });
            return;
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
            res.status(400).json({ error: 'Too many files. Maximum 2 files per upload.' });
            return;
        }
        res.status(400).json({ error: `Upload error: ${err.message}` });
        return;
    }
    // File type rejection (from fileFilter)
    if (err instanceof Error && err.message.startsWith('Unsupported file type')) {
        res.status(415).json({ error: err.message });
        return;
    }
    _next(err);
});

export default router;
