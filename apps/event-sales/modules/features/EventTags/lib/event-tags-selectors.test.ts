import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import {
    selectReportEventTypesKey,
    selectReportTags,
} from './event-tags-selectors';

const CATALOG = JSON.stringify([
    {
        code: 'law_forum',
        title: 'Юрфорум',
        types: ['presentation'],
        prefill: { entity: 'company', field: 'UF_CRM_LAW' },
    },
    { code: 'vip', title: 'VIP', types: [] },
]);

const makeState = (over: {
    eventType?: string | null;
    presentationDone?: boolean;
    menuType?: string;
    eventTags?: { eventKey: string | null; overrides: Record<string, boolean> };
}): RootState =>
    ({
        eventTask: {
            current:
                over.eventType === null
                    ? null
                    : { id: 7, eventType: over.eventType ?? 'presentation' },
        },
        eventPresentation: {
            isPresentationDone: over.presentationDone ?? false,
            isUnplannedPresentation: false,
        },
        eventItemMenu: { type: over.menuType ?? 'result' },
        eventTags: over.eventTags ?? { eventKey: null, overrides: {} },
        app: {
            config: { eventTags: CATALOG },
            bitrix: { company: { ID: '5', UF_CRM_LAW: '1' }, deal: null, lead: null },
        },
    }) as unknown as RootState;

describe('selectReportEventTypesKey', () => {
    it('проведённая презентация — тип «презентация»', () => {
        expect(selectReportEventTypesKey(makeState({ presentationDone: true }))).toBe(
            'presentation',
        );
    });

    it('презентация без отметки «проведена» при результате — звонок', () => {
        expect(selectReportEventTypesKey(makeState({}))).toBe('warm');
    });

    it('спонтанная презентация на звонке — оба типа', () => {
        expect(
            selectReportEventTypesKey(
                makeState({ eventType: 'warm', presentationDone: true }),
            ),
        ).toBe('warm,presentation');
    });

    it('сервисный сигнал — звонок; дела нет — пусто', () => {
        expect(selectReportEventTypesKey(makeState({ eventType: 'ss' }))).toBe(
            'warm',
        );
        expect(selectReportEventTypesKey(makeState({ eventType: null }))).toBe('');
    });
    it('старые синонимы и неизвестный код — как нормализация бэка', () => {
        const key = (eventType: string) =>
            selectReportEventTypesKey(makeState({ eventType }));
        expect(key('cold')).toBe('xo');
        expect(key('in_progress')).toBe('hot');
        expect(key('money_await')).toBe('moneyAwait');
        expect(key('event')).toBe('warm');
        expect(key('xoRequest')).toBe('xoRequest');
        expect(key('nonsense')).toBe('warm');
    });
});

describe('selectReportTags', () => {
    it('презентация: «Юрфорум» по компании', () => {
        expect(selectReportTags(makeState({ presentationDone: true }))).toEqual([
            'law_forum',
        ]);
    });

    it('отметки этой формы действуют, чужой — нет', () => {
        const overrides = { law_forum: false, vip: true };
        expect(
            selectReportTags(
                makeState({
                    presentationDone: true,
                    eventTags: { eventKey: '7:5::', overrides },
                }),
            ),
        ).toEqual(['vip']);
        expect(
            selectReportTags(
                makeState({
                    presentationDone: true,
                    eventTags: { eventKey: '8:5::', overrides },
                }),
            ),
        ).toEqual(['law_forum']);
    });
});
