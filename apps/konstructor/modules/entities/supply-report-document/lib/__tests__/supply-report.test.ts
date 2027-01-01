import { describe, expect, it } from 'vitest';
import type { PBXField, Portal } from '../../../portal';
import type { SupplyFormItem } from '../../model/dto';
import { buildPbxEntityItems, buildPresentPbxEntityItems } from '../pbx-entity-items.util';
import { missingSupplyFields, selectItemToValue, visibleSupplyItems, withSelectDefaults } from '../supply-form.util';
import { buildSupplyRpaFilter, pickSupplyRpaId } from '../supply-rpa.util';
import { toTraitFields, type CrmContact } from '@workspace/crm-contacts';
import { toReportContact, toRpaContact } from '../supply-contacts.util';

const option = (code: string, name: string) => ({ id: 0, code, name, title: name });
const item = (code: string, over: Partial<SupplyFormItem> = {}): SupplyFormItem =>
    ({
        type: 'string',
        name: code,
        value: '',
        isRequired: false,
        code,
        group: 'supply',
        isActive: true,
        isDisable: false,
        order: 0,
        includes: ['org', 'org_state', 'ip', 'fiz'],
        supplies: ['internet', 'proxima'],
        contractType: ['service', 'lic', 'abon', 'key'],
        ...over,
    }) as SupplyFormItem;

const scope = { clientType: 'org', contractType: 'service', supplyType: 'internet' } as const;

describe('supply-form.util', () => {
    const items: SupplyFormItem[] = [
        item('sale_date', { type: 'date', isRequired: true, component: 'base_one', order: 0 }),
        item('is_contract_done', {
            type: 'select',
            isRequired: true,
            component: 'contract',
            order: 5,
            items: [option('yes', 'Да'), option('no', 'Нет')],
            value: null,
        }),
        // бэк отдаёт зависимые поля группы с isActive=false: открывает их ответ «Да»
        item('contract_number', { component: 'contract', order: 6, isActive: false }),
        item('current_contract', { type: 'file', component: 'contract', order: 7, value: null, isActive: false }),
        item('only_proxima', { supplies: ['proxima'], order: 8 }),
        item('hidden', { isActive: false, order: 9 }),
        item('situation_comments', { type: 'text', isRequired: true, order: 10 }),
    ];

    it('select без значения получает первый вариант; зависимые поля группы видны только при «Да»', () => {
        const withDefaults = withSelectDefaults(items);
        const trigger = withDefaults.find(entry => entry.code === 'is_contract_done')!;
        expect(trigger.value).toMatchObject({ code: 'yes' });
        const visible = visibleSupplyItems(withDefaults, scope).map(entry => entry.code);
        expect(visible).toEqual(['sale_date', 'is_contract_done', 'contract_number', 'current_contract', 'situation_comments']);

        const closed = withDefaults.map(entry =>
            entry.code === 'is_contract_done' ? { ...entry, value: selectItemToValue(option('no', 'Нет')) } : entry,
        );
        expect(visibleSupplyItems(closed, scope).map(entry => entry.code)).toEqual([
            'sale_date',
            'is_contract_done',
            'situation_comments',
        ]);
    });

    it('обязательные без значения — по подписям; файл считается заполненным по files или value', () => {
        const visible = visibleSupplyItems(withSelectDefaults(items), scope);
        expect(missingSupplyFields(visible, {})).toEqual(['sale_date', 'situation_comments']);
        const filled = visible.map(entry => (entry.code === 'sale_date' ? { ...entry, value: '2026-11-01' } : entry));
        expect(missingSupplyFields(filled, {})).toEqual(['situation_comments']);
    });
});

describe('buildPbxEntityItems', () => {
    const field = (code: string, bitrixId: string, type = 'string', items: Array<{ code: string; bitrixId: number; name: string }> = []) =>
        ({ code, bitrixId, type, id: 1, name: code, title: code, bitrixCamelId: '', entity_id: 1, parent_type: 'deal', items }) as unknown as PBXField;
    const fields = [
        field('supply_date', '100'),
        field('op_client_type', '200', 'enumeration', [{ code: 'commerc', bitrixId: 55, name: 'Коммерческие' }]),
    ];

    it('строка — из сущности, правка экрана сильнее; enumeration — выбранный вариант; нет поля — заглушка', () => {
        const items = buildPbxEntityItems({
            fields,
            entity: { UF_CRM_100: '2026-11-05T00:00:00+03:00', UF_CRM_200: 55 },
            codes: ['supply_date', 'op_client_type', 'absent'],
            overrides: { supply_date: '2026-11-06' },
            requiredCodes: ['supply_date'],
        });
        expect(items['supply_date']).toMatchObject({ current: '2026-11-06', isRequired: true, bitrixId: '100' });
        expect(items['op_client_type']!.current).toMatchObject({ code: 'commerc' });
        expect(items['absent']).toMatchObject({ current: null, field: { code: 'absent', bitrixId: '' } });
    });

    it('present — только поля, которые есть на портале', () => {
        const items = buildPresentPbxEntityItems({ fields, entity: {}, codes: ['supply_date', 'absent'] });
        expect(Object.keys(items)).toEqual(['supply_date']);
    });
});

