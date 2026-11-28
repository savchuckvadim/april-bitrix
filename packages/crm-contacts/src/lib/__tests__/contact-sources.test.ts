import { describe, expect, it } from 'vitest';
import {
    bindingContactIds,
    mergeContactSources,
    uniqueContactIds,
} from '../contact-sources.util';

describe('uniqueContactIds', () => {
    it('оставляет положительные целые, дубли схлопывает, порядок сохраняет', () => {
        expect(uniqueContactIds([5, '3', 5, 0, '0', null, undefined, 'x', -2, 1.5, 3])).toEqual([5, 3]);
    });
});

describe('bindingContactIds', () => {
    it('берёт CONTACT_ID из строк привязки (items.get)', () => {
        const rows = [
            { CONTACT_ID: 7, SORT: 100, IS_PRIMARY: 'Y' },
            { CONTACT_ID: '8', SORT: 110 },
            { CONTACT_ID: 7, SORT: 120 },
        ];
        expect(bindingContactIds(rows)).toEqual([7, 8]);
    });

    it('не массив, пустой массив и мусор в строках дают пустой список', () => {
        expect(bindingContactIds(null)).toEqual([]);
        expect(bindingContactIds(undefined)).toEqual([]);
        expect(bindingContactIds({ result: [] })).toEqual([]);
        expect(bindingContactIds([])).toEqual([]);
        expect(bindingContactIds([null, {}, { CONTACT_ID: 0 }])).toEqual([]);
    });
});

describe('mergeContactSources', () => {
    it('сделка и компания без пересечений: сначала сделка, затем компания', () => {
        const merged = mergeContactSources({ dealIds: [1, 2], companyIds: [3, 4] });
        expect(merged.ids).toEqual([1, 2, 3, 4]);
        expect(merged.origins).toEqual({ 1: 'deal', 2: 'deal', 3: 'company', 4: 'company' });
    });

    it('контакт в обоих местах приходит один раз с пометкой «оба»', () => {
        const merged = mergeContactSources({ dealIds: [1, 2], companyIds: [2, 3] });
        expect(merged.ids).toEqual([1, 2, 3]);
        expect(merged.origins).toEqual({ 1: 'deal', 2: 'both', 3: 'company' });
    });

    it('у сделки нет контактов: всё из компании', () => {
        const merged = mergeContactSources({ dealIds: [], companyIds: ['5', '6'] });
        expect(merged.ids).toEqual([5, 6]);
        expect(Object.values(merged.origins)).toEqual(['company', 'company']);
    });

    it('источников нет: пусто', () => {
        expect(mergeContactSources({ dealIds: [], companyIds: [] })).toEqual({ ids: [], origins: {} });
    });

    it('строковые и числовые id считаются одним контактом', () => {
        const merged = mergeContactSources({ dealIds: ['4'], companyIds: [4] });
        expect(merged.ids).toEqual([4]);
        expect(merged.origins[4]).toBe('both');
    });
});
