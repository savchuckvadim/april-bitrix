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

    it('все строки записаны, но сервер просит повтор (сделка) — «Сохранить ещё раз» без изменённых отметок', () => {
        const saved = {
            kpiElementId: 900,
            historyElementId: 901,
            uniqElementIds: [],
            tags: ['vip'],
            rows: [{ list: 'kpi' as const, elementId: 900, written: true, error: null }],
            storeUpdated: 1,
            saleSourceDealId: null,
            notice: 'Источник продажи в сделке не обновлён — сохраните ещё раз.',
        };
        const ui = kpiTagsDialogState({
            ...base,
            view: view(),
            // После ответа 200 отметки совпадают с записью — «изменено» нет.
            checked: ['vip'],
            expected: ['vip'],
            result: saved,
        });
        expect(ui.isPartial).toBe(true);
        expect(ui.canSave).toBe(false);
        expect(ui.canSaveAgain).toBe(true);
    });

    it('справочная подсказка повтора не просит — окно «сохранено»', () => {
        const ui = kpiTagsDialogState({
            ...base,
            view: view(),
            phase: 'saved',
            result: {
                kpiElementId: 900,
                historyElementId: 901,
                uniqElementIds: [],
                tags: ['vip'],
                rows: [{ list: 'kpi', elementId: 900, written: true, error: null }],
                storeUpdated: 1,
                saleSourceDealId: null,
                notice:
                    'Источник продажи в сделке не обновлён: не удалось однозначно определить сделку продажи В отчёте за ноябрь 2026 изменение будет видно после «Пересчитать».',
            },
        });
        expect(ui.isPartial).toBe(false);
        expect(ui.canSaveAgain).toBe(false);
    });

    it('«Работать как» — и повтор недоступен', () => {
        expect(
            kpiTagsDialogState({
                ...base,
                view: view(),
                isImpersonation: true,
                result: {
                    kpiElementId: 900,
                    historyElementId: 901,
                    uniqElementIds: [],
                    tags: [],
                    rows: [{ list: 'history', elementId: null, written: false, error: 'x' }],
                    storeUpdated: 0,
                    saleSourceDealId: null,
                    notice: null,
                },
            }).canSaveAgain,
        ).toBe(false);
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
    const httpError = (status: number, message?: unknown, errors?: unknown) => ({
        response: { status, data: { resultCode: 1, message, errors } },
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

    it('400 — фильтр бэка кладёт текст в errors[], «Validation failed» не показываем', () => {
        expect(
            toKpiTagsErrorView(
                httpError(400, 'Validation failed', [
                    'Нельзя снять последний источник продажи: по настройке портала он обязателен.',
                ]),
            ),
        ).toEqual({
            text: 'Нельзя снять последний источник продажи: по настройке портала он обязателен.',
            action: null,
        });
    });

    it('400 от валидатора полей (по-английски) — свой текст', () => {
        expect(
            toKpiTagsErrorView(
                httpError(400, 'Validation failed', ['tags must be an array']),
            ).text,
        ).toBe('Так сохранить нельзя — проверьте отметки.');
    });

    it('401, 500 и технический 403 гарда — свои тексты, без сырых сообщений', () => {
        expect(
            toKpiTagsErrorView(
                httpError(
                    401,
                    'Нужен portal-context токен (Bearer) — получите его через POST auth/portal-session',
                ),
            ).text,
        ).toMatch(/откройте приложение заново/);
        expect(
            toKpiTagsErrorView(
                httpError(500, "Cannot read properties of undefined (reading 'ID')"),
            ).text,
        ).toBe('Не получилось — повторите через минуту.');
        expect(
            toKpiTagsErrorView(
                httpError(403, 'requesterUserId запроса не совпадает с сессией'),
            ).text,
        ).toBe('Нет права менять признаки этой записи.');
    });

    it('403 права — текст сервера для человека', () => {
        expect(
            toKpiTagsErrorView(
                httpError(
                    403,
                    'Срок правки своей записи — 3 дня после отчёта. Попросите руководителя.',
                ),
            ).text,
        ).toBe('Срок правки своей записи — 3 дня после отчёта. Попросите руководителя.');
    });
});
