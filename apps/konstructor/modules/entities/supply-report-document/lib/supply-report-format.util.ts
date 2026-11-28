import { SUPPLY_REPORT_FORMAT, type SupplyReportFormat } from '../model/types';

/** Пункты переключателя формата: подпись и пояснение под ним. */
export const SUPPLY_REPORT_FORMAT_OPTIONS: ReadonlyArray<{
    value: SupplyReportFormat;
    label: string;
    note: string;
}> = [
    {
        value: SUPPLY_REPORT_FORMAT.DOCX,
        label: 'Word',
        note: 'Документ Word и PDF из него. Word можно поправить вручную.',
    },
    {
        value: SUPPLY_REPORT_FORMAT.PDF,
        label: 'PDF',
        note: 'Сразу PDF, документ Word не создаётся.',
    },
];

export const SUPPLY_REPORT_FORMAT_TITLE = 'Формат отчёта';

/** Допустимое значение формата или null: запись хранилища бывает чужой или старой. */
export const parseSupplyReportFormat = (raw: unknown): SupplyReportFormat | null =>
    SUPPLY_REPORT_FORMAT_OPTIONS.find(option => option.value === raw)?.value ?? null;

/** Пояснение под переключателем для выбранного формата. */
export const supplyReportFormatNote = (format: SupplyReportFormat): string =>
    SUPPLY_REPORT_FORMAT_OPTIONS.find(option => option.value === format)?.note ?? '';

/** Подпись ссылки на готовый отчёт: «Отчёт о поставке (DOCX)» или «(PDF)». */
export const supplyReportLinkLabel = (format: SupplyReportFormat): string =>
    `Отчёт о поставке (${format === SUPPLY_REPORT_FORMAT.PDF ? 'PDF' : 'DOCX'})`;
