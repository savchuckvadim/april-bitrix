import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { COMPLECT_MODE, type ComplectMode } from '@/modules/entities/complect-variant/model/dto';
import {
    OPEN_VARIANT_ID,
    twoVariantRecords,
    unitItems,
} from '@/modules/entities/contract-document/lib/__fixtures__/contract-units-state';
import {
    oneGarantGeneral,
    rootStateWithVariants,
    twoGarantGeneral,
} from '@/modules/entities/offer-document/lib/__fixtures__/variants-state';
import { SPECIFICATION_DESCRIPTION } from '@/modules/features/contract-form/lib/contract-specification-note';
import {
    PRINTED_BY_COMPLECT_NOTE,
    selectSupplySpecificationDescription,
    selectSupplySpecificationNote,
} from '../supply-specification-text';

/** Подпись и пояснение карточки «Спецификация» на экране отчёта. */

const saleOf = (mode: ComplectMode, openVariantSmartId: number | null = OPEN_VARIANT_ID): RootState =>
    rootStateWithVariants(twoVariantRecords(), unitItems, undefined, { mode, openVariantSmartId });

describe('карточка «Спецификация» на экране отчёта', () => {
    it('продаётся открытый вариант: подпись та же, что у договора', () => {
        expect(selectSupplySpecificationDescription(saleOf(COMPLECT_MODE.compare))).toBe(SPECIFICATION_DESCRIPTION);
    });

    it('варианты проданы вместе: сказано, чья спецификация здесь и где остальные', () => {
        const description = selectSupplySpecificationDescription(saleOf(COMPLECT_MODE.multi_contract));

        expect(description).toContain('Вариант «Бухгалтеру»');
        expect(description).toContain('на экране «Договор»');
    });

    it('сборка на экране в продаже не участвует', () => {
        expect(selectSupplySpecificationDescription(saleOf(COMPLECT_MODE.multi_contract, null))).toContain(
            'Сборка на экране',
        );
    });

    it('комплектов в наборе несколько: правки наполнения в отчёт не попадут, об этом сказано', () => {
        const noteOf = (general: RootState['rowSet']['general']) =>
            selectSupplySpecificationNote(rootStateWithVariants([], [], general));

        expect(noteOf(twoGarantGeneral())).toBe(PRINTED_BY_COMPLECT_NOTE);
        expect(noteOf(oneGarantGeneral())).toBeNull();
    });
});
