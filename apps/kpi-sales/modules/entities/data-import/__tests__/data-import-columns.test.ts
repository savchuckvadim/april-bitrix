import { describe, expect, it } from 'vitest';
import {
    columnFilledText,
    columnOutcomeView,
    destinationView,
    fieldSettingsUrl,
} from '../lib/data-import-columns';
import type { DataImportColumnDestination, DataImportColumnRow } from '../model/review-types';

const DOMAIN = 'garant.bitrix24.ru';

const dest = (patch: Partial<DataImportColumnDestination> = {}): DataImportColumnDestination => ({
    entity: 'company',
    fieldTitle: 'Регион (ОП Ростов)',
    fieldName: 'UF_CRM_1791463469310',
    outcome: 'write',
    problem: null,
    ...patch,
});

const row = (patch: Partial<DataImportColumnRow> = {}): DataImportColumnRow => ({
    header: 'Область',
    key: 'region',
    title: 'Регион',
    filledRows: 12,
    outcome: 'write',
    destinations: [dest()],
    ...patch,
});

describe('колонки файла: что будет', () => {
    it('запишем — зелёным, без подсказки', () => {
        expect(columnOutcomeView(row())).toEqual({ label: 'Запишем', tone: 'success', hint: null });
    });

    it('часть полей нет на портале — «запишем частично» с подсказкой, что сделать', () => {
        const view = columnOutcomeView(
            row({
                key: 'competitor',
                destinations: [dest(), dest({ outcome: 'no_field', problem: 'missing', fieldName: null })],
            }),
        );
        expect(view.label).toBe('Запишем частично');
        expect(view.tone).toBe('warning');
        expect(view.hint).toContain('«Импорт данных»');
        expect(view.hint).not.toMatch(/админк/i);
    });

    it('пропустим / не распознали / пустая — по-русски, с подсказкой', () => {
        expect(columnOutcomeView(row({ outcome: 'no_field' })).label).toBe('Пропустим: поля нет на портале');
        expect(columnOutcomeView(row({ outcome: 'unrecognized', key: null })).label).toBe(
            'Колонку не распознали',
        );
        const empty = columnOutcomeView(row({ outcome: 'empty', filledRows: 0 }));
        expect(empty.label).toBe('Колонка пустая во всех строках');
        expect(empty.hint).toBeTruthy();
    });

    it('заполненность строкой; неизвестна — null', () => {
        expect(columnFilledText(row({ filledRows: 1200 }))).toBe(
            `заполнено строк: ${(1200).toLocaleString('ru-RU')}`,
        );
        expect(columnFilledText(row({ filledRows: null }))).toBeNull();
    });
});

describe('куда в Битриксе', () => {
    it('поле портала — «Компания → название» и ссылка на настройки поля', () => {
        expect(destinationView(DOMAIN, dest())).toEqual({
            text: 'Компания → Регион (ОП Ростов)',
            skipped: false,
            reason: null,
            url: `https://${DOMAIN}/crm/configs/fields/CRM_COMPANY/edit/UF_CRM_1791463469310/`,
        });
    });

    it('стандартное поле — без ссылки; поля нет — пропустим и почему', () => {
        expect(
            destinationView(DOMAIN, dest({ entity: 'contact', fieldTitle: 'Телефон', fieldName: null })),
        ).toMatchObject({ text: 'Контакт → Телефон', url: null, skipped: false });
        expect(
            destinationView(DOMAIN, dest({ outcome: 'no_field', problem: 'wrong_type', fieldName: null })),
        ).toMatchObject({ skipped: true, reason: 'поле на портале другого типа', url: null });
    });

    it('ссылка на настройки поля — в раздел своей сущности', () => {
        expect(fieldSettingsUrl(DOMAIN, 'company', 'UF_CRM_X')).toBe(
            `https://${DOMAIN}/crm/configs/fields/CRM_COMPANY/edit/UF_CRM_X/`,
        );
        expect(fieldSettingsUrl(DOMAIN, 'contact', 'UF_CRM_X')).toBe(
            `https://${DOMAIN}/crm/configs/fields/CRM_CONTACT/edit/UF_CRM_X/`,
        );
        expect(fieldSettingsUrl(DOMAIN, 'requisite', 'UF_CRM_X')).toBeNull();
    });
});
