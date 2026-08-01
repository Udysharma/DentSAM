declare global {
    namespace Express {
        interface Request {
            dentistId?: string;
            user?: any;
        }
    }
}

export {};