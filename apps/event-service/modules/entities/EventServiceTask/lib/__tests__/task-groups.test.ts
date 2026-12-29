import { describe, expect, it } from 'vitest';
import {
    getServiceSignalTaskGroupId,
    getServiceTaskGroupId,
} from '@workspace/pbx';
import { isSignalGroup, resolveTaskGroups } from '../task-groups';

const DOMAIN = 'example.com';
const KNOWN_CALLS = getServiceTaskGroupId(DOMAIN);
const KNOWN_SIGNALS = [getServiceSignalTaskGroupId(DOMAIN)];

describe('resolveTaskGroups', () => {
    it('бэк ответил: берём его группы, все группы сигналов', () => {
        expect(
            resolveTaskGroups(DOMAIN, { calls: 100, signals: [201, 202] }),
        ).toEqual({ calls: 100, signals: [201, 202] });
    });

    it('бэк не ответил: прежние номера', () => {
        expect(resolveTaskGroups(DOMAIN, null)).toEqual({
            calls: KNOWN_CALLS,
            signals: KNOWN_SIGNALS,
        });
    });

    it('на портале ничего не настроено: прежние номера', () => {
        expect(resolveTaskGroups(DOMAIN, { calls: null, signals: [] })).toEqual(
            { calls: KNOWN_CALLS, signals: KNOWN_SIGNALS },
        );
    });

    it('нет только группы звонков: сигналы остаются настроенными', () => {
        expect(
            resolveTaskGroups(DOMAIN, { calls: null, signals: [201] }),
        ).toEqual({ calls: KNOWN_CALLS, signals: [201] });
    });

    it('звонки настроены, сигналов на портале нет', () => {
        expect(resolveTaskGroups(DOMAIN, { calls: 100, signals: [] })).toEqual({
            calls: 100,
            signals: [],
        });
    });
});

describe('isSignalGroup', () => {
    it('сигнал — задача из любой группы сигналов, номер бывает строкой', () => {
        expect(isSignalGroup('202', [201, 202])).toBe(true);
        expect(isSignalGroup(201, [201, 202])).toBe(true);
        expect(isSignalGroup('100', [201, 202])).toBe(false);
        expect(isSignalGroup(0, [])).toBe(false);
    });
});