describe('supply-rpa.util', () => {
    const portal = {
        rpas: [
            {
                code: 'supply',
                bitrixId: 7,
                bitrixfields: [{ code: 'rpa_crm_base_deal', bitrixId: '12' }],
            },
        ],
    } as unknown as Portal;

    it('фильтр по сделке и не закрытым стадиям; первая заявка — её id', () => {
        const query = buildSupplyRpaFilter(portal, 555, [
            { id: 1, typeId: 7, name: 'Новая', code: 'new', color: '', sort: 1 },
            { id: 2, typeId: 7, name: 'Успех', code: 'ok', color: '', sort: 2, isSuccess: true },
            { id: 3, typeId: 7, name: 'Провал', code: 'fail', color: '', sort: 3, isFail: true },
        ])!;
        expect(query.typeId).toBe(7);
        expect(query.filter).toEqual({ UF_RPA_7_12: 555, logic: 'and', 0: { '!=stageId': 2 }, 1: { '!=stageId': 3 } });
        expect(pickSupplyRpaId([{ id: '42' }, { id: 43 }])).toBe(43);
        expect(pickSupplyRpaId([])).toBeNull();
    });

    it('следующий период: заявка ищется ещё и по элементу смарта; поля в процессе нет — только по сделке', () => {
        const portalWith = (codes: string[]) =>
            ({
                rpas: [
                    {
                        code: 'supply',
                        bitrixId: 9,
                        bitrixfields: codes.map((code, index) => ({ code, bitrixId: String(12 + index) })),
                    },
                ],
            }) as unknown as Portal;
        const known = portalWith(['rpa_crm_base_deal', 'service_offer_smart']);
        expect(buildSupplyRpaFilter(known, 555, [], 77)?.filter).toEqual({ UF_RPA_9_12: 555, UF_RPA_9_13: 77 });
        expect(buildSupplyRpaFilter(known, 555, [])?.filter).toEqual({ UF_RPA_9_12: 555 });
        expect(buildSupplyRpaFilter(portalWith(['rpa_crm_base_deal']), 555, [], 77)?.filter).toEqual({ UF_RPA_9_12: 555 });
    });

    it('поле записано на портале полным именем: приставка остаётся одна', () => {
        const withFullName = {
            rpas: [
                {
                    code: 'supply',
                    bitrixId: 1,
                    bitrixfields: [{ code: 'rpa_crm_base_deal', bitrixId: 'UF_RPA_1_RPA_CRM_BASE_DEAL' }],
                },
            ],
        } as unknown as Portal;
        expect(buildSupplyRpaFilter(withFullName, 555, [])).toEqual({
            typeId: 1,
            filter: { UF_RPA_1_RPA_CRM_BASE_DEAL: 555 },
        });
    });
});

describe('supply-contacts.util', () => {
    const traitFields = toTraitFields([
        {
            bitrixCamelId: 'ORK_LPR',
            bitrixId: 'ORK_LPR',
            code: 'ork_is_lpr',
            entity_id: 1,
            id: 1,
            name: 'ОРК Принятие решений',
            parent_type: 'contact',
            title: 'ОРК Принятие решений',
            type: 'enumeration',
            items: [
                { bitrixId: 103, bitrixfield_id: 1, code: 'lpr', id: 1, name: 'ЛПР', title: 'ЛПР' },
                { bitrixId: 101, bitrixfield_id: 1, code: 'none', id: 2, name: 'Не решает', title: 'Не решает' },
            ],
        },
    ]);
    const contact: CrmContact = {
        id: 9,
        lastName: 'Петров',
        name: 'Иван',
        secondName: '',
        post: 'Бухгалтер',
        comments: 'звонить после обеда',
        phones: [
            { id: '1', value: '+7 900', type: 'WORK' },
            { id: '2', value: '', type: 'WORK' },
        ],
        emails: [{ id: '3', value: 'a@b.ru', type: 'WORK' }],
        traits: { ork_is_lpr: 'lpr' },
        origin: 'company',
    };

    it('контакт → отчёт: ФИО, должность, телефоны, комментарий и заданные признаки', () => {
        expect(toReportContact(contact, traitFields)).toEqual({
            contact: {
                NAME: 'Петров Иван',
                POST: 'Бухгалтер',
                COMMENTS: 'звонить после обеда',
                PHONE: [{ VALUE: '+7 900' }],
            },
            // форма, которую читает бэк: field.code/title и current.code/title
            fields: [
                {
                    field: { code: 'ork_is_lpr', title: 'ОРК Принятие решений' },
                    current: { code: 'lpr', title: 'ЛПР' },
                },
            ],
        });
    });

    it('признак не задан: в fields его нет', () => {
        expect(toReportContact({ ...contact, traits: { ork_is_lpr: '' } }, traitFields).fields).toEqual([]);
        expect(toReportContact(contact, []).fields).toEqual([]);
    });

    it('в заявку RPA уходит только ID строкой', () => {
        expect(toRpaContact(contact)).toEqual({ ID: '9' });
    });
});
