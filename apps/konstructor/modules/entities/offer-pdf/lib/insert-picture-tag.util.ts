export interface PictureTagInsertion {
    text: string;
    /** Где продолжать ввод: за тегом и пробелом после него */
    caret: number;
}

/** Вставка отделяет тег от соседних слов: не больше пробела с каждой стороны */
const MAX_SPACES = 2;

/** Перед тегом пробел не нужен: начало текста, пробел, перенос строки, открывающий знак */
const OPENS = /(^|[\s(«"])$/;
/** После тега пробел не нужен: дальше уже пробел, перенос строки или знак препинания */
const CLOSES = /^[\s.,!?;:…)»"]/;

/** Тег ещё помещается в поле вместе с пробелами вокруг */
export const pictureTagFits = (text: string, tag: string, maxLength: number): boolean =>
    text.length + tag.length + MAX_SPACES <= maxLength;

/**
 * Тег картинки на месте курсора, отделённый пробелами от соседних слов. В
 * конце текста пробел ставится сразу: менеджер печатает дальше, а лишний
 * пробел в запрос не уходит.
 */
export const insertPictureTag = (text: string, caret: number, tag: string): PictureTagInsertion => {
    const before = text.slice(0, caret);
    const after = text.slice(caret);
    const head = `${before}${OPENS.test(before) ? '' : ' '}${tag}${CLOSES.test(after) ? '' : ' '}`;
    return { text: `${head}${after}`, caret: head.length };
};
