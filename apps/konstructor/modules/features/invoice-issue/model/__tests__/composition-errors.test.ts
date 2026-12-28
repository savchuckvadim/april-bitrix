import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { selectIsInvoiceClosedByErrors } from '../composition-errors.selector';

const { errors } = vi.hoisted(() => ({ errors: [] as Array<{ closesSteps: boolean }> }));
vi.mock('@/modules/features/build-errors/model/build-errors.selectors', () => ({
    selectBuildErrors: () => errors,
}));

const stateOf = (patch: { expressInvoice?: boolean; compositionReviewed?: boolean } = {}): RootState =>
    ({
        app: { expressInvoice: patch.expressInvoice ?? false },
        rowSet: { context: { compositionReviewed: patch.compositionReviewed } },
    }) as unknown as RootState;

/** «Не пропускать» держит счёт, пока менеджер сам выбирал наполнение. */
describe('счёт и ошибки состава', () => {
    beforeEach(() => {
        errors.splice(0, errors.length, { closesSteps: true });
    });

    it('сборка с ошибкой: счёт закрыт', () => {
        expect(selectIsInvoiceClosedByErrors(stateOf())).toBe(true);
        expect(selectIsInvoiceClosedByErrors(stateOf({ compositionReviewed: true }))).toBe(true);
    });

    it('ошибка шаги не закрывает: счёт открыт', () => {
        errors.splice(0, errors.length, { closesSteps: false });
        expect(selectIsInvoiceClosedByErrors(stateOf())).toBe(false);
    });

    it('экспресс-счёт и быстрый счёт: наполнение не выбирали, счёт открыт', () => {
        expect(selectIsInvoiceClosedByErrors(stateOf({ expressInvoice: true }))).toBe(false);
        expect(selectIsInvoiceClosedByErrors(stateOf({ compositionReviewed: false }))).toBe(false);
    });
});
