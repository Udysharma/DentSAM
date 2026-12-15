import joi from 'joi';

const ASC_SEQ = '01234567890123456789';
const DESC_SEQ = '98765432109876543210';

export function isFakeIndianMobile(digits: string): string | null {
    if (!/^[6-9]\d{9}$/.test(digits)) {
        return 'Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9';
    }
    if (/(.)\1{6,}/.test(digits) || new Set(digits).size <= 2) {
        return 'Please enter a genuine Indian mobile number (not repeated digits)';
    }
    for (let i = 0; i <= digits.length - 7; i++) {
        const chunk = digits.slice(i, i + 7);
        if (ASC_SEQ.includes(chunk) || DESC_SEQ.includes(chunk)) {
            return 'Please enter a genuine Indian mobile number (sequential digits are not allowed)';
        }
    }
    return null;
}

export const registerValidation = (data: unknown) => {
    const schema = joi.object({
        firstName: joi.string().min(2).max(20).required(),
        lastName: joi.string().min(2).max(20).required(),
        email: joi.string().min(5).max(120).email().required(),
        password: joi.string().min(6).max(50).required(),
        medicalId: joi.string().required(),
        yearsOfExperience: joi.number(),
        clinicAddress: joi.string().optional().allow(''),
        clinicPhone: joi
            .string()
            .optional()
            .allow('')
            .custom((value: string, helpers) => {
                if (!value) return value;
                const compact = value.replace(/[\s-]/g, '');
                const match = compact.match(/^\+91([6-9]\d{9})$/);
                if (!match) {
                    return helpers.message({
                        custom: 'Clinic phone must be in +91 format with a valid 10-digit Indian mobile number starting with 6-9',
                    });
                }
                const fakeMsg = isFakeIndianMobile(match[1]);
                if (fakeMsg) {
                    return helpers.message({ custom: fakeMsg });
                }
                return `+91 ${match[1]}`;
            }),
    });

    return schema.validate(data).error;
};

export const logInValidation = (data: unknown) => {
    const schema = joi.object({
        email: joi.string().min(5).max(120).email().required(),
        password: joi.string().min(6).max(50).required(),
    });

    return schema.validate(data).error;
};

export const patientValidation = (data: unknown) => {
    const schema = joi.object({
        firstName: joi.string().min(2).max(20).required(),
        middleName: joi.string().min(1).max(20).optional().allow(''),
        lastName: joi.string().min(2).max(20).required(),
        clinicId: joi.number().required(),
        gender: joi.string().required(),
        birthDate: joi.date().required(),
        email: joi.string().min(5).max(120).email().optional().allow(''),
        phone: joi.string().optional().allow(''),
        medicalHistory: joi.string().optional().allow(''),
        dentalHistory: joi.string().optional().allow(''),
    });

    return schema.validate(data).error;
};

export const feedbackValidation = (data: unknown) => {
    const schema = joi.object({
        feedback: joi.string().required(),
    });

    return schema.validate(data).error;
};