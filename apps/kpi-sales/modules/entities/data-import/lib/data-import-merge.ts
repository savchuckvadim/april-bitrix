import type { DataImportMergeTarget } from '../model/review-types';
import type { DataImportCompanyAction } from '../model/types';
import { bitrixEntityUrl } from './data-import-format';
import { DATA_IMPORT_TEXT } from './data-import.texts';

const T = DATA_IMPORT_TEXT.duplicates;

/** Что будет с компанией с совпадениями — словами, со ссылкой на компанию портала. */
export interface DataImportMergeNote {
    text: string;
    /** Компания портала, куда допишем; иначе null. */
    link: { title: string; url: string } | null;
    /** Через какой контакт нашлась и почему выбрана именно она. */
    details: string | null;
    /** Подсказка — как выбираем из нескольких компаний. */
    hint: string | null;
    /** Дописать хотели, а некуда — предупреждение. */
    warning: boolean;
}

const note = (text: string, warning = false): DataImportMergeNote => ({
    text,
    link: null,
    details: null,
    hint: null,
    warning,
});

/**
 * Пояснение к решению по компании. target: объект — куда допишем; null —
 * совпали только контакты без компании, дописать некуда; undefined — бэк
 * без этого поля (показываем без названия компании).
 */
export const mergeNote = (
    domain: string,
    action: DataImportCompanyAction,
    target: DataImportMergeTarget | null | undefined,
): DataImportMergeNote => {
    if (target === null) {
        return note(action === 'skip' ? T.merge.nowhereSkip : T.merge.nowhereCreate, true);
    }
    if (action === 'skip') return note(T.merge.skip);
    if (action === 'create') return note(T.merge.create);
    if (!target) return note(T.merge.intoUnknown);
    const details = [
        target.contact ? T.merge.viaContact(target.contact.title) : null,
        target.candidates > 1 ? T.merge.chosen(target.candidates, T.viaBy[target.via]) : null,
    ].filter((part): part is string => part !== null);
    return {
        text: T.merge.into,
        link: {
            title: `«${target.title || DATA_IMPORT_TEXT.noTitle}»`,
            url: bitrixEntityUrl(domain, 'COMPANY', target.companyId),
        },
        details: details.length ? details.join('; ') : null,
        hint: target.candidates > 1 ? T.merge.chosenHint : null,
        warning: false,
    };
};
