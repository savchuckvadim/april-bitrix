import { configureStore } from '@reduxjs/toolkit';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { COMPLECT_MODE, type ComplectMode } from '@/modules/entities/complect-variant';
import {
    contractDocumentActions,
    contractDocumentReducer,
    selectContractLayout,
} from '@/modules/entities/contract-document';
import { withTemplateAnswer } from '@/modules/entities/contract-document/lib/__fixtures__/contract-templates-state';
import {
    OTHER_VARIANT_ID,
    contractUnitsState,
    twoVariantRecords,
    withReadyForms,
} from '@/modules/entities/contract-document/lib/__fixtures__/contract-units-state';
import { ContractUnitsSection, contractSummaryParts } from '@/modules/features/contract-form';
import { ContractUnitsAside } from '../ContractUnitsAside';

vi.mock('next/navigation', () => ({
    usePathname: () => '/document/contract',
    useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

/** Что видит менеджер, когда варианты продаются вместе: номер и кнопка у общего договора одни. */

const render = (state: RootState, node: ReactElement): string => {
    const store = configureStore({
        reducer: () => state,
        middleware: getDefault => getDefault({ immutableCheck: false, serializableCheck: false }),
    });
    return renderToStaticMarkup(createElement(Provider, { store, children: node }));
};

const stateOf = (mode: ComplectMode, supportsSpecifications: boolean): RootState =>
    withReadyForms(withTemplateAnswer(contractUnitsState(mode, twoVariantRecords()), { supportsSpecifications }));

const screenOf = (state: RootState) => {
    const layout = selectContractLayout(state);
    const isCommon = layout === 'common';
    return {
        cards: render(state, createElement(ContractUnitsSection, { isCommon })),
        aside: render(
            state,
            createElement(ContractUnitsAside, { unitsCount: 2, isCommon, parts: contractSummaryParts(layout) }),
        ),
    };
};

const countOf = (html: string, text: string): number => html.split(text).length - 1;

describe('экран договора, когда варианты продаются вместе', () => {
    it('общий договор: карточки — его спецификации, номер и «Сформировать договор» одни в итоге', () => {
        const { cards, aside } = screenOf(stateOf(COMPLECT_MODE.single_contract, true));
        expect(cards).toContain('Спецификация № 1 общего договора');
        expect(cards).toContain('Спецификация № 2 общего договора');
        expect(cards).not.toContain('Номер договора');
        expect(cards).not.toContain('Сформировать');
        expect(countOf(aside, 'Номер договора')).toBe(1);
        expect(aside).toContain('Сформировать договор');
        expect(aside).toContain('Один договор на все варианты');
    });

    it('отдельные договоры: номер и «Сформировать» в каждой карточке, в итоге «Сформировать все договоры»', () => {
        const { cards, aside } = screenOf(stateOf(COMPLECT_MODE.multi_contract, true));
        expect(cards).not.toContain('общего договора');
        expect(countOf(cards, 'Номер договора')).toBe(2);
        expect(countOf(cards, 'Сформировать')).toBe(2);
        expect(aside).not.toContain('Номер договора');
        expect(aside).toContain('Сформировать все договоры');
        expect(aside).toContain('У каждого варианта свой договор');
    });

    it('выбран общий договор, а шаблон на один комплект: договоры отдельные, причина над кнопкой', () => {
        const { cards, aside } = screenOf(stateOf(COMPLECT_MODE.single_contract, false));
        expect(countOf(cards, 'Сформировать')).toBe(2);
        expect(aside).toContain('Шаблон этого договора рассчитан на один комплект');
        expect(aside.indexOf('Шаблон этого договора')).toBeLessThan(aside.indexOf('Сформировать все договоры'));
    });

    it('спецификация варианта не загрузилась: причина и «Повторить» видны в карточке, кнопка называет вариант', () => {
        const ready = stateOf(COMPLECT_MODE.single_contract, true);
        const { cards, aside } = screenOf({
            ...ready,
            contractDocument: contractDocumentReducer(
                ready.contractDocument,
                contractDocumentActions.unitFormFailed({ key: String(OTHER_VARIANT_ID), error: 'нет связи с сервером' }),
            ),
        });
        expect(cards).toContain('Спецификация не загрузилась: нет связи с сервером');
        expect(countOf(cards, 'Повторить')).toBe(1);
        expect(aside).toContain('Спецификация варианта «Юристу» не загрузилась');
    });
});
