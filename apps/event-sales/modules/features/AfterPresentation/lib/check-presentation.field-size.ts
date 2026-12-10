import {
    REPORT_FIELD_ROWS,
    REPORT_FIELD_START_ROWS,
} from '../data/presentation-report.layout';

/**
 * Стартовая высота поля пункта в строках: одна, у пунктов из
 * `REPORT_FIELD_START_ROWS` — своя («О чём договорились» — две).
 */
export const reportFieldStartRows = (code: string): number =>
    REPORT_FIELD_START_ROWS[code] ?? REPORT_FIELD_ROWS.min;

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
