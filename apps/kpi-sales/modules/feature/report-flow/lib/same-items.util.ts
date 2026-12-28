/** Одинаковые наборы: порядок и повторы не важны. */
export const hasSameItems = <T>(a: readonly T[], b: readonly T[]): boolean => {
    const setA = new Set(a);
    const setB = new Set(b);
    return setA.size === setB.size && [...setA].every(item => setB.has(item));
};
