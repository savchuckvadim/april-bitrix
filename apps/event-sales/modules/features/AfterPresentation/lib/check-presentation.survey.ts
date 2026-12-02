import {
    PRESENTATION_SURVEY_FIVE_K_CODES,
    PRESENTATION_SURVEY_TALK_CODES,
} from '@workspace/event-sales-flow';

import type { RootState } from '@/modules/app/model/store';
// Форма блока — из сгенерированного DTO (ре-маппинг живёт в model потока).
import type { EvPresentationSurvey } from '@/modules/processes/event/model';
import type { CheckPresentationValue } from '../type/check-presentation-type';
import { translateSurveyCodes } from './check-presentation.persist';
import { selectIsCheckPresentationApplicable } from './check-presentation.selectors';
import {
    hasPresentationReportAnswers,
    selectPresentationReportSummaries,
} from './check-presentation.summaries';

/**
 * Ответы отчёта о презентации — В PAYLOAD ОТЧЁТА.
 *
 * Отчёт — такой же ответ при отчёте, как портальная анкета канала `smart`:
 * он едет ВМЕСТЕ с отчётом, а раскладывает его по лиду, сделкам, компании и
 * смартам сам поток. Только поток знает, какие сущности он родил — включая
 * спонтанную сделку презентации, которой на момент ответа ещё не существует.
 *
 * Раскладка по блокам контракта — по белым спискам бэка (пакет флоу):
 * пункт «С какой системой работает» (`op_5k_competitor`) едет в `fiveK`,
 * остальные семь — в `talk`. Сводки — по правилу
 * `selectPresentationReportSummaries`.
 *
 * Фрейм-запись (CheckPresentationPersistThunk) остаётся и работает
 * параллельно: она даёт мгновенную видимость в карточке клиента.
 */

/**
 * Блок `presentation.survey` контракта отправки: формы и семантика — ровно
 * те же, что у `values` легаси-ручки `/presentation-survey` (один смысл —
 * один формат). Блок опционален целиком: не заполняли — его нет вовсе, и
 * поток работает как раньше.
 */
export type CheckPresentationSurvey = EvPresentationSurvey;

const FIVE_K_CODES: ReadonlySet<string> = new Set(
    PRESENTATION_SURVEY_FIVE_K_CODES,
);
const TALK_CODES: ReadonlySet<string> = new Set(PRESENTATION_SURVEY_TALK_CODES);

/**
 * Непустой текстовый ответ; пустое — не ответ.
 *
 * Пустое в payload не уезжает: бэк отличает «не прислали» от «прислали
 * пусто», и пустая строка стёрла бы поле, которое мог заполнить кто-то
 * другой — ровно то же правило, что у фрейм-записи (`toPortalValue`).
 */
const asAnswerText = (value: string | null | undefined): string | null => {
    const text = (value ?? '').trim();
    return text || null;
};

/** Ответы блока по белому списку кодов; пустых в блоке не бывает. */
const pickBlock = (
    answers: Record<string, CheckPresentationValue>,
    codes: ReadonlySet<string>,
): Record<string, string> => {
    const block: Record<string, string> = {};
    for (const [code, value] of Object.entries(answers)) {
        if (!codes.has(code)) continue;
        const text = asAnswerText(value);
        if (text) block[code] = text;
    }
    return block;
};

/**
 * Ответы отчёта → блок `survey` payload'а. Чистая функция: на вход —
 * ответы КАК ИХ ХРАНИТ форма (коды полей реестра) и готовые сводки «Пять К»
 * и «Хвоста» (обе собираются из пунктов, руками их не пишут).
 *
 * Ключи вне блоков контракта (плановая дата покупки) в payload не едут: их
 * пишет фрейм-запись.
 */
export const buildCheckPresentationSurvey = (
    answers: Record<string, CheckPresentationValue>,
    fiveKSummary: string | null,
    xvostSummary: string | null = null,
): CheckPresentationSurvey | undefined => {
    const portalAnswers = translateSurveyCodes(answers);

    const fiveK = pickBlock(portalAnswers, FIVE_K_CODES);
    const talk = pickBlock(portalAnswers, TALK_CODES);
    const xvost = asAnswerText(xvostSummary);
    const fiveKText = asAnswerText(fiveKSummary);

    const survey: CheckPresentationSurvey = {
        ...(Object.keys(fiveK).length ? { fiveK } : {}),
        ...(Object.keys(talk).length ? { talk } : {}),
        ...(xvost ? { xvost } : {}),
        ...(fiveKText ? { fiveKSummary: fiveKText } : {}),
    };

    return Object.keys(survey).length ? survey : undefined;
};

/**
 * Блок `survey` для payload отправки; отчёт в этой сессии не заполняли —
 * undefined.
 *
 * Гейт тот же, что у текста отчёта в комментарии
 * (`selectIsCheckPresentationApplicable`): отчёт неприменим к событию —
 * ответы прошлой презентации не подмешиваются в чужой отчёт.
 *
 * Ответов в зафиксированном снимке нет (отправка мимо шага отчёта —
 * например, «Вернуть в ТМЦ») — блока нет вовсе: сводки, собранные из одной
 * карточки, переписали бы те же поля ещё раз без единого нового ответа.
 * Уезжает ПОДТВЕРЖДЁННЫЙ снимок (committed), а не рабочая копия формы: в
 * поля клиента ушёл он же.
 */
export const selectCheckPresentationSurvey = (
    state: RootState,
): CheckPresentationSurvey | undefined => {
    if (!selectIsCheckPresentationApplicable(state)) return undefined;
    const committed = state.afterPresentation.checkPresentation.committed;
    if (!hasPresentationReportAnswers(committed)) return undefined;

    const summaries = selectPresentationReportSummaries(state);
    return buildCheckPresentationSurvey(
        committed,
        summaries.fiveKSummary,
        summaries.xvost,
    );
};
