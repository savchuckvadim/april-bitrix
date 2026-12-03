import type { ChecklistFieldView } from './checklist-field-view';
import {
    groupChecklistFields,
    type ChecklistFieldGroupView,
} from './checklist-field-groups';

/** Чек-лист карточки: вопросы подряд и те же вопросы секциями. */
export interface ChecklistFieldsBlock {
    fields: ChecklistFieldView[];
    groups: ChecklistFieldGroupView[];
}

/**
 * Ключи вопросов, не закрытых СЕЙЧАС, — снимок для окна «Осталось
 * заполнить» на момент его открытия. Правило «не закрыт» — то же, что у
 * карточки и проверки отправки (`isMissing` вьюхи поля).
 */
export const missingChecklistKeys = (
    checklists: readonly ChecklistFieldsBlock[],
): ReadonlySet<string> =>
    new Set(
        checklists.flatMap(checklist =>
            checklist.fields
                .filter(field => field.isMissing)
                .map(field => field.answerKey),
        ),
    );

/**
 * Чек-листы для окна «Осталось заполнить»: только вопросы, не закрытые при
 * открытии окна (`atOpen`), плюс не закрытые сейчас.
 *
 * Снимок — чтобы закрытый в окне вопрос оставался на месте и поле не
 * исчезало под пальцами. Не закрытые сейчас показываются всегда: окно не
 * имеет права требовать то, чего в нём не видно (даже если вопрос стал
 * обязательным уже после открытия). Чек-лист, у которого показывать
 * нечего, пропадает целиком.
 */
export const narrowChecklistsToPreflight = <T extends ChecklistFieldsBlock>(
    checklists: readonly T[],
    atOpen: ReadonlySet<string>,
): T[] =>
    checklists
        .map(checklist => {
            const fields = checklist.fields.filter(
                field => field.isMissing || atOpen.has(field.answerKey),
            );
            return { ...checklist, fields, groups: groupChecklistFields(fields) };
        })
        .filter(checklist => checklist.fields.length > 0);
