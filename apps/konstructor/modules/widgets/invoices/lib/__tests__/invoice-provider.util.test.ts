import { describe, expect, it } from 'vitest';
import { makeInvoice } from '@/modules/entities/deal-invoice/lib/__tests__/fixtures';
import type { Provider } from '@/modules/entities/provider';
import {
    ALL_PROVIDERS,
    NO_PROVIDER_LABEL,
    effectiveProviderFilter,
    filterInvoicesByProvider,
    findInvoiceProvider,
    hasManyInvoiceProviders,
    invoiceProviderKey,
    invoiceProviderOptions,
    invoiceTaxLabel,
} from '../invoice-provider.util';

const provider = (id: string, name: string, inn: string, withTax: boolean): Provider =>
    ({ id, name, withTax, rq: { inn } }) as unknown as Provider;

const IRKUTSK = provider('1', 'Гарант-Сервис Иркутск', '3808000001', true);
const SPECIALIST = provider('2', 'Гарант-Специалист', '3808000002', false);
const PROVIDERS = [IRKUTSK, SPECIALIST];

describe('поставщик счёта', () => {
    it('ключ: название, без названия ИНН, без обоих — «не указан»', () => {
        expect(invoiceProviderKey({ providerName: ' Гарант ', providerInn: '1' })).toBe('name:Гарант');
        expect(invoiceProviderKey({ providerName: null, providerInn: '381' })).toBe('inn:381');
        expect(invoiceProviderKey({ providerName: ' ', providerInn: null })).toBe('none');
    });

    it('варианты фильтра — поставщики счетов в порядке появления, без повторов', () => {
        const invoices = [
            makeInvoice({ id: 'a', providerName: 'Гарант-Специалист' }),
            makeInvoice({ id: 'b', providerName: 'Гарант-Сервис Иркутск' }),
            makeInvoice({ id: 'c', providerName: 'Гарант-Специалист' }),
            makeInvoice({ id: 'd', providerName: null, providerInn: '3808000009' }),
            makeInvoice({ id: 'e' }),
        ];
        expect(invoiceProviderOptions(invoices)).toEqual([
            { key: 'name:Гарант-Специалист', label: 'Гарант-Специалист' },
            { key: 'name:Гарант-Сервис Иркутск', label: 'Гарант-Сервис Иркутск' },
            { key: 'inn:3808000009', label: 'ИНН 3808000009' },
            { key: 'none', label: NO_PROVIDER_LABEL },
        ]);
    });

    it('фильтр оставляет счета выбранного поставщика, «все» — весь список', () => {
        const invoices = [
            makeInvoice({ id: 'a', providerName: 'Гарант-Специалист' }),
            makeInvoice({ id: 'b', providerName: 'Гарант-Сервис Иркутск' }),
        ];
        expect(filterInvoicesByProvider(invoices, 'name:Гарант-Специалист').map(item => item.id)).toEqual(['a']);
        expect(filterInvoicesByProvider(invoices, ALL_PROVIDERS).map(item => item.id)).toEqual(['a', 'b']);
    });

    it('фильтр действует, только когда поставщиков больше одного и выбранный есть среди счетов', () => {
        const one = invoiceProviderOptions([makeInvoice({ providerName: 'Гарант-Специалист' })]);
        expect(effectiveProviderFilter('name:Гарант-Специалист', one)).toBe(ALL_PROVIDERS);
        const two = invoiceProviderOptions([
            makeInvoice({ id: 'a', providerName: 'Гарант-Специалист' }),
            makeInvoice({ id: 'b', providerName: 'Гарант-Сервис Иркутск' }),
        ]);
        expect(effectiveProviderFilter('name:Гарант-Специалист', two)).toBe('name:Гарант-Специалист');
        // счёт поставщика удалили — фильтр возвращается к «все»
        expect(effectiveProviderFilter('name:Гарант-Юг', two)).toBe(ALL_PROVIDERS);
    });

    it('поставщик портала находится по ИНН, затем по названию', () => {
        expect(findInvoiceProvider({ providerName: 'Старое название', providerInn: '3808000001' }, PROVIDERS)).toBe(IRKUTSK);
        expect(findInvoiceProvider({ providerName: 'Гарант-Специалист', providerInn: null }, PROVIDERS)).toBe(SPECIALIST);
        expect(findInvoiceProvider({ providerName: 'Гарант-Юг', providerInn: '1' }, PROVIDERS)).toBeNull();
    });
});

