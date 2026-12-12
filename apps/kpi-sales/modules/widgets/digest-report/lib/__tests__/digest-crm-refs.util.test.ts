import { describe, expect, it } from 'vitest';
import { parseCrmRef, parseCrmRefs } from '../digest-crm-refs.util';
import { crmLink } from '../digest-links.util';

describe('parseCrmRef — привязка Битрикса в ссылку', () => {
    it('сделка, компания, лид, контакт', () => {
        expect(parseCrmRef('D_1024')).toEqual({ kind: 'deal', entity: { id: 1024, title: 'Сделка №1024' } });
        expect(parseCrmRef('CO_15')).toEqual({ kind: 'company', entity: { id: 15, title: 'Компания №15' } });
        expect(parseCrmRef('L_3')).toEqual({ kind: 'lead', entity: { id: 3, title: 'Лид №3' } });
        expect(parseCrmRef('C_306773')).toEqual({
            kind: 'contact',
            entity: { id: 306773, title: 'Контакт №306773' },
        });
    });

    it('мусор, неизвестный вид и нулевой номер — null', () => {
        expect(parseCrmRef('')).toBeNull();
        expect(parseCrmRef('X_5')).toBeNull();
        expect(parseCrmRef('D_')).toBeNull();
        expect(parseCrmRef('D_0')).toBeNull();
        expect(parseCrmRef('T8f_12')).toBeNull();
    });

    it('регистр и пробелы не мешают', () => {
        expect(parseCrmRef(' co_7 ')?.kind).toBe('company');
    });
});

describe('parseCrmRefs — список ссылок клиента', () => {
    it('клиент впереди сделки, повторы убраны', () => {
        const links = parseCrmRefs(['D_1', 'C_9', 'CO_7', 'D_1', 'L_3']);
        expect(links.map(link => `${link.kind}:${link.entity.id}`)).toEqual([
            'company:7',
            'contact:9',
            'lead:3',
            'deal:1',
        ]);
    });

    it('companyId записи KPI добавляется, если компании нет среди привязок', () => {
        expect(parseCrmRefs(['D_1'], 7).map(link => link.kind)).toEqual(['company', 'deal']);
        expect(parseCrmRefs(['CO_7'], 7)).toHaveLength(1);
        expect(parseCrmRefs([], null)).toEqual([]);
    });

    it('ссылка ведёт на карточку CRM портала', () => {
        const [link] = parseCrmRefs(['D_1024']);
        expect(crmLink('example.bitrix24.ru', link!.kind, link!.entity.id)).toBe(
            'https://example.bitrix24.ru/crm/deal/details/1024/',
        );
    });
});
