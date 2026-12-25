import { describe, expect, it } from 'vitest';
import { journalAskStep, type JournalAskInput, type LoadedJournalState } from './journal-ask.util';

/** Спрашивать ли журнал счетов на входе на экран: один раз по сделке, только счета этой сделки. */

const OLD_ITEMS = ['счёт сделки 7'];
const NEW_ITEMS = ['счёт сделки 8'];

const input = (patch: Partial<JournalAskInput<string>> = {}): JournalAskInput<string> => ({
    enabled: true,
    number: 'Г2-7',
    domain: 'd',
    dealId: 7,
    askedKey: null,
    ...patch,
});

const loaded = (dealId: number | null, items = OLD_ITEMS, status: LoadedJournalState<string>['status'] = 'ready') => ({
    status,
    items,
    scope: dealId === null ? null : { domain: 'd', dealId },
});

describe('journalAskStep', () => {
    it('своего журнала у экрана нет: запросить', () => {
        expect(journalAskStep(input())).toEqual({ key: 'd:7', items: null });
    });

    it('экран выключил вопрос, номера нет или нет сделки — ничего', () => {
        expect(journalAskStep(input({ enabled: false }))).toBeNull();
        expect(journalAskStep(input({ number: null }))).toBeNull();
        expect(journalAskStep(input({ dealId: null }))).toBeNull();
        expect(journalAskStep(input({ domain: null }))).toBeNull();
    });

    it('по этой сделке уже спросили — второй раз нет', () => {
        expect(journalAskStep(input({ askedKey: 'd:7' }))).toBeNull();
        expect(journalAskStep(input({ askedKey: 'd:7', loaded: loaded(7) }))).toBeNull();
    });

    it('журнал экрана этой сделки загружен — его счета', () => {
        expect(journalAskStep(input({ loaded: loaded(7) }))).toEqual({ key: 'd:7', items: OLD_ITEMS });
    });

    it('журнал экрана грузится или упал — ждать, вход не отработан', () => {
        expect(journalAskStep(input({ loaded: loaded(null, [], 'loading') }))).toBeNull();
        expect(journalAskStep(input({ loaded: loaded(null, [], 'error') }))).toBeNull();
    });

    it('сделку сменили: прежний список со статусом ready не применяется, ждём счета новой', () => {
        const afterSwitch = input({ dealId: 8, askedKey: 'd:7' });
        expect(journalAskStep({ ...afterSwitch, loaded: loaded(7) })).toBeNull();
        expect(journalAskStep({ ...afterSwitch, loaded: loaded(8, NEW_ITEMS) })).toEqual({ key: 'd:8', items: NEW_ITEMS });
    });

    it('сделку сменили до ответа журнала прежней: ключ не ставится, счета новой применятся', () => {
        expect(journalAskStep(input({ dealId: 8, loaded: loaded(7) }))).toBeNull();
        expect(journalAskStep(input({ dealId: 8, loaded: loaded(8, NEW_ITEMS) }))).toEqual({ key: 'd:8', items: NEW_ITEMS });
    });

    it('без своего журнала смена сделки — новый запрос', () => {
        expect(journalAskStep(input({ dealId: 8, askedKey: 'd:7' }))).toEqual({ key: 'd:8', items: null });
    });
});
