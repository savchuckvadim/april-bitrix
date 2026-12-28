import { describe, expect, it } from 'vitest';
import type { PortalViewIndicator } from '@/modules/feature/portal-view';
import { defaultPortalViewSettings } from '@/modules/feature/portal-view/consts/portal-view.consts';
import {
    defaultColumnRows,
    eventColumnCodes,
    setDefaultColumnShown,
    showAllDefaultColumns,
} from '../report-settings-default-columns';
import { buildSaveBody, formFromView, isFormDirty } from '../report-settings-form';

/*
 * «Колонки по умолчанию»: полный набор хранится пустым (новый показатель
 * появится сам), последнюю колонку скрыть нельзя, в сохранение уходит только
 * изменённое.
 */

const indicator = (
    key: string,
    name: string,
    group: PortalViewIndicator['group'] = 'events',
): PortalViewIndicator => ({ key, name, group, factKey: null });

const INDICATORS = [
    indicator('ev:call_plan', 'Запланированный звонок'),
    indicator('ev:call_done', 'Состоявшийся звонок'),
    indicator('ev:sent_to_decision', 'На решение'),
    indicator('call:30', 'Больше 30 секунд', 'callings'),
    indicator('plan:calls', 'План звонков', 'plans'),
];
const CATALOG = { badges: [], indicators: INDICATORS };
const ALL = eventColumnCodes(INDICATORS);

const formWith = (defaultColumns: string[] = [], labels = {}) => ({
    defaultColumns,
    labels,
});

describe('колонки портала по умолчанию', () => {
    it('в списке — только колонки таблицы событий, в порядке отчёта', () => {
        expect(ALL).toEqual(['call_plan', 'call_done', 'sent_to_decision']);
    });

    it('набор пуст — показаны все; своё название показателя действует', () => {
        const rows = defaultColumnRows(
            INDICATORS,
            formWith([], { 'ev:call_done': 'Дозвон' }),
        );
        expect(rows.map(row => row.shown)).toEqual([true, true, true]);
        expect(rows[1]?.name).toBe('Дозвон');
        expect(rows.some(row => row.locked)).toBe(false);
    });

    it('скрыли одну — остальные перечислены; вернули — снова «все», списка нет', () => {
        const hidden = setDefaultColumnShown(formWith(), ALL, 'call_plan', false);
        expect(hidden.defaultColumns).toEqual(['call_done', 'sent_to_decision']);
        const back = setDefaultColumnShown(hidden, ALL, 'call_plan', true);
        expect(back.defaultColumns).toEqual([]);
    });

    it('последнюю видимую скрыть нельзя', () => {
        const form = formWith(['call_done']);
        expect(defaultColumnRows(INDICATORS, form)[1]?.locked).toBe(true);
        expect(setDefaultColumnShown(form, ALL, 'call_done', false)).toBe(form);
    });

    it('выключенный сейчас показатель из набора не теряется', () => {
        const form = formWith(['call_done', 'due_total']);
        expect(
            setDefaultColumnShown(form, ALL, 'call_plan', true).defaultColumns,
        ).toEqual(['call_done', 'due_total', 'call_plan']);
        // Видимая колонка одна — выключенный показатель её не заменяет.
        expect(setDefaultColumnShown(form, ALL, 'call_done', false)).toBe(form);
    });

    it('«Показать все» — пустой набор', () => {
        expect(showAllDefaultColumns(formWith(['call_done'])).defaultColumns).toEqual(
            [],
        );
    });

    it('в сохранение уходит только изменённый набор', () => {
        const view = { ...defaultPortalViewSettings(), defaultColumns: ['call_done'] };
        const form = formFromView(view);
        expect(isFormDirty(view, form, CATALOG)).toBe(false);
        expect(
            buildSaveBody(
                view,
                setDefaultColumnShown(form, ALL, 'call_plan', true),
                CATALOG,
            ),
        ).toEqual({ defaultColumns: ['call_done', 'call_plan'] });
        expect(buildSaveBody(view, showAllDefaultColumns(form), CATALOG)).toEqual({
            defaultColumns: [],
        });
    });
});
