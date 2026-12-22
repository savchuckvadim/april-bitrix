import { describe, expect, it } from 'vitest';
import { resolveRqFromInnOffer, type RqFromInnOfferInput } from '../rq-from-inn-offer.util';

const input = (patch: Partial<RqFromInnOfferInput>): RqFromInnOfferInput => ({
    hasBundle: true,
    savedCount: 0,
    companyInn: ' 7707083893 ',
    hasTypeField: true,
    ...patch,
});

describe('блок «Создать реквизиты по ИНН»', () => {
    it('реквизитов нет, ИНН в компании есть — показывать с ИНН как записан', () => {
        expect(resolveRqFromInnOffer(input({}))).toEqual({ inn: '7707083893' });
    });

    it('у компании есть реквизит любого типа — не показывать', () => {
        expect(resolveRqFromInnOffer(input({ savedCount: 1 }))).toBeNull();
    });

    it('ИНН в компании пуст или без цифр — не показывать', () => {
        expect(resolveRqFromInnOffer(input({ companyInn: null }))).toBeNull();
        expect(resolveRqFromInnOffer(input({ companyInn: '  ' }))).toBeNull();
        expect(resolveRqFromInnOffer(input({ companyInn: 'нет' }))).toBeNull();
    });

    it('реквизиты не загружены — не показывать', () => {
        expect(resolveRqFromInnOffer(input({ hasBundle: false }))).toBeNull();
    });

    it('нет поля «Тип клиента»: тип не уточнить, остаётся обычное создание', () => {
        expect(resolveRqFromInnOffer(input({ hasTypeField: false }))).toBeNull();
    });
});
