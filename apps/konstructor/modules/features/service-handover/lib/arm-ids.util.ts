/** Разделители списка: запятая, точка с запятой, перенос строки. Пробел бывает внутри id («4019-Юрист проф»). */
const SEPARATOR = /[,;\r\n]+/;

/** В тексте несколько id или введённый id закончен разделителем. */
export const hasArmIdSeparator = (text: string): boolean => SEPARATOR.test(text);

/** Введённое или вставленное → к списку: без пустых и повторов, порядок ввода остаётся. */
export const addArmIds = (current: readonly string[], text: string): string[] => {
    const added = text
        .split(SEPARATOR)
        .map(id => id.trim())
        .filter(Boolean);
    return [...new Set([...current, ...added])];
};
