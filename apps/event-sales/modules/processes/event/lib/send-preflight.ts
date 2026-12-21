import type { RootState } from '@/modules/app/model/store';
import { getCrmLinksFromRaw } from '@/modules/entities/EventTask/lib/task-links';
import { EV_REPORT_PROP } from '@/modules/entities/EventReport/type/event-report-type';
import { resolveLeadMarkFields } from '@/modules/features/LeadMarks/lib/lead-marks-view';
import {
    hasIncompleteRequired,
    pickRequiredLeadIds,
} from '@/modules/features/LeadMarks/lib/lead-marks-requirement';
// Прямой путь: барель отчёта о презентации тянет UI формы.
import { PRESENTATION_REPORT_TEXT } from '@/modules/features/AfterPresentation/data/presentation-report.texts';
import { EV_ERROR_CODE } from '../types/event-types';
import { validateSend } from './send-validation';

/**
 * Что осталось заполнить перед отправкой — данными, для окна предпроверки.
 *
 * Валидация и раньше находила пустое, но сообщала об этом у самих полей — а
 * поля разбросаны по экрану, и статус компании стоит далеко от кнопки
 * «Отправить». Менеджер видел, что отправка не идёт, и не видел почему.
 * Окно собирает всё незаполненное в одном месте с РОДНЫМИ контролами:
 * заполнил — и отчёт уходит сразу, без второго нажатия.
 */

/** Какой контрол показать в окне по каждому пропуску. */
export type PreflightItemKind =
    | 'comment'
    | 'planName'
    | 'planType'
    | 'planDeadline'
    | 'postFailDate'
    | 'notCaType'
    | 'planChecklist'
    | 'presentationReport'
    | 'companyColor'
    | 'clientType'
    | 'saleSource'
    | 'leadMarks'
    /** Исправить в окне нельзя — только объяснить (продажа без компании). */
    | 'blocked';

/**
 * Раздел окна (03.12.2026, по предложению владельца): планирование, затем
 * отчёт с чек-листом, затем всё остальное перед отправкой.
 */
export type PreflightSection = 'planning' | 'report' | 'beforeSend';

export interface PreflightItem {
    kind: PreflightItemKind;
    label: string;
    /** Раздел окна, в котором стоит пункт. */
    section: PreflightSection;
    /** Пояснение, когда контрола нет и человек должен уйти чинить в другое место. */
    hint?: string;
}

/**
 * Реестр пунктов окна: вид → подпись и раздел. Единственное место, где они
 * описаны — окно восстанавливает пункт по одному лишь `kind`, поэтому
 * тексты и раскладка не должны жить в вёрстке.
 */
export const PREFLIGHT_ITEMS: Record<PreflightItemKind, PreflightItem> = {
    blocked: {
        kind: 'blocked',
        label: 'Продажа без компании',
        section: 'beforeSend',
        hint: 'Привяжите компанию к сделке — без неё сделка продажи не создастся.',
    },
    planType: { kind: 'planType', label: 'Тип звонка', section: 'planning' },
    planName: {
        kind: 'planName',
        // В окне рядом может стоять пункт отчёта «О чём договорились» — у
        // названия следующего дела своя подпись, чтобы их не путать.
        label: 'Название следующего дела',
        section: 'planning',
    },
    planDeadline: {
        kind: 'planDeadline',
        label: 'Срок следующего события',
        section: 'planning',
        hint: 'Без срока задача не создаётся — клиент останется без следующего шага.',
    },
    postFailDate: {
        kind: 'postFailDate',
        label: 'Дата следующего звонка',
        section: 'planning',
    },
    notCaType: {
        kind: 'notCaType',
        label: 'Тип «не ЦА»',
        section: 'planning',
        hint: 'Почему клиент не целевой: без типа сделка не уедет в стадию «не ЦА».',
    },
    planChecklist: {
        kind: 'planChecklist',
        label: 'Чек-лист звонка',
        section: 'report',
        hint: 'Обязательные вопросы этого звонка, на которые ещё нет ответа.',
    },
    presentationReport: {
        kind: 'presentationReport',
        label: PRESENTATION_REPORT_TEXT.cardTitle,
        section: 'report',
        hint: 'Обязательные пункты отчёта, которые ещё не заполнены.',
    },
    comment: { kind: 'comment', label: 'Комментарий', section: 'beforeSend' },
    leadMarks: {
        kind: 'leadMarks',
        label: 'Заявки не закрыты',
        section: 'beforeSend',
        hint: 'Продажа и отказ закрывают судьбу заявок: отметьте статус каждой (у «не ЦА» — ещё и тип).',
    },
    clientType: {
        kind: 'clientType',
        label: 'Тип клиента',
        section: 'beforeSend',
        hint: 'Портал требует тип клиента в отчёте по компании: он запишется в компанию и сделку и попадёт в отчётность.',
    },
    saleSource: {
        kind: 'saleSource',
        label: 'Источник продажи',
        section: 'beforeSend',
        hint: 'Портал требует отметить, откуда пришла продажа: хотя бы один источник, можно несколько.',
    },
    companyColor: {
        kind: 'companyColor',
        label: 'Прогноз по компании',
        section: 'beforeSend',
        hint: 'Портал требует обновить прогноз при каждом результативном отчёте.',
    },
};

