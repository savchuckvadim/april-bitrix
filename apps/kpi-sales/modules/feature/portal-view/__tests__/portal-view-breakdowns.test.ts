import { describe, expect, it } from 'vitest';
import { normalizePortalViewResponse } from '../lib/portal-view-normalize';

/*
 * «Просрочено (задачи)» и подколонки в ответе portal-view: старый бэк полей
 * не знает — выключено и пусто; мусор отбрасывается, годное проходит.
 */

describe('нормализация подколонок и «Просрочено (задачи)»', () => {
    it('старый бэк без полей — выключено и пусто', () => {
        const result = normalizePortalViewResponse({ view: {}, options: {} });
        expect(result.view.tasksOverdueEnabled).toBe(false);
        expect(result.view.tagColumns).toEqual([]);
        expect(result.view.clientTypeSplit).toEqual([]);
        expect(result.options.tags).toEqual([]);
        expect(result.options.breakdownBases).toEqual([]);
    });

    it('ответа нет совсем — справочники пустые', () => {
        const result = normalizePortalViewResponse(null);
        expect(result.options.tags).toEqual([]);
        expect(result.options.breakdownBases).toEqual([]);
        expect(result.view.tagColumns).toEqual([]);
    });

    it('флаг — только настоящий boolean', () => {
        const on = normalizePortalViewResponse({ view: { tasksOverdueEnabled: true } });
        const junk = normalizePortalViewResponse({ view: { tasksOverdueEnabled: 'yes' } });
        expect(on.view.tasksOverdueEnabled).toBe(true);
        expect(junk.view.tasksOverdueEnabled).toBe(false);
    });

    it('подколонки признаков: без признака и без показателей — отброшены, повторы показателей схлопнуты', () => {
        const result = normalizePortalViewResponse({
            view: {
                tagColumns: [
                    { tag: 'taken_to_work', indicators: ['call_done', 'call_done', 5, ''] },
                    { tag: 'law_forum', indicators: [] },
                    { indicators: ['presentation_done'] },
                    'junk',
                ],
            },
        });
        expect(result.view.tagColumns).toEqual([
            { tag: 'taken_to_work', indicators: ['call_done'] },
        ]);
    });

    it('разрез по типу клиента: строки без повторов', () => {
        const result = normalizePortalViewResponse({
            view: {
                clientTypeSplit: ['call_done', 'call_done__tag__taken_to_work', 'call_done', 7, ''],
            },
        });
        expect(result.view.clientTypeSplit).toEqual(['call_done', 'call_done__tag__taken_to_work']);
    });

    it('справочники: признаки с кодом и названием без повторов, базы — строки', () => {
        const result = normalizePortalViewResponse({
            options: {
                tags: [
                    { code: 'taken_to_work', title: 'Взят в работу' },
                    { code: 'taken_to_work', title: 'Повтор' },
                    { code: 'law_forum' },
                    { title: 'Без кода' },
                    { code: 'law_forum', title: 'Юрфорум' },
                ],
                breakdownBases: ['call_done', 'presentation_done', 3, null],
            },
        });
        expect(result.options.tags).toEqual([
            { code: 'taken_to_work', title: 'Взят в работу' },
            { code: 'law_forum', title: 'Юрфорум' },
        ]);
        expect(result.options.breakdownBases).toEqual(['call_done', 'presentation_done']);
    });
});
