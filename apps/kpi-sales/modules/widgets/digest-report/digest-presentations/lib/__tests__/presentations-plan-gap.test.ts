import { describe, expect, it } from 'vitest';
import {
    summarizePresentations,
    type DigestPresentation,
} from '@/modules/entities/digest';
import {
    READY_PLANS_GAP_TEXT,
    type EnabledPlanIndicator,
} from '@/modules/feature/plans';
import { buildPresTiles } from '../presentations-tiles.util';
import { buildPresEmployeeRows, totalPresRow } from '../presentations-view.util';

/*
 * Презентации дня при планах по дням: готовый план дня не пришёл
 * (дозапрос упал) — плитка «План руководителя на день» пишет «планы не
 * загрузились», а не «цель «Презентации» не задана»; итог без суммы.
 */

const pres = (overrides: Partial<DigestPresentation>): DigestPresentation =>
    ({
        dealId: 1,
        dayStatus: 'held',
        assignedId: 7,
        plannedAtStart: true,
        spontaneous: false,
        company: { id: 1, title: 'A' },
        complectName: null,
        sum: 0,
        ...overrides,
    }) as DigestPresentation;

const indicator = {
    code: 'presentations_done',
    unit: 'count',
    factSource: 'kpi',
    factKey: 'presentation_done',
    defaultName: 'Презентации',
    displayName: 'Презентации',
    periodType: 'month',
} as EnabledPlanIndicator;

const DATE = '2026-12-16';
const items = [pres({ assignedId: 7 }), pres({ dealId: 2, assignedId: 8 })];

const rowsOf = (
    plansByDay: Record<number, Record<string, number | null>>,
    status: Record<number, 'loading' | 'failed'>,
) =>
    buildPresEmployeeRows(
        items,
        [7, 8],
        id => `#${id}`,
        indicator,
        {},
        DATE,
        plansByDay,
        status,
    );

const SUMMARY = summarizePresentations(items);

describe('план руководителя на день не пришёл', () => {
    it('у строки planGap, у итога — нет суммы и та же причина', () => {
        const rows = rowsOf({ 7: { presentations_done: 3 } }, { 8: 'failed' });
        expect(rows.find(row => row.userId === 7)?.planGap).toBeUndefined();
        expect(rows.find(row => row.userId === 8)).toMatchObject({
            managerPlan: null,
            planGap: 'failed',
        });
        expect(totalPresRow(rows)).toEqual({
            managerPlan: null,
            planExecution: null,
            planGap: 'failed',
        });
    });

    it('плитка: «планы не загрузились», не «цель не задана»', () => {
        const [tile] = buildPresTiles(SUMMARY, null, null, 'failed');
        expect(tile?.value).toBe('—');
        expect(tile?.sub).toBe(READY_PLANS_GAP_TEXT.failed.label);
    });

    it('без причины — как раньше: цель не задана', () => {
        const [tile] = buildPresTiles(SUMMARY, null, null);
        expect(tile?.sub).toBe('цель «Презентации» не задана');
    });

    it('все планы пришли — итог суммой, причины нет', () => {
        const rows = rowsOf(
            { 7: { presentations_done: 3 }, 8: { presentations_done: 1 } },
            {},
        );
        const total = totalPresRow(rows);
        expect(total.managerPlan).toBe(4);
        expect(total.planGap).toBeUndefined();
    });
});

describe('сотрудник без презентаций, чей план дня не пришёл', () => {
    /** 7 — с презентацией и планом, 9 — без презентаций. */
    const rowsWith = (
        plansByDay: Record<number, Record<string, number | null>>,
        status: Record<number, 'loading' | 'failed'>,
    ) =>
        buildPresEmployeeRows(
            [pres({ assignedId: 7 })],
            [7, 9],
            id => `#${id}`,
            indicator,
            {},
            DATE,
            plansByDay,
            status,
        );

    it('строка остаётся с причиной; итог без суммы, плитка — «не загрузились»', () => {
        const rows = rowsWith({ 7: { presentations_done: 3 } }, { 9: 'failed' });
        expect(rows.map(row => row.userId)).toEqual([7, 9]);
        expect(rows.find(row => row.userId === 9)).toMatchObject({
            managerPlan: null,
            planExecution: null,
            planGap: 'failed',
        });
        const total = totalPresRow(rows);
        expect(total).toEqual({
            managerPlan: null,
            planExecution: null,
            planGap: 'failed',
        });
        const [tile] = buildPresTiles(
            summarizePresentations([pres({ assignedId: 7 })]),
            total.managerPlan,
            total.planExecution,
            total.planGap,
        );
        expect(tile?.value).toBe('—');
        expect(tile?.sub).toBe(READY_PLANS_GAP_TEXT.failed.label);
    });

    it('план только у пропавшего — не «цель не задана»', () => {
        const rows = rowsWith({ 7: { presentations_done: null } }, { 9: 'failed' });
        const total = totalPresRow(rows);
        const [tile] = buildPresTiles(
            SUMMARY,
            total.managerPlan,
            total.planExecution,
            total.planGap,
        );
        expect(tile?.sub).toBe(READY_PLANS_GAP_TEXT.failed.label);
    });

    it('ещё грузится — строка тоже есть, итог «загружаем»', () => {
        const rows = rowsWith({ 7: { presentations_done: 3 } }, { 9: 'loading' });
        expect(rows.map(row => row.userId)).toEqual([7, 9]);
        expect(totalPresRow(rows).planGap).toBe('loading');
    });

    it('план пришёл и не задан, презентаций нет — строки нет, как раньше', () => {
        const rows = rowsWith(
            { 7: { presentations_done: 3 }, 9: { presentations_done: null } },
            {},
        );
        expect(rows.map(row => row.userId)).toEqual([7]);
        expect(totalPresRow(rows)).toEqual({
            managerPlan: 3,
            planExecution: 1 / 3,
        });
    });
});
