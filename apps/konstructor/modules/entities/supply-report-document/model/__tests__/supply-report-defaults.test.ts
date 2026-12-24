import { describe, expect, it } from 'vitest';
import { supplyReportActions, supplyReportReducer } from '../SupplyReportSlice';

const initial = supplyReportReducer(undefined, { type: '@@init' });

describe('«Запустить процесс поставки»: значение по умолчанию', () => {
    it('новый отчёт начинается с выключенной галки', () => {
        expect(initial.needProcess).toBe(false);
    });

    it('выбор менеджера держится, пока отчёт открыт: смена режима вариантов и формирование его не трогают', () => {
        const state = [
            supplyReportActions.setNeedProcess(true),
            supplyReportActions.generateStarted(),
            supplyReportActions.generateDone({ link: 'https://report', rpaId: 7, printedInvoiceNumber: '' }),
            supplyReportActions.generateStale(),
        ].reduce(supplyReportReducer, initial);
        expect(state.needProcess).toBe(true);
    });

    it('новая сделка в плейсменте возвращает умолчание: галка снова выключена', () => {
        const state = [supplyReportActions.setNeedProcess(true), supplyReportActions.reset()].reduce(
            supplyReportReducer,
            initial,
        );
        expect(state.needProcess).toBe(false);
    });
});
