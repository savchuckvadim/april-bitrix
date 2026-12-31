import { describe, expect, it } from 'vitest';
import { supplyFileHref, supplyStoredFileOf } from '../supply-file-value.util';

describe('файл из поля сделки', () => {
    it('пустое поле и чужая форма — файла нет', () => {
        for (const raw of [null, undefined, '', false, [], 'договор.docx', { id: 0 }, { name: 'x' }]) {
            expect(supplyStoredFileOf(raw)).toBeNull();
        }
    });

    it('id приходит и числом, и строкой; у множественного поля берётся последний файл', () => {
        expect(supplyStoredFileOf({ id: '12', showUrl: '/a', downloadUrl: '/b' })).toEqual({
            id: 12,
            showUrl: '/a',
            downloadUrl: '/b',
        });
        expect(supplyStoredFileOf([{ id: 1 }, { id: 2 }])).toEqual({ id: 2, showUrl: '', downloadUrl: '' });
    });

    it('ссылка менеджера ведёт на портал и не несёт временный ключ', () => {
        const stored = { id: 5, showUrl: '/show_file.php?auth=secret&fileId=5', downloadUrl: '/d?auth=secret' };
        expect(supplyFileHref('gsr.bitrix24.ru', stored)).toBe('https://gsr.bitrix24.ru/show_file.php?fileId=5');
        expect(supplyFileHref('gsr.bitrix24.ru', { ...stored, showUrl: '' })).toBe('https://gsr.bitrix24.ru/d');
        expect(supplyFileHref('gsr.bitrix24.ru', { ...stored, showUrl: 'https://example.com/f' })).toBeNull();
        expect(supplyFileHref('gsr.bitrix24.ru', null)).toBeNull();
        expect(supplyFileHref('', stored)).toBeNull();
    });
});
