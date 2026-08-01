/**
 * Calculates the age (in whole years) from a given birth date.
 * Uses calendar-aware arithmetic so leap-year and month-boundary
 * edge cases are handled correctly.
 */
export const calculateAge = (birthDate: Date): number => {
    const today = new Date();
    const birth = new Date(birthDate);

    let age = today.getFullYear() - birth.getFullYear();

    // Subtract one year if the birthday hasn't occurred yet this year
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
    }

    return Math.max(0, age); // guard against future birth dates
};
