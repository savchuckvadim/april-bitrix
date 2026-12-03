import { REPORT_FIELD_ROWS } from '../data/presentation-report.layout';

/**
 * Стартовая высота поля пункта в строках: две, а у пункта с несколькими
 * вопросами — по числу вопросов в плейсхолдере, но не выше потолка
 * плейсхолдера (`REPORT_FIELD_ROWS`).
 */
export const reportFieldStartRows = (questions: readonly string[]): number =>
    Math.min(
        Math.max(questions.length, REPORT_FIELD_ROWS.min),
        REPORT_FIELD_ROWS.placeholderMax,
    );

/**
 * Рамка поля по вертикали: внутренние отступы Textarea (`py-2` — 0.5rem
 * сверху и снизу) и его граница (1px сверху и снизу).
 */
const FIELD_FRAME = '1rem + 2px';

/** Высота поля, заданная в строках: `lh` — высота строки самого поля. */
export interface ReportFieldHeightStyle {
    minHeight: string;
    maxHeight: string;
}

/**
 * Пределы высоты поля, растущего по содержимому.
 *
 * Рост даёт `field-sizing: content` самого Textarea, а он не смотрит на
 * `rows` — поэтому низ и потолок задаются высотой в строках. Атрибут
 * `rows` ставится тоже: там, где рост по содержимому не поддержан, поле
 * просто стартует той же высоты.
 */
export const reportFieldHeightStyle = (
    startRows: number,
): ReportFieldHeightStyle => ({
    minHeight: `calc(${startRows}lh + ${FIELD_FRAME})`,
    maxHeight: `calc(${REPORT_FIELD_ROWS.max}lh + ${FIELD_FRAME})`,
});
