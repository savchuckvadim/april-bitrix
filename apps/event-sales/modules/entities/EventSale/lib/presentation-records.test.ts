import { describe, expect, it, vi } from 'vitest';

// Пакет Битрикса целиком тянет SDK фрейма — берём только разбор страницы.
vi.mock('@workspace/bitrix', async () =>
    vi.importActual('@workspace/bitrix/src/domain/list-item/lib/list-item-page.util'),
);
import type { PBXFieldItem } from '@workspace/pbx';
import type { HistoryListRef } from '@/modules/entities/EVHistory/lib/history-list';
import {
    buildPresentationHistoryParams,
    parsePresentationRecords,
    presentationHistoryBinding,
} from './presentation-records';

const item = (bitrixId: number, code: string): PBXFieldItem =>
    ({ bitrixId, code, name: code, title: code }) as unknown as PBXFieldItem;

/** «ОП История» портала: id полей и пунктов — из слепка. */
const REF: HistoryListRef = {
    iblockId: 42,
    properties: {
        eventDate: { key: 'PROPERTY_100', items: [] },
        crm: { key: 'PROPERTY_104', items: [] },
        eventType: {
            key: 'PROPERTY_105',
            items: [item(11, 'xo'), item(13, 'presentation')],
        },
        eventAction: {
            key: 'PROPERTY_106',
            items: [item(20, 'plan'), item(21, 'done')],
        },
        tags: { key: 'PROPERTY_108', items: [] },
    },
};

describe('команда чтения проведённых презентаций', () => {
    it('по компании: точный фильтр по привязке, типу и действию, одна страница', () => {
        expect(buildPresentationHistoryParams(REF, 'CO_700')).toEqual({
            IBLOCK_ID: '42',
            select: ['ID', 'PROPERTY_100', 'PROPERTY_104', 'PROPERTY_108'],
            filter: {
                '=PROPERTY_104': 'CO_700',
                '=PROPERTY_105': 13,
                '=PROPERTY_106': 21,
            },
            ELEMENT_ORDER: { ID: 'DESC' },
            start: 0,
        });
    });

    it('без компании — по сделке встройки; ни того ни другого — не читаем', () => {
        expect(presentationHistoryBinding({ companyId: 700, dealId: 50 })).toBe(
            'CO_700',
        );
        expect(presentationHistoryBinding({ companyId: null, dealId: 50 })).toBe(
            'D_50',
        );
        expect(
            presentationHistoryBinding({ companyId: null, dealId: null }),
        ).toBeNull();
    });

    it('списка, поля признаков или пункта «состоялся» нет — команды нет', () => {
        expect(buildPresentationHistoryParams(null, 'CO_700')).toBeNull();
        expect(buildPresentationHistoryParams(REF, null)).toBeNull();
        const noTags: HistoryListRef = {
            ...REF,
            properties: { ...REF.properties, tags: undefined },
        };
        expect(buildPresentationHistoryParams(noTags, 'CO_700')).toBeNull();
        const noDone: HistoryListRef = {
            ...REF,
            properties: {
                ...REF.properties,
                eventAction: { key: 'PROPERTY_106', items: [item(20, 'plan')] },
            },
        };
        expect(buildPresentationHistoryParams(noDone, 'CO_700')).toBeNull();
    });
});

describe('ответ команды', () => {
    it('записи — привязки и признаки', () => {
        expect(
            parsePresentationRecords(
                [
                    {
                        ID: '9',
                        PROPERTY_104: { '1': 'CO_700', '2': 'd_77' },
                        PROPERTY_108: { '3': 'law_forum' },
                    },
                ],
                REF,
            ),
        ).toEqual([{ id: 9, bindings: ['CO_700', 'D_77'], tags: ['law_forum'] }]);
    });

    it('команда упала (ответа нет) — null, а не «пусто»', () => {
        expect(parsePresentationRecords(undefined, REF)).toBeNull();
        expect(parsePresentationRecords({ error: 'x' }, REF)).toBeNull();
        expect(parsePresentationRecords([], REF)).toEqual([]);
    });
});
