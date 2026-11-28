import type { PBXField } from '@workspace/pbx/portal-types';
import type { CrmContact } from '../../model';

/** Поле слепка портала с перечислением значений. */
export const portalField = (
    code: string,
    bitrixId: string,
    items: Array<{ code: string; name: string; bitrixId: number }>,
    overrides: Partial<PBXField> = {},
): PBXField => ({
    bitrixCamelId: bitrixId,
    bitrixId,
    code,
    entity_id: 1,
    id: 1,
    name: `ОРК ${code}`,
    parent_type: 'contact',
    title: `Заголовок ${code}`,
    type: 'enumeration',
    items: items.map((item, index) => ({
        bitrixId: item.bitrixId,
        bitrixfield_id: 1,
        code: item.code,
        id: index + 1,
        name: item.name,
        title: `${item.name} (заголовок)`,
    })),
    ...overrides,
});

/** Три признака: ЛПР (шкала), «Да/Нет» и отношение к Гаранту. */
export const PORTAL_CONTACT_FIELDS: PBXField[] = [
    portalField('ork_contact_garant', 'ORK_GARANT', [
        { code: 'fan', name: 'Фанат Гаранта', bitrixId: 301 },
        { code: 'neutral', name: 'Нейтрален', bitrixId: 302 },
        { code: 'enemy', name: 'Противник Гаранта', bitrixId: 303 },
    ]),
    portalField('ork_is_lpr', 'ORK_LPR', [
        { code: 'none', name: 'Ничего не решает', bitrixId: 101 },
        { code: 'advice', name: 'Спросят совета', bitrixId: 102 },
        { code: 'lpr', name: 'ЛПР', bitrixId: 103 },
    ]),
    portalField('ork_is_most_user', 'ORK_MOST', [
        { code: 'most_yes', name: 'Да', bitrixId: 201 },
        { code: 'most_no', name: 'Нет', bitrixId: 202 },
    ]),
    // чужое поле портала: в признаки не попадает
    portalField('some_other_field', 'OTHER', [{ code: 'a', name: 'A', bitrixId: 1 }]),
    // строковое поле с кодом признака: выбирать нечего
    portalField('ork_needs', 'ORK_NEEDS', [], { type: 'string' }),
];

export const crmContact = (overrides: Partial<CrmContact> = {}): CrmContact => ({
    id: 1,
    lastName: 'Иванов',
    name: 'Иван',
    secondName: '',
    post: 'Директор',
    comments: '',
    phones: [{ id: '10', value: '+79000000001', type: 'MOBILE' }],
    emails: [],
    traits: {},
    origin: 'deal',
    ...overrides,
});
