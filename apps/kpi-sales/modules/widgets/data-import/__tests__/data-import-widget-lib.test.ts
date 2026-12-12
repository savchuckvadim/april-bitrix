import { describe, expect, it } from 'vitest';
import {
    companyActionOptions,
    MATCHED_ACTION_OPTIONS,
    NEW_ACTION_OPTIONS,
    toCompanyAction,
} from '../lib/action-options';
import { listProgressText } from '../lib/list-progress';

describe('listProgressText', () => {
    it('запись не запускали — прочерк', () => {
        expect(listProgressText({ percent: null, created: 0, merged: 0, skipped: 0, failed: 0 })).toBe('—');
    });

    it('процент и ненулевые счётчики по-русски', () => {
        expect(listProgressText({ percent: 45.6, created: 30, merged: 5, skipped: 0, failed: 2 })).toBe(
            '46% · создано 30, дописано 5, ошибки 2',
        );
    });

    it('итог без процента', () => {
        expect(listProgressText({ percent: null, created: 1200, merged: 0, skipped: 0, failed: 0 })).toBe(
            `создано ${(1200).toLocaleString('ru-RU')}`,
        );
    });
});

describe('варианты решений', () => {
    it('подписи по-русски, без кодов', () => {
        for (const option of [...NEW_ACTION_OPTIONS, ...MATCHED_ACTION_OPTIONS]) {
            expect(option.label).toMatch(/^[А-ЯЁ]/);
        }
        expect(MATCHED_ACTION_OPTIONS[0]?.value).toBe('merge');
    });

    it('новые компании: «Создать» / «Не создавать — только дописать найденные»', () => {
        expect(NEW_ACTION_OPTIONS.map(option => option.label)).toEqual([
            'Создать',
            'Не создавать — только дописать найденные',
        ]);
    });

    it('дописать некуда — «дописать» не предлагаем', () => {
        expect(companyActionOptions(true).map(option => option.value)).toEqual(['merge', 'create', 'skip']);
        expect(companyActionOptions(false).map(option => option.value)).toEqual(['create', 'skip']);
    });

    it('значение селекта → решение; чужое — null', () => {
        expect(toCompanyAction('skip')).toBe('skip');
        expect(toCompanyAction('delete')).toBeNull();
    });
});
