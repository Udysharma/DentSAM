import { createContext, useContext, useCallback } from 'react';
import { toast } from 'sonner';

/* ─── Types ─────────────────────────────────────────────────── */
export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastContextValue {
    showToast: (message: string, type?: ToastType) => void;
}

/* ─── Context ────────────────────────────────────────────────── */
const ToastContext = createContext<ToastContextValue>({ showToast: () => {} });

export function useToast() {
    return useContext(ToastContext);
}

/* ─── Provider ───────────────────────────────────────────────── */
export function ToastProvider({ children }: { children: React.ReactNode }) {
    const showToast = useCallback((message: string, type: ToastType = 'info') => {
        switch (type) {
            case 'success': toast.success(message); break;
            case 'error': toast.error(message); break;
            case 'warning': toast.warning(message); break;
            default: toast.info(message); break;
        }
    }, []);

    return (
        <ToastContext.Provider value={{ showToast }}>
            {children}
        </ToastContext.Provider>
    );
}