describe('пометка налога у счёта', () => {
    it('поставщик с налогом и не лицензия — «с налогом»', () => {
        for (const contractType of ['abon', 'service', 'key', null]) {
            expect(invoiceTaxLabel(makeInvoice({ providerInn: '3808000001', contractType }), PROVIDERS)).toBe('с налогом');
        }
    });

    it('лицензионный договор у поставщика с налогом — «без налога»', () => {
        expect(invoiceTaxLabel(makeInvoice({ providerInn: '3808000001', contractType: 'lic' }), PROVIDERS)).toBe('без налога');
    });

    it('поставщик без налога — «без налога»', () => {
        expect(invoiceTaxLabel(makeInvoice({ providerName: 'Гарант-Специалист', contractType: 'abon' }), PROVIDERS)).toBe('без налога');
    });

    it('поставщика нет в списке портала — пометки нет', () => {
        expect(invoiceTaxLabel(makeInvoice({ providerName: 'Гарант-Юг', contractType: 'abon' }), PROVIDERS)).toBeNull();
        expect(invoiceTaxLabel(makeInvoice({ contractType: 'abon' }), [])).toBeNull();
    });
});

describe('фильтр по поставщику: счета без поставщика', () => {
    it('один поставщик и счета без поставщика — фильтр не нужен', () => {
        const options = invoiceProviderOptions([
            makeInvoice({ id: 'a', providerName: 'Гарант-Специалист' }),
            makeInvoice({ id: 'b' }),
        ]);
        expect(hasManyInvoiceProviders(options)).toBe(false);
        expect(effectiveProviderFilter('none', options)).toBe(ALL_PROVIDERS);
    });

    it('два поставщика и счета без поставщика — фильтр нужен, «не указан» среди вариантов', () => {
        const options = invoiceProviderOptions([
            makeInvoice({ id: 'a', providerName: 'Гарант-Специалист' }),
            makeInvoice({ id: 'b', providerName: 'Гарант-Сервис Иркутск' }),
            makeInvoice({ id: 'c' }),
        ]);
        expect(hasManyInvoiceProviders(options)).toBe(true);
        expect(effectiveProviderFilter('none', options)).toBe('none');
    });
});

describe('поставщик счёта по ИНН и названию', () => {
    const TAXED = provider('1', 'Гарант-Сервис с НДС', '3808000005', true);
    const PLAIN = provider('2', 'Гарант-Сервис', '3808000005', false);
    const SAME_INN = [TAXED, PLAIN];

    it('у ИНН несколько поставщиков — решает название', () => {
        expect(findInvoiceProvider({ providerName: 'Гарант-Сервис', providerInn: '3808000005' }, SAME_INN)).toBe(PLAIN);
        expect(invoiceTaxLabel(makeInvoice({ providerName: 'Гарант-Сервис с НДС', providerInn: '3808000005' }), SAME_INN)).toBe(
            'с налогом',
        );
    });

    it('у ИНН несколько поставщиков, название не помогает — пометки нет', () => {
        expect(findInvoiceProvider({ providerName: null, providerInn: '3808000005' }, SAME_INN)).toBeNull();
        expect(findInvoiceProvider({ providerName: 'Другое', providerInn: '3808000005' }, SAME_INN)).toBeNull();
        expect(invoiceTaxLabel(makeInvoice({ providerInn: '3808000005', contractType: 'abon' }), SAME_INN)).toBeNull();
    });

    it('ИНН нет, одинаковые названия — пометки нет', () => {
        const twins = [provider('1', 'Гарант', '1', true), provider('2', 'Гарант', '2', false)];
        expect(findInvoiceProvider({ providerName: 'Гарант', providerInn: null }, twins)).toBeNull();
    });

    it('ИНН счёта не совпал ни с одним поставщиком — по названию не ищем', () => {
        expect(findInvoiceProvider({ providerName: 'Гарант-Специалист', providerInn: '0000000000' }, PROVIDERS)).toBeNull();
    });
});
