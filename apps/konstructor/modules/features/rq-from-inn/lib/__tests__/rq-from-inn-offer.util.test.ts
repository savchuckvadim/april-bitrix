import { describe, expect, it } from 'vitest';
import {
    pickInnFragment,
    resolveRqFromInnOffer,
    rqFromInnOfferNote,
    type RqFromInnOfferInput,
} from '../rq-from-inn-offer.util';

const input = (patch: Partial<RqFromInnOfferInput>): RqFromInnOfferInput => ({
    hasBundle: true,
    savedCount: 0,
    companyInn: ' 7707083893 ',
    hasTypeOptions: true,
    ...patch,
});

describe('блок «Создать реквизиты по ИНН»', () => {
    it('реквизитов нет, ИНН в компании есть — показывать с ИНН цифрами', () => {
        expect(resolveRqFromInnOffer(input({}))).toEqual({ inn: '7707083893' });
    });

    it('у компании есть реквизит любого типа — не показывать', () => {
        expect(resolveRqFromInnOffer(input({ savedCount: 1 }))).toBeNull();
    });

    it('ИНН в компании пуст или без подходящего числа цифр — не показывать', () => {
        expect(resolveRqFromInnOffer(input({ companyInn: null }))).toBeNull();
        expect(resolveRqFromInnOffer(input({ companyInn: '  ' }))).toBeNull();
        expect(resolveRqFromInnOffer(input({ companyInn: 'нет' }))).toBeNull();
        expect(resolveRqFromInnOffer(input({ companyInn: '770708389' }))).toBeNull();
    });

    it('реквизиты не загружены — не показывать', () => {
        expect(resolveRqFromInnOffer(input({ hasBundle: false }))).toBeNull();
    });

    it('нет вариантов типа клиента (поля нет или коды пунктов нестандартные) — не показывать', () => {
        expect(resolveRqFromInnOffer(input({ hasTypeOptions: false }))).toBeNull();
    });

    it('в op_inn ИНН вместе с КПП: в предложение идёт только ИНН', () => {
        expect(resolveRqFromInnOffer(input({ companyInn: '7707083893/770701001' }))).toEqual({ inn: '7707083893' });
    });
});

describe('ИНН из значения op_inn', () => {
    it('первый фрагмент ровно из 10 или 12 цифр между нецифрами', () => {
        expect(pickInnFragment('7707083893')).toBe('7707083893');
        expect(pickInnFragment('500100732259')).toBe('500100732259');
        expect(pickInnFragment('7707083893/770701001')).toBe('7707083893');
        expect(pickInnFragment('КПП 770701001, ИНН 7707083893')).toBe('7707083893');
        expect(pickInnFragment('ИНН: 500100732259; старый 7707083893')).toBe('500100732259');
    });

    it('склеенные цифры не становятся ИНН', () => {
        expect(pickInnFragment('7707083893770701001')).toBeNull();
        expect(pickInnFragment('77070838931')).toBeNull();
        expect(pickInnFragment(null)).toBeNull();
    });
});

describe('подпись блока', () => {
    it('про реестр — только при включённом поиске', () => {
        expect(rqFromInnOfferNote(true)).toContain('из реестра');
        expect(rqFromInnOfferNote(false)).not.toContain('реестр');
    });
});
