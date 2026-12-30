import { describe, expect, it } from 'vitest';
import {
    CONTRACT_GENERATE_LABEL,
    CONTRACT_GENERATING_LABEL,
    contractGenerateButtonState,
    contractSummaryParts,
} from '../contract-summary.util';

const READY = { blocker: null, isGenerating: false };

describe('состав итога на экране «Договор»', () => {
    it('один договор: номер в итоге и кнопка «Сформировать договор»', () => {
        expect(contractSummaryParts('single')).toEqual({ showContractNumber: true, generate: 'single' });
    });

    it('общий договор на все варианты: номер и кнопка тоже одни', () => {
        expect(contractSummaryParts('common')).toEqual({ showContractNumber: true, generate: 'common' });
        expect(CONTRACT_GENERATE_LABEL.common).toBe(CONTRACT_GENERATE_LABEL.single);
    });

    it('договоры по вариантам: номера в карточках, в итоге «Сформировать все договоры»', () => {
        expect(contractSummaryParts('separate')).toEqual({ showContractNumber: false, generate: 'all' });
    });
});

describe('кнопка договора в итоге', () => {
    it('нет причин для блокировки: активна, причины нет', () => {
        expect(contractGenerateButtonState({ scope: 'single', ...READY })).toEqual({
            label: CONTRACT_GENERATE_LABEL.single,
            disabled: false,
            reason: null,
        });
        expect(contractGenerateButtonState({ scope: 'all', ...READY })).toEqual({
            label: CONTRACT_GENERATE_LABEL.all,
            disabled: false,
            reason: null,
        });
    });

    it('форма не прошла проверку: кнопка неактивна, причина остаётся под ней', () => {
        const state = contractGenerateButtonState({
            scope: 'single',
            ...READY,
            blocker: 'Не выбран комплект',
        });
        expect(state.disabled).toBe(true);
        expect(state.reason).toBe('Не выбран комплект');
        expect(state.label).toBe(CONTRACT_GENERATE_LABEL.single);
    });

    it('формирование идёт: подпись «Формирую…», повторное нажатие закрыто, причины нет', () => {
        for (const scope of ['single', 'common', 'all'] as const) {
            expect(contractGenerateButtonState({ scope, ...READY, isGenerating: true })).toEqual({
                label: CONTRACT_GENERATING_LABEL,
                disabled: true,
                reason: null,
            });
        }
    });
});
