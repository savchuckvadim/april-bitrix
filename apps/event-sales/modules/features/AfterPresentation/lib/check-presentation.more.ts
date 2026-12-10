/** «поле / поля / полей» по правилам русского счёта. */
const fieldsWord = (count: number): string => {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return 'поле';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
        return 'поля';
    }
    return 'полей';
};

/**
 * Строка свёрнутого блока необязательных полей: «Ещё 2 поля · заполнено 1».
 * Ничего не заполнено — без второй части.
 */
export const moreFieldsSummary = (total: number, filled: number): string => {
    const head = `Ещё ${total} ${fieldsWord(total)}`;
    return filled > 0 ? `${head} · заполнено ${filled}` : head;
};
