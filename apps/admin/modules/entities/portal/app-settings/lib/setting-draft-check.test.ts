import { describe, expect, it } from 'vitest';
import { EVENT_TAG_ERROR } from '../consts/event-tags.const';
import type { PortalAppSettingDescriptor } from '../model';
import { appendRowKey, removeRowKey, syncRowKeys } from './row-keys';
import { settingDraftError, settingDraftProblems } from './setting-draft-check';

const descriptor = (patch: Partial<PortalAppSettingDescriptor>): PortalAppSettingDescriptor =>
    ({
        code: 'x',
        name: 'X',
        description: '',
        type: 'string',
        default: '',
        stored: false,
        value: null,
        group: 'g',
        ...patch,
    }) as unknown as PortalAppSettingDescriptor;

const tags = descriptor({ code: 'event_tags', name: 'Признаки событий (JSON)', editor: 'event-tags' });
const labels = descriptor({ code: 'report_view_labels', name: 'Названия', editor: 'json' });

describe('setting-draft-check: что не даёт сохранить', () => {
    it('битый JSON у настройки с редактором — ошибка; пусто, сброс и годное — нет', () => {
        expect(settingDraftError(labels, '{')).toMatch(/^Ошибка в JSON/);
        expect(settingDraftError(labels, '{"a":1}')).toBeNull();
        expect(settingDraftError(labels, null)).toBeNull();
        expect(settingDraftError(labels, undefined)).toBeNull();
    });

    it('настройка без редактора не проверяется', () => {
        expect(settingDraftError(descriptor({}), '{')).toBeNull();
    });

    it('строка признака с ошибкой — номер строки и причина', () => {
        const value = JSON.stringify([
            { code: 'a', title: 'A', types: [] },
            { code: '', title: '', types: [] },
        ]);
        expect(settingDraftError(tags, value)).toBe(`Признак №2: ${EVENT_TAG_ERROR.titleEmpty}`);
    });

    it('годный каталог и не-массив', () => {
        expect(settingDraftError(tags, '[{"code":"law_forum","title":"Юр форум","types":[]}]')).toBeNull();
        expect(settingDraftError(tags, '{"code":"a"}')).not.toBeNull();
    });

    it('проблемы — только по изменённым ключам черновика', () => {
        expect(settingDraftProblems([tags, labels], { report_view_labels: '{' })).toEqual([
            { code: 'report_view_labels', name: 'Названия', message: expect.stringMatching(/^Ошибка в JSON/) },
        ]);
        expect(settingDraftProblems([tags, labels], {})).toEqual([]);
    });
});

describe('row-keys: стабильные ключи строк', () => {
    it('совпадает число строк — те же ключи; иначе новые', () => {
        const keys = syncRowKeys([], 2);
        expect(keys).toHaveLength(2);
        expect(syncRowKeys(keys, 2)).toEqual(keys);
        const fresh = syncRowKeys(keys, 3);
        expect(fresh).toHaveLength(3);
        expect(fresh).not.toContain(keys[0]);
    });

    it('добавление и удаление сохраняют ключи остальных строк', () => {
        const keys = syncRowKeys([], 3);
        const added = appendRowKey(keys);
        expect(added.slice(0, 3)).toEqual(keys);
        expect(new Set(added).size).toBe(4);
        expect(removeRowKey(keys, 1)).toEqual([keys[0], keys[2]]);
    });
});
