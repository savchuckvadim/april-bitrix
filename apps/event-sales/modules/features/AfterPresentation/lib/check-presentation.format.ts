import { toHumanDate } from '@/modules/shared/lib/crm-date';
import {
    CheckPresentationFieldType,
    CheckPresentationItem,
    CheckPresentationValue,
} from '../type/check-presentation-type';
import { PRESENTATION_REPORT_TEXT } from '../data/presentation-report.texts';
import { REPORT_FIELD_COPY } from '../data/presentation-report.labels';
import { isAnswerFilled } from './check-presentation.validation';

/**
 * Подпись пункта в форме: короткая (`REPORT_FIELD_COPY`), без неё —
 * заголовок набора бэка; обязательный помечен звёздочкой.
 */
export const itemLabel = (item: CheckPresentationItem): string => {
    const label = REPORT_FIELD_COPY[item.code]?.label ?? item.title;
    return item.required ? `${label} *` : label;
};

/** Плейсхолдер поля в одну строку; полное описание — в подсказке. */
export const itemPlaceholder = (item: CheckPresentationItem): string =>
    REPORT_FIELD_COPY[item.code]?.placeholder ??
    item.questions?.[0] ??
    item.placeholder;

/** Строки подсказки «?» у подписи: вопросы пункта и пояснение формы. */
export const itemHintLines = (item: CheckPresentationItem): string[] => [
    ...(item.questions ?? []),
    ...(REPORT_FIELD_COPY[item.code]?.extraHint ?? []),
];

/**
 * Человекочитаемое значение ответа. Дата — через общий нормализатор:
 * new Date('2026-08-26') — полночь UTC, и в отрицательных таймзонах
 * комментарий показывал бы вчерашний день.
 *
 * Текст — без краевых пробелов: поле хранит набранное как есть (иначе
 * ввод съедал бы пробел в конце слова), а в комментарий он идёт чистым.
 */
const formatValue = (
    item: CheckPresentationItem,
    value: CheckPresentationValue,
): string =>
    item.type === CheckPresentationFieldType.DATE
        ? toHumanDate(value) || value
        : value.trim();

/**
 * Текст отчёта о презентации для КОММЕНТАРИЯ события: заголовок блока и
 * «Пункт: ответ» построчно в порядке формы, только заполненные пункты.
 *
 * Этот текст уходит в `report.description` и тогда, когда менеджер не
 * написал комментария (он необязателен при заполненном отчёте): его читают
 * «ОП История», KPI и описание задачи — без него запись была бы пустой.
 * Поля Битрикса это НЕ трогает: сводки собираются отдельно
 * (`check-presentation.survey`).
 */
export const buildCheckPresentationCommentPretty = (
    items: CheckPresentationItem[],
    answers: Record<string, CheckPresentationValue>,
): string => {
    const lines = [...items]
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .filter(item => isAnswerFilled(item, answers[item.id]))
        .map(item => `${item.title}: ${formatValue(item, answers[item.id]!)}`);

    if (!lines.length) return '';
    return [PRESENTATION_REPORT_TEXT.commentHeader, ...lines].join('\n');
};
