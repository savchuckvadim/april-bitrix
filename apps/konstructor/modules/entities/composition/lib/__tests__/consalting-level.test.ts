import { describe, expect, it } from 'vitest';
import oldInit from '../../../catalog/lib/__fixtures__/oldinit.json';
import { withIncludedConsalting } from '../../../catalog/lib/__fixtures__/included-consalting';
import { catalogFromOldInit } from '../../../catalog';
import { consaltingChoice, currentConsalting, includedConsalting, printedConsalting } from '../consalting-level.util';

/**
 * Консалтинг в наборе один: «Советы экспертов» или «Премиум». Главбух включает
 * «Советы экспертов» без доплаты, у «Бухгалтера» только горячая линия.
 */
const catalog = withIncludedConsalting(catalogFromOldInit(oldInit), {
    buh: ['hotline'],
    glavbuh: ['hotline', 'sovex'],
    company: ['hotline', 'pkpremium'],
});
const codes = (services: { code: string }[]) => services.map(service => service.code);
const nameOf = (code: string) => catalog.services.consalting.find(service => service.code === code)!.name;

describe('includedConsalting: что входит без доплаты', () => {
    it('у комплекта с одной горячей линией услуги нет', () => {
        expect(includedConsalting(catalog, ['buh'])).toBeNull();
        expect(includedConsalting(catalog, [])).toBeNull();
        expect(includedConsalting(catalog, ['нет такого'])).toBeNull();
    });

    it('у набора из нескольких комплектов — старшая услуга, порядок строк роли не играет', () => {
        expect(includedConsalting(catalog, ['buh', 'glavbuh'])?.code).toBe('sovex');
        expect(includedConsalting(catalog, ['company', 'glavbuh'])?.code).toBe('pkpremium');
        expect(includedConsalting(catalog, ['glavbuh', 'company'])?.code).toBe('pkpremium');
    });
});

describe('currentConsalting и printedConsalting: одна услуга на набор', () => {
    it('платный «Премиум» заменяет входящие «Советы экспертов»', () => {
        expect(currentConsalting(catalog, ['glavbuh'], 'pkpremium')?.code).toBe('pkpremium');
        expect(codes(printedConsalting(catalog, ['glavbuh'], 'pkpremium'))).toEqual(['hotline', 'pkpremium']);
    });

    it('входящий «Премиум» остаётся, даже если в старом составе выбраны «Советы экспертов»', () => {
        expect(codes(printedConsalting(catalog, ['company'], 'sovex'))).toEqual(['hotline', 'pkpremium']);
    });

    it('платного выбора нет: печатается входящая услуга; нет и её — одна горячая линия', () => {
        expect(codes(printedConsalting(catalog, ['glavbuh'], null))).toEqual(['hotline', 'sovex']);
        expect(codes(printedConsalting(catalog, ['buh'], null))).toEqual(['hotline']);
    });
});

describe('consaltingChoice: что предложить менеджеру', () => {
    it('ничего не входит: горячая линия и обе платные услуги', () => {
        const choice = consaltingChoice(catalog, ['buh'], null);
        expect(choice.baseLabel).toBe('Только Горячая линия');
        expect(codes(choice.options)).toEqual(['sovex', 'pkpremium']);
    });

    it('«Советы экспертов» входят: предлагается только «Премиум»', () => {
        const choice = consaltingChoice(catalog, ['glavbuh'], null);
        expect(choice.baseLabel).toBe(`Входит в комплект: ${nameOf('sovex')}`);
        expect(codes(choice.options)).toEqual(['pkpremium']);
    });

    it('выбранная раньше платная услуга видна, хотя она уже входит', () => {
        expect(codes(consaltingChoice(catalog, ['glavbuh'], 'sovex').options)).toEqual(['sovex', 'pkpremium']);
    });
});
