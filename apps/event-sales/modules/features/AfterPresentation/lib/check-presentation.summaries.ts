import {
    normalizePresentationSurvey,
    PRESENTATION_SURVEY_FIVE_K_CODES,
    PRESENTATION_SURVEY_TALK_CODES,
    readStoredPresentationSurvey,
    withPresentationSurveySummaries,
    type IField,
    type PbxEntityType,
    type SurveyFieldReader,
} from '@workspace/event-sales-flow';

import { findUfKey } from '@workspace/pbx';
import type { RootState } from '@/modules/app/model/store';
import type { PBXField } from '@/modules/app/types/portal/portal-type';
import type { CheckPresentationValue } from '../type/check-presentation-type';
import { translateSurveyCodes } from './check-presentation.persist';

/**
 * Сводки отчёта о презентации («Хвост» `op_presentation_xvost`, «Пять К»
 * `op_presentation_5k`) — их пишут и фрейм, и payload отчёта, одним
 * значением.
 *
 * Присланная фреймом сводка у бэка побеждает, поэтому фрейм обязан
 * считать её ТЕМ ЖЕ правилом, что бэк (`withPresentationSurveySummaries` и
 * `readStoredPresentationSurvey` пакета флоу), по карточкам, которые у него
 * в руках: детальные ответы — с лида, затем со сделки; прежние сводки —
 * лид → сделка → компания. Правило бэка:
 *
 * - сводка собирается, только если в этом отчёте есть ответы её пунктов;
 * - есть сохранённые детальные ответы её пунктов (или прежней сводки нет)
 *   — сводка из ответов этого отчёта поверх сохранённых;
 * - детальных нет, а прежняя сводка есть (презентация до переделки, новая
 *   сделка, встройка из компании) — блоки этого отчёта встают поверх неё:
 *   блок того же пункта заменяется, остальные остаются, новые
 *   дописываются. Сводка не становится КОРОЧЕ той, что уже на карточке.
 *
 * Лид — тот же, что читает бэк: лид встройки, а во встройке из сделки или
 * компании (там его нет) — лид задачи, тот, что уходит в payload как
 * `dto.lead`.
 *
 * Своё у фрейма одно: во встройке из карточки компании (ни лида, ни
 * сделки встройки) сводку он собирает, только если прежняя сводка уже
 * есть — на лиде задачи или на компании: блоки этого отчёта встают поверх
 * неё. Прежней сводки нет — фрейм сводку не собирает вовсе, не пишет и не
 * шлёт: её соберёт сервер, у которого есть основная сделка. Одни детальные
 * ответы лида задачи сборку не включают: без основной сделки фрейм видит
 * меньше сервера, и его сводка могла бы оказаться короче серверной.
 */

const FIVE_K_CODES: ReadonlySet<string> = new Set(
    PRESENTATION_SURVEY_FIVE_K_CODES,
);
const TALK_CODES: ReadonlySet<string> = new Set(PRESENTATION_SURVEY_TALK_CODES);

/** Сводки отчёта; `null` — сводку не писать и не слать. */
export interface PresentationReportSummaries {
    xvost: string | null;
    fiveKSummary: string | null;
}

/** Поля слепка портала по сущности (сделка лежит под bitrixDeal). */
const portalFields = (
    state: RootState,
    entity: PbxEntityType,
): PBXField[] | null | undefined => {
    const portal = state.portal.portal;
    if (entity === 'lead') return portal?.lead?.bitrixfields;
    if (entity === 'deal') return portal?.bitrixDeal?.bitrixfields;
    if (entity === 'company') return portal?.company?.bitrixfields;
    return undefined;
};

/**
 * Чтение полей по слепку портала в форме, которую ждёт пакет. Полное
 * UF-имя собирает `findUfKey` — единственное место сборки ключа во фронте;
 * пакету оно отдаётся готовым.
 */
const surveyFieldReader = (state: RootState): SurveyFieldReader => ({
    getEntityFieldByCode: (entity, code): IField | undefined => {
        const key = findUfKey(portalFields(state, entity), code);
        return key ? { code, bitrixId: key, items: [] } : undefined;
    },
    getFieldBitrixId: field => field.bitrixId,
});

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

/** Сводки этого отчёта — по правилу из шапки файла. */
export const selectPresentationReportSummaries = (
    state: RootState,
): PresentationReportSummaries => {
    const { lead, deal, company } = state.app.bitrix;
    const stored = readStoredPresentationSurvey(surveyFieldReader(state), {
        lead: lead ?? state.eventLead.lead,
        baseDeal: deal,
        company,
    });
    const answers = committedAnswers(state);
    const merged = withPresentationSurveySummaries(
        normalizePresentationSurvey({
            fiveK: pickBlock(answers, FIVE_K_CODES),
            talk: pickBlock(answers, TALK_CODES),
        }),
        () => stored,
    );

    const hasCardRows = Boolean(lead || deal);
    return {
        xvost: hasCardRows || stored.xvost ? merged.xvost : null,
        fiveKSummary:
            hasCardRows || stored.fiveKSummary ? merged.fiveKSummary : null,
    };
};
