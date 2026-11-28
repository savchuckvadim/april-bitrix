import { describe, expect, it } from 'vitest';
import { SUPPLY_REPORT_FORMAT } from '../../model/types';
import {
    SUPPLY_REPORT_FORMAT_OPTIONS,
    parseSupplyReportFormat,
    supplyReportFormatNote,
    supplyReportLinkLabel,
} from '../supply-report-format.util';

describe('формат отчёта о поставке: подписи и разбор', () => {
    it('переключатель «Word / PDF»: два пункта в этом порядке', () => {
        expect(SUPPLY_REPORT_FORMAT_OPTIONS.map(option => [option.value, option.label])).toEqual([
            ['docx', 'Word'],
            ['pdf', 'PDF'],
        ]);
    });

    it('разбор принимает только известные значения', () => {
        expect(parseSupplyReportFormat('docx')).toBe('docx');
        expect(parseSupplyReportFormat('pdf')).toBe('pdf');
        expect(parseSupplyReportFormat('PDF')).toBeNull();
        expect(parseSupplyReportFormat(null)).toBeNull();
        expect(parseSupplyReportFormat(1)).toBeNull();
    });

    it('у каждого формата своё пояснение и своя подпись ссылки', () => {
        expect(supplyReportFormatNote(SUPPLY_REPORT_FORMAT.DOCX)).not.toBe(
            supplyReportFormatNote(SUPPLY_REPORT_FORMAT.PDF),
        );
        expect(supplyReportLinkLabel(SUPPLY_REPORT_FORMAT.DOCX)).toBe('Отчёт о поставке (DOCX)');
        expect(supplyReportLinkLabel(SUPPLY_REPORT_FORMAT.PDF)).toBe('Отчёт о поставке (PDF)');
    });
});
