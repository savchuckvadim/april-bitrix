import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    SUPPLY_REPORT_FORMAT_STORAGE_KEY,
    readStoredSupplyReportFormat,
    storeSupplyReportFormat,
} from '../supply-report-format-storage.util';

const memoryStorage = (initial: Record<string, string> = {}) => {
    const data = new Map<string, string>(Object.entries(initial));
    return {
        data,
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => void data.set(key, value),
    };
};

const brokenStorage = () => ({
    getItem: () => {
        throw new Error('нет доступа');
    },
    setItem: () => {
        throw new Error('нет доступа');
    },
});

describe('запоминание формата отчёта о поставке', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('выбора ещё не было: читать нечего', () => {
        vi.stubGlobal('localStorage', memoryStorage());
        expect(readStoredSupplyReportFormat()).toBeNull();
    });

    it('выбор запоминается и читается обратно', () => {
        const storage = memoryStorage();
        vi.stubGlobal('localStorage', storage);
        storeSupplyReportFormat('pdf');
        expect(storage.data.get(SUPPLY_REPORT_FORMAT_STORAGE_KEY)).toBe('pdf');
        expect(readStoredSupplyReportFormat()).toBe('pdf');
        storeSupplyReportFormat('docx');
        expect(readStoredSupplyReportFormat()).toBe('docx');
    });

    it('чужая или старая запись игнорируется', () => {
        vi.stubGlobal('localStorage', memoryStorage({ [SUPPLY_REPORT_FORMAT_STORAGE_KEY]: 'rtf' }));
        expect(readStoredSupplyReportFormat()).toBeNull();
    });

    it('хранилище недоступно: чтение даёт пусто, запись не падает', () => {
        vi.stubGlobal('localStorage', brokenStorage());
        expect(readStoredSupplyReportFormat()).toBeNull();
        expect(() => storeSupplyReportFormat('pdf')).not.toThrow();
    });

    it('в среде без localStorage (сервер) запись и чтение тоже не падают', () => {
        vi.stubGlobal('localStorage', undefined);
        expect(readStoredSupplyReportFormat()).toBeNull();
        expect(() => storeSupplyReportFormat('pdf')).not.toThrow();
    });
});
