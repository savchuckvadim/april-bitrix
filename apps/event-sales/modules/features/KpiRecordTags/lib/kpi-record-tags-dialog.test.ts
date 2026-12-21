import { describe, expect, it } from 'vitest';
import { kpiTagsDialogState } from './kpi-record-tags-dialog';
import { toKpiTagsErrorView } from './kpi-record-tags-errors';
import type { KpiRecordTagsOptions } from './kpi-record-tags.types';

const view = (over: Partial<KpiRecordTagsOptions> = {}): KpiRecordTagsOptions => ({
    editable: true,
    reason: null,
    role: 'head',
    editableUntil: null,
    kpiElementId: 900,
    historyElementId: 901,
    isSaleFinal: false,
    saleSourceRequired: false,
    options: [{ code: 'vip', title: 'VIP', checked: false, group: null }],
    autoTags: [],
    keptTags: [],
    ...over,
});

const base = {
    phase: 'ready' as const,
    checked: ['vip'],
    expected: [] as string[],
    result: null,
    isImpersonation: false,
};

describe('окно «Изменить признаки»', () => {
    it('изменили отметки — сохранить можно; роль — подписью', () => {
        const ui = kpiTagsDialogState({ ...base, view: view() });
        expect(ui.canSave).toBe(true);
        expect(ui.meta).toBe('Вы правите как руководитель сотрудника.');
    });

    it('ничего не меняли — сохранять нечего', () => {
        expect(
            kpiTagsDialogState({ ...base, view: view(), checked: [] }).canSave,
        ).toBe(false);
    });

    it('«Работать как» — кнопка выключена с пояснением, отметки не трогаются', () => {
        const ui = kpiTagsDialogState({
            ...base,
            view: view(),
            isImpersonation: true,
        });
        expect(ui.canSave).toBe(false);
        expect(ui.readOnly).toBe(true);
        expect(ui.saveHint).toMatch(/Работать как/);
    });

    it('частичная запись — повтор тем же запросом, отметки заморожены', () => {
        const ui = kpiTagsDialogState({
            ...base,
            view: view(),
            result: {
                kpiElementId: 900,
                historyElementId: 901,
                uniqElementIds: [],
                tags: ['vip'],
                rows: [
                    { list: 'history', elementId: null, written: false, error: 'x' },
                ],
                storeUpdated: 0,
                saleSourceDealId: null,
                notice: 'Сохраните ещё раз.',
            },
        });
        expect(ui.isPartial).toBe(true);
        expect(ui.readOnly).toBe(true);
    });

    it('правка закрыта — без подписи срока и роли', () => {
        expect(
            kpiTagsDialogState({
                ...base,
                view: view({ editable: false, reason: 'Срок прошёл' }),
            }).meta,
        ).toBeNull();
    });
});

describe('ошибки ручек', () => {
    const httpError = (status: number, message?: unknown) => ({
        response: { status, data: { message } },
    });

    it('409 — словами сервера и «обновить»', () => {
        expect(
            toKpiTagsErrorView(
                httpError(409, 'Признаки только что изменили — откройте запись заново.'),
            ),
        ).toEqual({
            text: 'Признаки только что изменили — откройте запись заново.',
            action: 'reload',
        });
        expect(toKpiTagsErrorView(httpError(409)).text).toMatch(/обновите/);
    });

    it('503 и 502 — временный сбой, «повторить»', () => {
        expect(toKpiTagsErrorView(httpError(503)).action).toBe('retry');
        expect(toKpiTagsErrorView(httpError(502)).action).toBe('retry');
    });

    it('400 последнего источника — текст сервера, без кнопки', () => {
        expect(
            toKpiTagsErrorView(
                httpError(400, 'Нельзя снять последний источник продажи.'),
            ),
        ).toEqual({
            text: 'Нельзя снять последний источник продажи.',
            action: null,
        });
    });

    it('ответ валидатора (массив) — человеческий текст вместо кодов', () => {
        expect(
            toKpiTagsErrorView(httpError(400, ['tags must be an array'])).text,
        ).toBe('Так сохранить нельзя — проверьте отметки.');
    });
});
