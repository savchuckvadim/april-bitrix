import { ENROLL_BATCH_LIMIT } from '../../consts/enroll.const';
import type { Person } from '../../model';
import { canEnroll } from './person-actions.view';

/** Отметить или снять одного; сверх предела пачки не отмечается. */
export const toggleKey = (
    selected: readonly string[],
    key: string,
): readonly string[] => {
    if (selected.includes(key)) return selected.filter(item => item !== key);
    return selected.length < ENROLL_BATCH_LIMIT ? [...selected, key] : selected;
};

/** Отмеченные люди, которых ещё можно завести: заведённые выпадают сами. */
export const selectedPeople = (
    people: readonly Person[],
    selected: readonly string[],
): Person[] =>
    people.filter(person => selected.includes(person.key) && canEnroll(person));

/** Все, кого можно завести из показанных, уже отмечены. */
export const isAllSelected = (
    visible: readonly Person[],
    selected: readonly string[],
): boolean => {
    const candidates = visible.filter(canEnroll);
    return (
        candidates.length > 0 &&
        candidates.every(person => selected.includes(person.key))
    );
};

/**
 * Флажок в шапке: отметить показанных до предела пачки; отмечены все или
 * места больше нет — снять показанных.
 */
export const toggleAll = (
    visible: readonly Person[],
    selected: readonly string[],
): readonly string[] => {
    const keys = visible.filter(canEnroll).map(person => person.key);
    const isFull = selected.length >= ENROLL_BATCH_LIMIT;
    if (isFull || isAllSelected(visible, selected)) {
        return selected.filter(key => !keys.includes(key));
    }
    const added = keys.filter(key => !selected.includes(key));
    return [...selected, ...added].slice(0, ENROLL_BATCH_LIMIT);
};
