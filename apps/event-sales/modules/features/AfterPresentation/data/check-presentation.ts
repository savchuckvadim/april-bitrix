import {
    PBX_SALES_EVENT_FIELD_CODES,
    PRESENTATION_REPORT_TEMPLATES,
    PRESENTATION_SURVEY_XVOST_CODES,
    type SurveyTemplate,
} from '@workspace/event-sales-flow';

import {
    CheckPresentationFieldType,
    CheckPresentationItem,
} from '../type/check-presentation-type';
import { PRESENTATION_REPORT_TEXT } from './presentation-report.texts';

/**
 * Состав «Отчёта о презентации» (02.12.2026, всем порталам вместо «Хвоста»
 * и «Пяти К»): восемь пунктов клиента в порядке набора бэка плюс плановая
 * дата покупки — единственное, что осталось от блока «Итоги».
 *
 * ТЕКСТ ПУНКТОВ СЮДА НЕ КОПИРУЕТСЯ. Заголовки и вопросы приходят из
 * `PRESENTATION_REPORT_TEMPLATES` пакета флоу — того же набора, по которому
 * бэк собирает сводку «Хвоста» и отличает нетронутый шаблон от ответа.
 *
 * Обязательны пять бывших пунктов «Хвоста» — желание, что предложили,
 * реакция на цену, кто решает, о чём договорились (решение владельца
 * 02.12); должность собеседника, система клиента и планы — нет.
 *
 * Прежние блоки «5К» («Клиент», «Компания», «Коллеги», «Критерии выбора»),
 * прогноз по компании и возражения из формы ушли. Сохранённые ранее ответы
 * на них не стираются: форма их не пишет, а сводка «Пять К» собирается
 * поверх уже записанных на карточке (`check-presentation.survey`).
 *
 * id = code — стабильно между SSR и клиентом.
 */

/** Обязательные пункты: пять бывших блоков «Хвоста». */
const REQUIRED_CODES: ReadonlySet<string> = new Set(
    PRESENTATION_SURVEY_XVOST_CODES,
);

/** «Желание» — переключатель с причиной, остальные пункты — текст. */
const itemType = (code: string): CheckPresentationFieldType =>
    code === PBX_SALES_EVENT_FIELD_CODES.op_xvost_desire
        ? CheckPresentationFieldType.DESIRE
        : CheckPresentationFieldType.STRING;

/**
 * Вопросы пункта построчно — плейсхолдер его ЕДИНСТВЕННОГО поля (03.12.2026:
 * разбивки на подвопросы в форме нет, владелец: «лучше сэкономить место и
 * написать их там плейсхолдерами»). Без нумерации: это подсказка, что
 * написать, а не пункты, на которые надо ответить по отдельности.
 */
const questionsPlaceholder = (questions: readonly string[]): string =>
    questions.join('\n');

/** Пункт набора бэка → позиция формы. */
const itemFromTemplate = (
    template: SurveyTemplate,
    order: number,
): CheckPresentationItem => ({
    id: template.code,
    type: itemType(template.code),
    code: template.code,
    title: template.title,
    placeholder: questionsPlaceholder(template.questions),
    required: REQUIRED_CODES.has(template.code),
    order,
    questions: [...template.questions],
});

/**
 * Плановая дата покупки — необязательна: отчёт нельзя запирать за датой,
 * которой у менеджера может не быть.
 */
const SALE_DATE_ITEM: CheckPresentationItem = {
    id: PBX_SALES_EVENT_FIELD_CODES.op_sale_date_prognoz,
    type: CheckPresentationFieldType.DATE,
    code: PBX_SALES_EVENT_FIELD_CODES.op_sale_date_prognoz,
    title: PRESENTATION_REPORT_TEXT.saleDateTitle,
    placeholder: '',
    required: false,
    order: PRESENTATION_REPORT_TEMPLATES.length,
};

export const checkPresentationData: CheckPresentationItem[] = [
    ...PRESENTATION_REPORT_TEMPLATES.map(itemFromTemplate),
    SALE_DATE_ITEM,
];
