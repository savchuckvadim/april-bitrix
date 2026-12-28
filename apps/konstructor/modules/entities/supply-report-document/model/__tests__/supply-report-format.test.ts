import { afterEach, describe, expect, it, vi } from 'vitest';
import { setupStore } from '@/modules/app/model/store';
import { SUPPLY_REPORT_FORMAT_STORAGE_KEY } from '../../lib/supply-report-format-storage.util';
import { selectSupplyReportFormat } from '../selectors';
import { supplyReportActions, supplyReportReducer } from '../SupplyReportSlice';
import { chooseSupplyReportFormat, restoreSupplyReportFormat } from '../SupplyReportThunk';

vi.mock('../../lib/api/supply-report-helper', () => ({ SupplyReportHelper: class {} }));

const initial = supplyReportReducer(undefined, { type: '@@init' });

const memoryStorage = () => {
    const data = new Map<string, string>();
    return {
        data,
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => void data.set(key, value),
    };
};

describe('формат отчёта в состоянии', () => {
    it('по умолчанию Word', () => {
        expect(initial.format).toBe('docx');
    });

    it('выбор PDF меняет формат; тот же формат состояние не трогает', () => {
        const pdf = supplyReportReducer(initial, supplyReportActions.setFormat('pdf'));
        expect(pdf.format).toBe('pdf');
        expect(supplyReportReducer(pdf, supplyReportActions.setFormat('pdf'))).toBe(pdf);
    });

    it('готовый отчёт собран в прежнем формате: смена формата его сбрасывает', () => {
        const done = supplyReportReducer(
            initial,
            supplyReportActions.generateDone({ link: 'https://report', rpaId: 4, printedInvoiceNumber: 'Г1-15' }),
        );
        const changed = supplyReportReducer(done, supplyReportActions.setFormat('pdf'));
        expect(changed.generate).toEqual({ status: 'idle', error: null, link: null, file: null, rpaId: null, printedInvoiceNumber: '' });
        expect(changed.rpaId).toBe(4);
    });

    it('идущее формирование смена формата не сбивает', () => {
        const generating = supplyReportReducer(initial, supplyReportActions.generateStarted());
        const changed = supplyReportReducer(generating, supplyReportActions.setFormat('pdf'));
        expect(changed.generate.status).toBe('generating');
    });

    it('новая сделка в плейсменте сбрасывает отчёт, а выбор формата остаётся', () => {
        const state = [
            supplyReportActions.setFormat('pdf'),
            supplyReportActions.setNeedProcess(true),
            supplyReportActions.reset(),
        ].reduce(supplyReportReducer, initial);
        expect(state.format).toBe('pdf');
        expect(state.needProcess).toBe(false);
    });
});

describe('формат отчёта: выбор менеджера между сессиями', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('выбор уходит в состояние и в браузер, новая сессия получает его обратно', () => {
        const storage = memoryStorage();
        vi.stubGlobal('localStorage', storage);

        const first = setupStore();
        first.dispatch(chooseSupplyReportFormat('pdf'));
        expect(selectSupplyReportFormat(first.getState())).toBe('pdf');
        expect(storage.data.get(SUPPLY_REPORT_FORMAT_STORAGE_KEY)).toBe('pdf');

        const next = setupStore();
        expect(selectSupplyReportFormat(next.getState())).toBe('docx');
        next.dispatch(restoreSupplyReportFormat());
        expect(selectSupplyReportFormat(next.getState())).toBe('pdf');
    });

    it('ничего не запомнено: остаётся Word', () => {
        vi.stubGlobal('localStorage', memoryStorage());
        const store = setupStore();
        store.dispatch(restoreSupplyReportFormat());
        expect(selectSupplyReportFormat(store.getState())).toBe('docx');
    });

    it('хранилище недоступно: выбор действует в этой сессии и не падает', () => {
        vi.stubGlobal('localStorage', {
            getItem: () => {
                throw new Error('нет доступа');
            },
            setItem: () => {
                throw new Error('нет доступа');
            },
        });
        const store = setupStore();
        expect(() => store.dispatch(chooseSupplyReportFormat('pdf'))).not.toThrow();
        store.dispatch(restoreSupplyReportFormat());
        expect(selectSupplyReportFormat(store.getState())).toBe('pdf');
    });
});
