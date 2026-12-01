import { describe, expect, it } from 'vitest';
import type { ContractSpecificationItem } from '../../../contract-document/model/dto';
import { withInternalFreeLt } from '../supply-free-lt.util';

const item = (code: string, value: string, isActive = Boolean(value)) =>
    ({ code, value, isActive }) as ContractSpecificationItem;

const MARK = 'собран нестандартно (вес 6, пакета такого веса нет)';

describe('withInternalFreeLt', () => {
    it('пустое название бесплатного LT получает пометку, остальное как было', () => {
        const items = [item('specification_lt_free', ''), item('specification_lt_free_services', ' Сутяжник\n')];
        const [free, services] = withInternalFreeLt(items, MARK);
        expect(free).toMatchObject({ code: 'specification_lt_free', value: MARK, isActive: true });
        expect(services).toBe(items[1]);
    });

    it('название пакета уже есть: не трогаем', () => {
        const items = [item('specification_lt_free', 'Гарант-LegalTech. Малый')];
        expect(withInternalFreeLt(items, MARK)).toEqual(items);
    });

    it('пометки нет (пакет стандартный или LT пуст): спецификация как есть', () => {
        const items = [item('specification_lt_free', '')];
        expect(withInternalFreeLt(items, '')).toBe(items);
    });
});
