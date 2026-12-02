import { toHumanDate } from '@/modules/shared/lib/crm-date';
import {
    CheckPresentationFieldType,
    CheckPresentationItem,
    CheckPresentationValue,
} from '../type/check-presentation-type';
import { PRESENTATION_REPORT_TEXT } from '../data/presentation-report.texts';
import { isAnswerFilled } from './check-presentation.validation';

/** Человекочитаемое значение ответа по полю (с учётом типа). */
const formatValue = (
    item: CheckPresentationItem,
    value: CheckPresentationValue,
): string => {
    switch (item.type) {
        case CheckPresentationFieldType.BOOLEAN:
            return value ? 'Да' : 'Нет';

        case CheckPresentationFieldType.DATE: {
            // Через общий нормализатор: new Date('2026-08-26') — полночь UTC,
            // и в отрицательных таймзонах комментарий показывал вчерашний день.
            const raw = String(value);
            return toHumanDate(raw) || raw;
        }

        case CheckPresentationFieldType.ENUMERATION: {
            const options = item.options || [];
            const codes = Array.isArray(value) ? value : [String(value)];
            return codes
                .map(code => options.find(o => o.code === code)?.title ?? code)
                .join(', ');
        }

        case CheckPresentationFieldType.DESIRE:
        case CheckPresentationFieldType.STRING:
        default:
            return String(value);
    }
};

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
