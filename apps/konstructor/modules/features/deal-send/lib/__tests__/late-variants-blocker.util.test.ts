import { describe, expect, it } from 'vitest';
import {
    OPEN_VARIANT_ID,
    OTHER_VARIANT_ID,
    contractUnitsState,
    twoVariantRecords,
} from '@/modules/entities/contract-document/lib/__fixtures__/contract-units-state';
import { COMPLECT_MODE } from '@/modules/entities/complect-variant/model/dto';
import { recordOf } from '@/modules/entities/offer-document/lib/__fixtures__/variant-records';
import { DEAL_VARIANTS_LATE_BLOCKER, lateVariantsBlocker } from '../late-variants-blocker.util';

/** Список вариантов пришёл, когда сделку уже сохраняли. */
describe('варианты загрузились в последний момент', () => {
    const { compare, multi_contract: together } = COMPLECT_MODE;

    it('проданы два варианта, сборка на экране ни к одному не относится: выбирает менеджер', () => {
        expect(lateVariantsBlocker(contractUnitsState(together, twoVariantRecords(), null))).toBe(
            DEAL_VARIANTS_LATE_BLOCKER,
        );
    });

    it('открыт один из проданных: правки с экрана в товары попадут', () => {
        expect(lateVariantsBlocker(contractUnitsState(together, twoVariantRecords(), OPEN_VARIANT_ID))).toBeNull();
    });

    it('продаётся одна сборка: в сделку идёт она', () => {
        expect(lateVariantsBlocker(contractUnitsState(compare, twoVariantRecords(), null))).toBeNull();
        expect(lateVariantsBlocker(contractUnitsState(together, [recordOf(2, OTHER_VARIANT_ID, 'ur')], null))).toBeNull();
    });

    it('начат новый вариант: его заведёт само сохранение', () => {
        const state = contractUnitsState(together, twoVariantRecords(), null);
        const pending = { ...state, complectVariant: { ...state.complectVariant, isNewVariantPending: true } };

        expect(lateVariantsBlocker(pending)).toBeNull();
    });
});
