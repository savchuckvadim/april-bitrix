import { describe, expect, it } from 'vitest';
import {
    CONTRACT_FORMS_LOADING_REASON,
    CONTRACT_GENERATE_LABEL,
    CONTRACT_GENERATING_LABEL,
    contractGenerateButtonState,
    contractSummaryParts,
} from '../contract-summary.util';

const READY = { blocker: null, isGenerating: false, isFormLoading: false };

describe('состав итога на экране «Договор»', () => {
    it('один договор: номер в итоге и кнопка «Сформировать договор»', () => {
        expect(contractSummaryParts(false)).toEqual({ showContractNumber: true, generate: 'single' });
    });

    it('договоры по вариантам: номера в карточках, в итоге «Сформировать все договоры»', () => {
        expect(contractSummaryParts(true)).toEqual({ showContractNumber: false, generate: 'all' });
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
        for (const scope of ['single', 'all'] as const) {
            expect(contractGenerateButtonState({ scope, ...READY, isGenerating: true })).toEqual({
                label: CONTRACT_GENERATING_LABEL,
                disabled: true,
                reason: null,
            });
        }
    });

    it('формы единиц грузятся: «все договоры» ждут и говорят почему', () => {
        expect(contractGenerateButtonState({ scope: 'all', ...READY, isFormLoading: true })).toEqual({
            label: CONTRACT_GENERATE_LABEL.all,
            disabled: true,
            reason: CONTRACT_FORMS_LOADING_REASON,
        });
    });

    it('формы единиц одному договору не мешают', () => {
        expect(contractGenerateButtonState({ scope: 'single', ...READY, isFormLoading: true }).disabled).toBe(
            false,
        );
    });

    it('блокер важнее загрузки форм: показывается его текст', () => {
        const state = contractGenerateButtonState({
            scope: 'all',
            blocker: 'Варианты ещё загружаются',
            isGenerating: false,
            isFormLoading: true,
        });
        expect(state.disabled).toBe(true);
        expect(state.reason).toBe('Варианты ещё загружаются');
    });
});
