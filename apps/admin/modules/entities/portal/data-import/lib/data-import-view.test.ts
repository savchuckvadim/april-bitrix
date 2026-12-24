import { describe, expect, it } from 'vitest';
import { DATA_IMPORT_ENTITY, type DataImportFieldRow } from '../model';
import {
    bitrixFieldUrl,
    buildInstallRequest,
    buildMappingRequest,
    candidateOptions,
    installConfirmText,
    pickLimitDescriptors,
    rowActions,
    rowsByEntity,
    shownField,
    statusView,
} from './data-import-view';

const DOMAIN = 'garantservisvoronezh.bitrix24.ru';

const OWN = {
    code: 'op_import_region',
    name: 'Регион',
    type: 'string',
    multiple: false,
    fieldName: 'UF_CRM_OP_IMPORT_REGION',
    onPortal: false,
    inPortalModel: false,
    installed: false,
};

const row = (over: Partial<DataImportFieldRow> = {}): DataImportFieldRow => ({
    column: 'region',
    label: 'Регион',
    kind: 'string',
    status: 'missing',
    problem: null,
    canInstall: true,
    ownField: OWN,
    mapping: null,
    candidates: [],
    ...over,
});

const mapping = (exists: boolean) => ({
    fieldName: 'UF_CRM_1791463469310',
    title: exists ? 'Регион (ОП Ростов)' : null,
    type: exists ? 'string' : null,
    multiple: false,
    exists,
    compatible: exists,
});

describe('statusView', () => {
    it('статусы — подписи по-русски и цвета', () => {
        expect(statusView('our_installed')).toMatchObject({
            label: 'Стоит наше поле',
            tone: 'success',
        });
        expect(statusView('mapped')).toMatchObject({ label: 'Сопоставлено' });
        expect(statusView('missing')).toMatchObject({
            label: 'Нет поля',
            tone: 'warning',
        });
        expect(statusView('mapped_broken')).toMatchObject({
            label: 'Сопоставление сломано',
            tone: 'destructive',
        });
    });

    it('незнакомый статус — нейтральная русская подпись, не код', () => {
        expect(statusView('weird')).toMatchObject({
            label: 'Неизвестное состояние',
            tone: 'neutral',
        });
    });
});

describe('bitrixFieldUrl', () => {
    it('поле компании — в настройках полей компании CRM портала', () => {
        expect(
            bitrixFieldUrl(
                DOMAIN,
                'UF_CRM_1791463469310',
                DATA_IMPORT_ENTITY.company,
            ),
        ).toBe(
            'https://garantservisvoronezh.bitrix24.ru/crm/configs/fields/CRM_COMPANY/edit/UF_CRM_1791463469310/',
        );
    });

    it('поле контакта — в настройках полей контакта CRM портала', () => {
        expect(
            bitrixFieldUrl(DOMAIN, 'UF_CRM_CONTACT_A', DATA_IMPORT_ENTITY.contact),
        ).toBe(
            `https://${DOMAIN}/crm/configs/fields/CRM_CONTACT/edit/UF_CRM_CONTACT_A/`,
        );
    });

    it('протокол и слэш в домене не ломают ссылку', () => {
        expect(
            bitrixFieldUrl(
                `https://${DOMAIN}/`,
                'UF_CRM_A',
                DATA_IMPORT_ENTITY.company,
            ),
        ).toBe(`https://${DOMAIN}/crm/configs/fields/CRM_COMPANY/edit/UF_CRM_A/`);
    });
});

describe('rowsByEntity — разделы «Компания» и «Контакт»', () => {
    it('строка без entity — компания (бэк старой версии); порядок сохраняется', () => {
        const first = row({ label: 'Первая' });
        const contact = row({
            label: 'Контакт',
            entity: DATA_IMPORT_ENTITY.contact,
        });
        const second = row({
            label: 'Вторая',
            entity: DATA_IMPORT_ENTITY.company,
        });
        const another = row({
            label: 'Ещё контакт',
            entity: DATA_IMPORT_ENTITY.contact,
        });

        const grouped = rowsByEntity([first, contact, second, another]);

        expect(grouped.company).toEqual([first, second]);
        expect(grouped.contact).toEqual([contact, another]);
    });

    it('без строк контакта раздел контакта пуст; пустой список — оба пусты', () => {
        expect(rowsByEntity([row()]).contact).toEqual([]);
        expect(rowsByEntity([])).toEqual({ company: [], contact: [] });
    });
});

