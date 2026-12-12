import { describe, expect, it } from 'vitest';
import { mergeNote } from '../lib/data-import-merge';
import type { DataImportMergeTarget } from '../model/review-types';

const DOMAIN = 'garant.bitrix24.ru';

const target = (patch: Partial<DataImportMergeTarget> = {}): DataImportMergeTarget => ({
    companyId: 188287,
    via: 'inn',
    title: 'Ромашка',
    contact: null,
    candidates: 1,
    ...patch,
});

describe('что будет с компанией с совпадениями', () => {
    it('«Дописать» — в какую компанию, ссылкой в Битрикс', () => {
        expect(mergeNote(DOMAIN, 'merge', target())).toEqual({
            text: 'Допишем в компанию',
            link: { title: '«Ромашка»', url: `https://${DOMAIN}/crm/company/details/188287/` },
            details: null,
            hint: null,
            warning: false,
        });
    });

    it('совпал контакт — компания контакта; несколько компаний — какая выбрана и почему', () => {
        const note = mergeNote(
            DOMAIN,
            'merge',
            target({ via: 'phone', contact: { id: 9, title: 'Петрова Анна' }, candidates: 3 }),
        );
        expect(note.details).toBe(
            'компания контакта «Петрова Анна»; совпало компаний: 3, выбрана найденная по телефону',
        );
        expect(note.hint).toContain('сначала по ИНН');
    });

    it('у контакта нет компании — честно: дописать некуда (создадим или пропустим)', () => {
        expect(mergeNote(DOMAIN, 'create', null)).toMatchObject({
            text: 'Дописать некуда: у совпавшего контакта нет компании — будет создана новая.',
            link: null,
            warning: true,
        });
        expect(mergeNote(DOMAIN, 'skip', null).text).toContain('пропустим');
    });

    it('«Создать новую» и «Пропустить» — своими словами; бэк без цели — без названия', () => {
        expect(mergeNote(DOMAIN, 'create', target()).text).toBe('Создадим новую компанию рядом с найденной.');
        expect(mergeNote(DOMAIN, 'skip', target()).text).toBe('Пропустим — в Битрикс не попадёт.');
        expect(mergeNote(DOMAIN, 'merge', undefined)).toMatchObject({
            text: 'Допишем в найденную компанию',
            link: null,
        });
    });
});
