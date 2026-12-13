import { describe, expect, it } from 'vitest';
import type { OnecCatalogItem } from '../../model';
import {
    displayName,
    hasRequisites,
    itemFormIssue,
    itemFormOf,
    itemPatchOf,
    requisitesOf,
    synonymOf,
} from '../onec-catalog-item.util';

const item = (over: Partial<OnecCatalogItem> = {}): OnecCatalogItem => ({
    id: '6a0c1f0e-2b9d-4a51-9f1c-0f2e7a3b4c5d',
    catalog: 'Блоки_проф',
    itemKey: 'dcf4e3d6-0a7f-11e9-9883-28c63f46030b',
    guid: 'dcf4e3d6-0a7f-11e9-9883-28c63f46030b',
    code: '1',
    name: '\tГАРАНТ-Бухгалтер',
    synonym: null,
    isFolder: false,
    inn: null,
    kpp: null,
    position: 0,
    removed: false,
    ...over,
});

describe('элемент справочника 1С: правка', () => {
    it('нетронутое имя с табуляцией 1С не уходит на запись', () => {
        const current = item();
        expect(itemPatchOf(current, itemFormOf(current))).toBeNull();
    });

    it('новое имя обрезается по краям, пустой код стирается', () => {
        const current = item();
        expect(itemPatchOf(current, { name: '  Бухгалтер ', code: '' })).toEqual({
            name: 'Бухгалтер',
            code: null,
        });
    });

    it('правит только тронутое поле', () => {
        const current = item();
        expect(itemPatchOf(current, { name: current.name, code: ' 7 ' })).toEqual({ code: '7' });
    });

    it('у элемента без кода пустое поле кода — без изменений', () => {
        const current = item({ code: null });
        expect(itemPatchOf(current, { name: current.name, code: '' })).toBeNull();
    });

    it('пустое имя не даёт сохранить', () => {
        expect(itemFormIssue({ name: '   ', code: '' })).not.toBeNull();
        expect(itemFormIssue({ name: 'Имя', code: '' })).toBeNull();
    });
});

describe('элемент справочника 1С: показ', () => {
    it('имя без табуляций; пустое имя подписывается', () => {
        expect(displayName('\tГАРАНТ-Бухгалтер ')).toBe('ГАРАНТ-Бухгалтер');
        expect(displayName('  ')).toBe('(без имени)');
    });

    it('синоним показывается, только если отличается от имени', () => {
        expect(synonymOf(item({ name: 'ИнтернетОбщ', synonym: 'ИнтернетОбщ' }))).toBeNull();
        expect(synonymOf(item({ name: 'ИнтернетОбщ', synonym: 'Интернет общий' }))).toBe(
            'Интернет общий',
        );
    });

    it('колонка реквизитов нужна только организациям', () => {
        expect(hasRequisites([item()])).toBe(false);
        const org = item({ catalog: 'Организации', inn: '1515906172', kpp: '151501001' });
        expect(hasRequisites([item(), org])).toBe(true);
        expect(requisitesOf(org)).toBe('1515906172 / 151501001');
        expect(requisitesOf(item())).toBe('—');
    });
});
