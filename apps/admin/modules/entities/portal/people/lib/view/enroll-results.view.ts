import { ENROLL_RESULT_TEXT as TEXT } from '../../consts/enroll.const';
import type {
    EnrollDraft,
    EnrollLetter,
    EnrollOutcome,
    EnrollResult,
} from '../../model';
import { letterLinkView } from './issued-link.view';

const CYRILLIC = /[а-яё]/i;

const isResultOf = (result: EnrollResult, draft: EnrollDraft): boolean =>
    result.email.trim().toLowerCase() === draft.email.trim().toLowerCase();

/** Заведён, но ссылки нет: почему и что дальше. */
const noLinkText = (result: EnrollResult, letter: EnrollLetter): string => {
    if (letter === 'none') return TEXT.notRequested;
    const member = result.person?.member;
    if (letter === 'password' && member?.hasPassword) return TEXT.hasPassword;
    if (letter === 'confirm' && member?.emailVerified) {
        return TEXT.emailVerified;
    }
    return TEXT.noLink;
};

/** Причина отказа — только по-русски; иначе своими словами. */
const errorText = (error: string | null): string =>
    error && CYRILLIC.test(error) ? error : TEXT.unknownError;

const outcomeOf = (
    draft: EnrollDraft,
    result: EnrollResult | undefined,
    letter: EnrollLetter,
): EnrollOutcome => {
    const person = { key: draft.key, name: draft.name, email: draft.email.trim() };
    if (!result) return { ...person, ok: false, text: TEXT.noAnswer, link: null };
    if (!result.ok) {
        return {
            ...person,
            ok: false,
            text: errorText(result.error),
            link: null,
        };
    }
    return {
        ...person,
        ok: true,
        text: result.link ? '' : noLinkText(result, letter),
        link: result.link && letterLinkView(letter, result.link),
    };
};

/**
 * Итог по каждому отправленному: ответ сервера ищем по почте. Кого в ответе
 * нет, показываем отдельно, а не теряем.
 */
export const enrollOutcomes = (
    drafts: readonly EnrollDraft[],
    results: readonly EnrollResult[],
    letter: EnrollLetter,
): EnrollOutcome[] =>
    drafts.map(draft =>
        outcomeOf(
            draft,
            results.find(result => isResultOf(result, draft)),
            letter,
        ),
    );

/** «Заведено: 3 из 5». */
export const outcomesSummary = (outcomes: readonly EnrollOutcome[]): string =>
    TEXT.summary(
        outcomes.filter(outcome => outcome.ok).length,
        outcomes.length,
    );
