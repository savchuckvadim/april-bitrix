import {
    buildPresentationFiveKSummary,
    buildPresentationReportSummary,
    EMPTY_STORED_PRESENTATION_SURVEY,
    normalizePresentationSurvey,
    PRESENTATION_SURVEY_FIVE_K_CODES,
    PRESENTATION_SURVEY_SUMMARY_CODES,
    PRESENTATION_SURVEY_TALK_CODES,
    withPresentationSurveySummaries,
} from '@workspace/event-sales-flow';

import { readFieldValue } from '@workspace/pbx';
import type { RootState } from '@/modules/app/model/store';
import type { PBXField } from '@/modules/app/types/portal/portal-type';
import type { CheckPresentationValue } from '../type/check-presentation-type';
import { translateSurveyCodes } from './check-presentation.persist';

/**
 * Сводки отчёта о презентации («Хвост» `op_presentation_xvost`, «Пять К»
 * `op_presentation_5k`) — их пишут и фрейм, и payload отчёта, одним
 * значением.
 *
 * Сводка не имеет права стать КОРОЧЕ той, что уже лежит на карточке: её
 * читают компания (там нет детальных полей), сделки, контакт, заявка и
 * смарты, а присланная фреймом сводка у бэка побеждает. Поэтому правило:
 *
 * - есть строка лида или сделки — сводка собирается из ответов этого
 *   отчёта поверх ответов, уже записанных на ней (прошлые пункты и прежние
 *   блоки «5К» не пропадают);
 * - строк лида и сделки нет (встройка из карточки компании) — детальных
 *   ответов под рукой нет, есть только сводки компании: блоки этого отчёта
 *   встают поверх них тем же правилом, что у бэка (блок того же пункта
 *   заменяется, остальные остаются, новые дописываются);
 * - и сводки компании нет — сводка не собирается вовсе: фрейм её не пишет
 *   и не шлёт, её соберёт сервер по своему чтению карточек.
 */

const FIVE_K_CODES: ReadonlySet<string> = new Set(
    PRESENTATION_SURVEY_FIVE_K_CODES,
);
const TALK_CODES: ReadonlySet<string> = new Set(PRESENTATION_SURVEY_TALK_CODES);

/**
 * Все детальные пункты анкеты, которые могут лежать на карточке, — и
 * нынешние восемь, и прежние блоки «5К», которых форма больше не задаёт.
 */
const STORED_CODES: readonly string[] = [
    ...PRESENTATION_SURVEY_FIVE_K_CODES,
    ...PRESENTATION_SURVEY_TALK_CODES,
];

/** Карточка, с которой читаются уже записанные ответы. */
type StoredEntity = 'lead' | 'deal';

/** Строка карточки и поля её слепка. */
interface CardSource {
    row: Record<string, unknown> | null;
    fields: PBXField[] | null | undefined;
}

/** Сводки отчёта; `null` — сводку не писать и не слать. */
export interface PresentationReportSummaries {
    xvost: string | null;
    fiveKSummary: string | null;
}

const asRow = (row: unknown): Record<string, unknown> | null =>
    (row as Record<string, unknown> | null) ?? null;

const cardSource = (
    state: RootState,
    entity: StoredEntity | 'company',
): CardSource => {
    const portal = state.portal.portal;
    if (entity === 'lead') {
        return {
            row: asRow(state.app.bitrix.lead),
            fields: portal?.lead?.bitrixfields,
        };
    }
    if (entity === 'deal') {
        return {
            row: asRow(state.app.bitrix.deal),
            // Поля сделки в слепке лежат под bitrixDeal — историческое имя.
            fields: portal?.bitrixDeal?.bitrixfields,
        };
    }
    return {
        row: asRow(state.app.bitrix.company),
        fields: portal?.company?.bitrixfields,
    };
};

/** Непустое значение поля карточки по коду; нет — null. */
const readText = (source: CardSource, code: string): string | null => {
    const raw = readFieldValue(source.fields, source.row, code);
    return typeof raw === 'string' && raw.trim() ? raw.trim() : null;
};

/** Непустые ответы этого отчёта (зафиксированный снимок формы). */
const committedAnswers = (state: RootState): Map<string, string> => {
    const answers = new Map<string, string>();
    const committed = translateSurveyCodes(
        state.afterPresentation.checkPresentation.committed,
    );
    for (const [code, value] of Object.entries(committed)) {
        const text = value.trim();
        if (text) answers.set(code, text);
    }
    return answers;
};

/** Ответы блока по белому списку кодов. */
const pickBlock = (
    answers: ReadonlyMap<string, string>,
    codes: ReadonlySet<string>,
): Record<string, string> =>
    Object.fromEntries([...answers].filter(([code]) => codes.has(code)));

/** В отчёте есть хоть один ответ анкеты (дата покупки не в счёт). */
export const hasPresentationReportAnswers = (
    answers: Record<string, CheckPresentationValue>,
): boolean =>
    Object.entries(answers).some(
        ([code, value]) =>
            (FIVE_K_CODES.has(code) || TALK_CODES.has(code)) &&
            Boolean(value.trim()),
    );

/**
 * Ответы, уже лежащие на карточке, поверх них — ответы этого отчёта. По
 * каждому коду — первое непустое значение в порядке `order`.
 */
const mergedAnswers = (
    state: RootState,
    order: readonly StoredEntity[],
): Map<string, string> => {
    const sources = order.map(entity => cardSource(state, entity));
    const merged = new Map<string, string>();
    for (const code of STORED_CODES) {
        const stored = sources
            .map(source => readText(source, code))
            .find(Boolean);
        if (stored) merged.set(code, stored);
    }
    for (const [code, value] of committedAnswers(state)) merged.set(code, value);
    return merged;
};

/**
 * Встройка без лида и сделки: блоки отчёта поверх сводок компании —
 * правилом бэка (`withPresentationSurveySummaries` пакета флоу). Сводки
 * компании нет — сводки нет.
 */
const summariesOverCompany = (
    state: RootState,
): PresentationReportSummaries => {
    const company = cardSource(state, 'company');
    const stored = {
        ...EMPTY_STORED_PRESENTATION_SURVEY,
        xvost: readText(company, PRESENTATION_SURVEY_SUMMARY_CODES.xvost),
        fiveKSummary: readText(
            company,
            PRESENTATION_SURVEY_SUMMARY_CODES.fiveKSummary,
        ),
    };
    const answers = committedAnswers(state);
    const merged = withPresentationSurveySummaries(
        normalizePresentationSurvey({
            fiveK: pickBlock(answers, FIVE_K_CODES),
            talk: pickBlock(answers, TALK_CODES),
        }),
        () => stored,
    );
    return {
        xvost: stored.xvost ? merged.xvost : null,
        fiveKSummary: stored.fiveKSummary ? merged.fiveKSummary : null,
    };
};

/** Сводки этого отчёта — по правилу из шапки файла. */
export const selectPresentationReportSummaries = (
    state: RootState,
): PresentationReportSummaries => {
    const { lead, deal } = state.app.bitrix;
    if (!lead && !deal) return summariesOverCompany(state);
    return {
        // У «Хвоста» первой читается сделка, у «Пяти К» — лид, как и
        // раньше; вторая карточка — запасная.
        xvost: buildPresentationReportSummary(
            mergedAnswers(state, ['deal', 'lead']),
        ),
        fiveKSummary: buildPresentationFiveKSummary(
            mergedAnswers(state, ['lead', 'deal']),
        ),
    };
};
