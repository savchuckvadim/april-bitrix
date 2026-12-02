import {
    buildPresentationFiveKSummary,
    buildPresentationReportSummary,
    PRESENTATION_SURVEY_FIVE_K_CODES,
    PRESENTATION_SURVEY_TALK_CODES,
} from '@workspace/event-sales-flow';

import { readFieldValue } from '@workspace/pbx';
import type { RootState } from '@/modules/app/model/store';
import type { PBXField } from '@/modules/app/types/portal/portal-type';
// Форма блока — из сгенерированного DTO (ре-маппинг живёт в model потока).
import type { EvPresentationSurvey } from '@/modules/processes/event/model';
import type { CheckPresentationValue } from '../type/check-presentation-type';
import { translateSurveyCodes } from './check-presentation.persist';
import { selectIsCheckPresentationApplicable } from './check-presentation.selectors';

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
 * остальные семь — в `talk`.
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
 * Все детальные пункты анкеты, которые могут лежать на карточке, — и
 * нынешние восемь, и прежние блоки «5К», которых форма больше не задаёт.
 * Без прежних сводка «Пять К» при каждом новом отчёте теряла бы «Клиента»,
 * «Компанию», «Коллег» и «Критерии выбора».
 */
const STORED_CODES: readonly string[] = [
    ...PRESENTATION_SURVEY_FIVE_K_CODES,
    ...PRESENTATION_SURVEY_TALK_CODES,
];

/** Карточка, с которой читаются уже записанные ответы. */
type StoredEntity = 'lead' | 'deal';

/**
 * Непустой текстовый ответ; всё прочее — не ответ.
 *
 * Пустое в payload не уезжает: бэк отличает «не прислали» от «прислали
 * пусто», и пустая строка стёрла бы поле, которое мог заполнить кто-то
 * другой — ровно то же правило, что у фрейм-записи (`toPortalValue`).
 * Блок с подвопросами и «Желание» уже собраны в одну строку слайсом —
 * здесь они неотличимы от обычного текста.
 */
const asAnswerText = (
    value: CheckPresentationValue | undefined,
): string | null => {
    if (typeof value !== 'string') return null;
    const text = value.trim();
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
    const xvost = asAnswerText(xvostSummary ?? undefined);

    const survey: CheckPresentationSurvey = {
        ...(Object.keys(fiveK).length ? { fiveK } : {}),
        ...(Object.keys(talk).length ? { talk } : {}),
        ...(xvost ? { xvost } : {}),
        ...(fiveKSummary ? { fiveKSummary } : {}),
    };

    return Object.keys(survey).length ? survey : undefined;
};

/** Строка карточки и поля её слепка. */
interface StoredSource {
    row: Record<string, unknown> | null;
    fields: PBXField[] | null | undefined;
}

const storedSource = (state: RootState, entity: StoredEntity): StoredSource =>
    entity === 'lead'
        ? {
              row: state.app.bitrix.lead as unknown as Record<
                  string,
                  unknown
              > | null,
              fields: state.portal.portal?.lead?.bitrixfields,
          }
        : {
              row: state.app.bitrix.deal as unknown as Record<
                  string,
                  unknown
              > | null,
              // Поля сделки в слепке лежат под bitrixDeal — историческое имя.
              fields: state.portal.portal?.bitrixDeal?.bitrixfields,
          };

/**
 * Ответы анкеты, которые УЖЕ лежат на карточке: база сводки. По каждому
 * коду — первое непустое значение в порядке `order` (у «Пяти К» первым
 * читается лид, у «Хвоста» — сделка, как и раньше; вторая карточка —
 * запасная).
 *
 * При частичном повторном заполнении (необязательные пункты пропустили)
 * сводка иначе теряла бы прошлые ответы и расходилась с полями. Читаем по
 * слепку портала — никаких `UF_CRM_<КОД>` наугад.
 */
const selectStoredAnswers = (
    state: RootState,
    order: readonly StoredEntity[],
): Map<string, string> => {
    const sources = order.map(entity => storedSource(state, entity));
    const stored = new Map<string, string>();
    for (const code of STORED_CODES) {
        for (const { row, fields } of sources) {
            const raw = readFieldValue(fields, row, code);
            if (typeof raw === 'string' && raw.trim()) {
                stored.set(code, raw);
                break;
            }
        }
    }
    return stored;
};

/** Подтверждённые ответы этого отчёта поверх уже записанных на карточке. */
const mergedAnswers = (
    state: RootState,
    order: readonly StoredEntity[],
): Map<string, string> => {
    const merged = selectStoredAnswers(state, order);
    const committed = translateSurveyCodes(
        state.afterPresentation.checkPresentation.committed,
    );
    for (const [code, value] of Object.entries(committed)) {
        const text = asAnswerText(value);
        if (text) merged.set(code, text);
    }
    return merged;
};

/**
 * Сводка «Пять К» (`op_presentation_5k`) по подтверждённым ответам поверх
 * уже записанных. Из формы туда попадает только «С какой системой
 * работает» (блок «Конкурент»), прежние блоки «5К» берутся с карточки — и
 * не пропадают из сводки.
 *
 * ОДНА на оба писателя: и фрейм-запись, и payload отчёта пишут её, и
 * разъезжаться им нельзя. Собирает её тот же код, что и бэк (пакет флоу).
 *
 * Пустые ответы в мерж не идут: стёртое поле на портал НЕ пишется, значит и
 * сводка обязана сохранить прошлую строку.
 */
export const selectFiveKSummary = (state: RootState): string | null =>
    buildPresentationFiveKSummary(mergedAnswers(state, ['lead', 'deal']));

/**
 * Сводный «Хвост» (`op_presentation_xvost`) — восемь пунктов отчёта по
 * подтверждённым ответам поверх уже записанных: пропущенные необязательные
 * пункты берутся с карточки.
 */
export const selectXvostSummary = (state: RootState): string | null =>
    buildPresentationReportSummary(mergedAnswers(state, ['deal', 'lead']));

/**
 * Блок `survey` для payload отправки; отчёт не заполняли — undefined.
 *
 * Гейт тот же, что у текста отчёта в комментарии
 * (`selectIsCheckPresentationApplicable`): отчёт неприменим к этому
 * событию — ответы прошлой презентации не подмешиваются в чужой отчёт.
 * Уезжает ПОДТВЕРЖДЁННЫЙ снимок (committed), а не рабочая копия формы: в
 * поля клиента ушёл он же.
 */
export const selectCheckPresentationSurvey = (
    state: RootState,
): CheckPresentationSurvey | undefined => {
    if (!selectIsCheckPresentationApplicable(state)) return undefined;

    return buildCheckPresentationSurvey(
        state.afterPresentation.checkPresentation.committed,
        selectFiveKSummary(state),
        selectXvostSummary(state),
    );
};
