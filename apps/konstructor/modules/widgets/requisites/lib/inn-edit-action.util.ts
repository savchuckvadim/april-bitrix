/**
 * Что делает нажатие на ИНН в шапке, когда реквизиты загружены:
 * - `edit-current` — окно правки текущего реквизита (основные поля, там ИНН);
 * - `from-inn` — реквизитов нет, ИНН записан в компании: сценарий «Создать
 *   реквизиты по ИНН»;
 * - `new` — обычное создание нового реквизита;
 * - `none` — реквизиты не загрузились, экран сам скажет об этом.
 */
export type InnEditAction = 'edit-current' | 'from-inn' | 'new' | 'none';

export interface InnEditActionInput {
    /** Пакет реквизитов компании загружен. */
    hasBundle: boolean;
    /** Текущий реквизит сохранён в Битриксе (не шаблон). */
    hasSavedCurrent: boolean;
    /** Предложение «Создать реквизиты по ИНН» в силе. */
    canCreateFromInn: boolean;
}

export const resolveInnEditAction = (input: InnEditActionInput): InnEditAction => {
    if (!input.hasBundle) return 'none';
    if (input.hasSavedCurrent) return 'edit-current';
    if (input.canCreateFromInn) return 'from-inn';
    return 'new';
};
