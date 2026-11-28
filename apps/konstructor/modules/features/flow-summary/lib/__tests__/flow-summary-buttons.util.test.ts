import { describe, expect, it } from 'vitest';
import { findFlowNeighbours } from '@/modules/shared/lib/routing/flow-steps.util';
import { flowSummaryButtons } from '../flow-summary-buttons.util';

/** Кнопки перехода итога на адресе экрана; showBack/showNext — то, что экран просит у FlowSummary. */
const buttonsAt = (pathname: string, ask: { showBack?: boolean; showNext?: boolean } = {}) => {
    const step = findFlowNeighbours(pathname);
    return flowSummaryButtons({
        canGoBack: step.canGoBack,
        nextLabel: step.next?.label ?? null,
        showBack: ask.showBack ?? true,
        showNext: ask.showNext ?? true,
    });
};

describe('кнопки перехода в итоге на каждом шаге', () => {
    it('«Параметры»: «Назад» на старт и «Далее: Комплект»', () => {
        expect(buttonsAt('/params')).toEqual({ back: true, nextLabel: 'Комплект' });
    });

    it('«Комплект»: «Назад» и «Далее: Цены»', () => {
        expect(buttonsAt('/complect')).toEqual({ back: true, nextLabel: 'Цены' });
    });

    it('«Цены»: «Назад» и «Далее: Документ»', () => {
        expect(buttonsAt('/prices')).toEqual({ back: true, nextLabel: 'Документ' });
    });

    it('«Цены» без сделки: экран гасит «Далее» ради «Создать сделку»', () => {
        expect(buttonsAt('/prices', { showNext: false })).toEqual({ back: true, nextLabel: null });
    });

    it('«Документ» (выбор типа): «Назад» в заголовке, «Далее» некуда вести, итог только со сводкой', () => {
        expect(buttonsAt('/document', { showBack: false, showNext: false })).toEqual({
            back: false,
            nextLabel: null,
        });
        // и без явных флагов последний шаг не получает «Далее»
        expect(buttonsAt('/document', { showBack: false })).toEqual({ back: false, nextLabel: null });
    });

    it('экран вне шагов не получает «Далее»', () => {
        expect(buttonsAt('/requisites').nextLabel).toBeNull();
    });
});