describe('shownField', () => {
    it('сопоставление главнее нашего поля', () => {
        expect(
            shownField(
                row({
                    mapping: mapping(true),
                    ownField: { ...OWN, onPortal: true },
                }),
            ),
        ).toEqual({
            fieldName: 'UF_CRM_1791463469310',
            title: 'Регион (ОП Ростов)',
            own: false,
            onPortal: true,
        });
    });

    it('сломанное сопоставление: поле удалено — без ссылки', () => {
        expect(shownField(row({ mapping: mapping(false) }))).toMatchObject({
            onPortal: false,
            title: null,
        });
    });

    it('наше поле — только если стоит на портале', () => {
        expect(shownField(row())).toBeNull();
        expect(
            shownField(row({ ownField: { ...OWN, onPortal: true } })),
        ).toMatchObject({ own: true, fieldName: 'UF_CRM_OP_IMPORT_REGION' });
    });
});

describe('rowActions — что можно сделать в строке', () => {
    it('сопоставить — только если есть подходящие поля', () => {
        expect(rowActions(row()).map).toBe(false);
        expect(
            rowActions(
                row({ candidates: [{ fieldName: 'UF_CRM_A', title: 'A' }] }),
            ).map,
        ).toBe(true);
    });

    it('убрать — только при сопоставлении; установить — по признаку сервера', () => {
        expect(rowActions(row()).unmap).toBe(false);
        expect(rowActions(row({ mapping: mapping(false) })).unmap).toBe(true);
        expect(rowActions(row()).install).toBe(true);
        expect(rowActions(row({ canInstall: false })).install).toBe(false);
        expect(rowActions(row({ ownField: null })).install).toBe(false);
    });

    it('пока идёт запрос — всё недоступно', () => {
        expect(
            rowActions(
                row({
                    mapping: mapping(true),
                    candidates: [{ fieldName: 'UF_CRM_A', title: 'A' }],
                }),
                true,
            ),
        ).toEqual({ map: false, unmap: false, install: false });
    });
});

describe('сборка запросов', () => {
    it('сопоставление: имя поля без пробелов; пусто — null (убрать)', () => {
        expect(buildMappingRequest(DOMAIN, 'region', ' UF_CRM_1 ')).toEqual({
            domain: DOMAIN,
            column: 'region',
            fieldName: 'UF_CRM_1',
        });
        expect(buildMappingRequest(DOMAIN, 'region', null).fieldName).toBeNull();
        expect(buildMappingRequest(DOMAIN, 'region', '  ').fieldName).toBeNull();
    });

    it('установка: портал и колонка', () => {
        expect(buildInstallRequest(DOMAIN, 'amount')).toEqual({
            domain: DOMAIN,
            column: 'amount',
        });
    });

    it('подтверждение установки называет портал, раздел и поле', () => {
        expect(installConfirmText(DOMAIN, row())).toBe(
            `На портал ${DOMAIN} будет добавлено поле компании «Регион».`,
        );
        expect(
            installConfirmText(
                DOMAIN,
                row({ entity: DATA_IMPORT_ENTITY.contact }),
            ),
        ).toBe(`На портал ${DOMAIN} будет добавлено поле контакта «Регион».`);
    });

    it('подтверждение без нашего поля берёт название колонки', () => {
        expect(
            installConfirmText(
                DOMAIN,
                row({
                    label: 'Конкурент',
                    ownField: null,
                    entity: DATA_IMPORT_ENTITY.contact,
                }),
            ),
        ).toBe(`На портал ${DOMAIN} будет добавлено поле контакта «Конкурент».`);
    });

    it('варианты выбора: название, код подсказкой и для поиска', () => {
        expect(
            candidateOptions(
                row({ candidates: [{ fieldName: 'UF_CRM_A', title: 'Арбуз' }] }),
            ),
        ).toEqual([
            {
                value: 'UF_CRM_A',
                label: 'Арбуз',
                hint: 'UF_CRM_A',
                keywords: ['UF_CRM_A'],
            },
        ]);
    });
});

describe('pickLimitDescriptors', () => {
    it('лимиты загрузки в порядке показа, прочие настройки отброшены', () => {
        const settings = [
            { code: 'data_import_max_rows' },
            { code: 'report_view_tabs_hidden' },
            { code: 'data_import_batch_size' },
        ];
        expect(pickLimitDescriptors(settings).map(item => item.code)).toEqual([
            'data_import_batch_size',
            'data_import_max_rows',
        ]);
        expect(pickLimitDescriptors(undefined)).toEqual([]);
    });
});