/** Ошибка валидации → пункт окна. Порядок = порядок в окне: сверху статусные. */
const ERROR_TO_ITEM: Partial<Record<EV_ERROR_CODE, PreflightItem>> = {
    [EV_ERROR_CODE.WORK_STATUS]: PREFLIGHT_ITEMS.blocked,
    [EV_ERROR_CODE.PLAN_TYPE]: PREFLIGHT_ITEMS.planType,
    [EV_ERROR_CODE.PLAN_NAME]: PREFLIGHT_ITEMS.planName,
    [EV_ERROR_CODE.PLAN_DEADLINE]: PREFLIGHT_ITEMS.planDeadline,
    [EV_ERROR_CODE.POST_FAIL_DATE]: PREFLIGHT_ITEMS.postFailDate,
    [EV_ERROR_CODE.NOT_CA_TYPE]: PREFLIGHT_ITEMS.notCaType,
    [EV_ERROR_CODE.PLAN_CHECKLIST]: PREFLIGHT_ITEMS.planChecklist,
    [EV_ERROR_CODE.PRESENTATION_REPORT]: PREFLIGHT_ITEMS.presentationReport,
    [EV_ERROR_CODE.COMMENT]: PREFLIGHT_ITEMS.comment,
    [EV_ERROR_CODE.CLIENT_TYPE]: PREFLIGHT_ITEMS.clientType,
    [EV_ERROR_CODE.SALE_SOURCE]: PREFLIGHT_ITEMS.saleSource,
};

export interface PreflightResult {
    items: PreflightItem[];
    /** Отправлять можно прямо сейчас. */
    isReady: boolean;
}

/** Лиды дела: контекстный плюс привязки задачи (L_xxx). */
const getReportLeadIds = (state: RootState): number[] => {
    const contextLeadId = Number(state.app.bitrix.lead?.ID ?? 0);
    const taskLeadIds = getCrmLinksFromRaw(
        state.eventTask.current?.ufCrmTask,
    ).leadIds;
    return [...new Set([contextLeadId, ...taskLeadIds].filter(id => id > 0))];
};

const FINAL_WORK_STATUSES: readonly string[] = ['success', 'fail', 'notCa'];

/**
 * Лиды дела, чьи пометки обязательны прямо сейчас; пусто — проверка не
 * нужна. Тот же список показывает окно предпроверки — чтобы в окне было
 * ровно то, что держит отправку.
 *
 * Не требуем, когда отмечать нечем или негде: статус не финальный, на
 * портале нет поля «Статус Заявки», загрузка пометок упала (наказывать
 * менеджера за упавший запрос нельзя). Чьи пометки обязательны — заявок
 * и/или обычных лидов — решают настройки портала.
 */
export const selectRequiredLeadMarkIds = (state: RootState): number[] => {
    const workStatus =
        state.eventReport.report[EV_REPORT_PROP.WORK_STATUS].current.code;
    if (!FINAL_WORK_STATUSES.includes(workStatus)) return [];
    if (state.leadMarks.status === 'error') return [];

    const fields = resolveLeadMarkFields(
        state.portal.portal?.lead?.bitrixfields,
    );
    if (!fields.siteStatus) return [];

    const { config } = state.app;
    return pickRequiredLeadIds(getReportLeadIds(state), state.leadMarks, {
        requests: config.requireLeadMarksRequests,
        leads: config.requireLeadMarksLeads,
    });
};

/**
 * Продажа, отказ и «не ЦА» обязаны закрывать судьбу связанных заявок: статус
 * («взята», «не ЦА»…), а у «не ЦА» — ещё и тип. Иначе заявка навсегда
 * остаётся «в воздухе», и отчётность по заявкам не сходится с продажами.
 *
 * Пометки грузятся лениво — пока не загружены, считаем незакрытыми:
 * окно предпроверки само их подтянет (LeadMarksList).
 */
export const hasIncompleteLeadMarks = (state: RootState): boolean =>
    hasIncompleteRequired(
        selectRequiredLeadMarkIds(state),
        state.leadMarks.byId,
    );

export const getSendPreflight = (state: RootState): PreflightResult => {
    const { result, isColorRequiredError } = validateSend(state);

    const items = Object.entries(result.errors)
        .filter(([, message]) => Boolean(message))
        .map(([code]) => ERROR_TO_ITEM[code as EV_ERROR_CODE])
        .filter((item): item is PreflightItem => Boolean(item));

    if (hasIncompleteLeadMarks(state)) items.push(PREFLIGHT_ITEMS.leadMarks);
    if (isColorRequiredError) items.push(PREFLIGHT_ITEMS.companyColor);

    return { items, isReady: items.length === 0 };
};

/**
 * Незакрытые пункты одной строкой — для подписки окна.
 *
 * Окно не может селектить сам результат: `getSendPreflight` собирает новый
 * объект на каждый вызов, и диалог перерисовывался бы на каждое нажатие
 * клавиши. Строка сравнивается по значению, поэтому рендер случается ровно
 * тогда, когда набор незаполненного реально изменился.
 */
export const getPreflightKindsKey = (state: RootState): string =>
    getSendPreflight(state)
        .items.map(item => item.kind)
        .join(',');
