import { describe, expect, it } from 'vitest';
import {
    KPI_TASK_STORE_CONFIRM_TEXT,
    KPI_TASK_STORE_MODE_HINTS,
    KPI_TASK_STORE_TEXT,
    kpiTaskStoreSettingsHref,
} from '../../consts/kpi-task-store.const';
import type {
    KpiTaskStoreReloadResult,
    KpiTaskStoreStatus,
    KpiTaskStoreSync,
} from '../../model';
import {
    countText,
    kpiTaskStoreFacts,
    markText,
    reloadConfirmView,
    reloadResultView,
    resolveKpiTaskStoreMode,
    syncErrorView,
    syncStatusView,
} from '../kpi-task-store-view';

/*
 * Карточка «Задачи в нашей базе»: режим и числа словами, отметки проходов
 * (не было — «ещё не было») по часам портала, итог и ошибка прохода, ответ
 * перечитки — без кодов.
 */

const sync = (patch: Partial<KpiTaskStoreSync> = {}): KpiTaskStoreSync => ({
    groupId: 89,
    cursorChangedAt: '2026-12-23T06:45:00.000Z',
    fullLoadedAt: '2026-12-21T00:42:10.000Z',
    openReloadedAt: '2026-12-23T00:35:02.000Z',
    deltaAt: '2026-12-23T06:46:01.000Z',
    status: 'ok',
    rowsCount: 44438,
    error: null,
    updatedAt: '2026-12-23T06:46:01.000Z',
    ...patch,
});

const status = (patch: Partial<KpiTaskStoreStatus> = {}): KpiTaskStoreStatus => ({
    domain: 'garantservisvoronezh.bitrix24.ru',
    mode: 'shadow',
    refreshIntervalMin: 15,
    sync: sync(),
    rows: 44438,
    open: 8445,
    overdueNow: 6579,
    checkedAt: '2026-12-23T07:00:00.000Z',
    ...patch,
});

const factOf = (facts: ReturnType<typeof kpiTaskStoreFacts>, key: string) =>
    facts.find(fact => fact.key === key);

describe('режим', () => {
    it('выключено / сверка / включено — словами', () => {
        const label = (mode: KpiTaskStoreStatus['mode']) =>
            factOf(kpiTaskStoreFacts(status({ mode })), 'mode')?.value;
        expect(label('off')).toBe('выключено');
        expect(label('shadow')).toBe('сверка');
        expect(label('on')).toBe('включено');
    });

    it('незнакомое значение — «выключено», как у бэка', () => {
        expect(resolveKpiTaskStoreMode('maybe')).toBe('off');
        expect(resolveKpiTaskStoreMode(undefined)).toBe('off');
        expect(resolveKpiTaskStoreMode('on')).toBe('on');
    });

    it('«выключено»: сам сервер не грузит, но вручную перечитать можно — база заполняется заранее', () => {
        const hint = factOf(kpiTaskStoreFacts(status({ mode: 'off' })), 'mode')?.title;
        expect(hint).toBe(KPI_TASK_STORE_MODE_HINTS.off);
        expect(hint).toMatch(/перечитать вручную можно/);
        expect(hint).not.toMatch(/в базу не загружаются/);
    });

    it('ссылка на настройки раскрывает группу хранилища задач', () => {
        expect(kpiTaskStoreSettingsHref(42)).toBe(
            '/portal/42/app-settings#group-kpi_task_store',
        );
    });

    it('режим — бейджем с пояснением по наведению', () => {
        const mode = factOf(kpiTaskStoreFacts(status({ mode: 'on' })), 'mode');
        expect(mode?.badge).toBe(true);
        expect(mode?.tone).toBe('success');
        expect(mode?.title).toMatch(/из базы/);
    });
});

describe('отметки и числа', () => {
    it('отметки проходов коротко «дд.ММ чч:мм» по часам портала', () => {
        expect(markText('2026-12-23T06:46:01.000Z', 'Europe/Moscow')).toBe(
            '23.12 09:46',
        );
        expect(markText('2026-12-23T06:46:01.000Z', 'Asia/Irkutsk')).toBe(
            '23.12 14:46',
        );
    });

    it('время карточки — по поясу портала из ответа, не браузера', () => {
        const delta = (domain: string) =>
            factOf(kpiTaskStoreFacts(status({ domain })), 'delta')?.value;
        expect(delta('garantservisvoronezh.bitrix24.ru')).toBe('23.12 09:46');
        expect(delta('gsirk.bitrix24.ru')).toBe('23.12 14:46');
        expect(delta('alfacentr.bitrix24.ru')).toBe('23.12 13:46');

        const irk = kpiTaskStoreFacts(status({ domain: 'gsirk.bitrix24.ru' }));
        expect(factOf(irk, 'fullReload')?.value).toBe('21.12 08:42');
        expect(factOf(irk, 'openReload')?.value).toBe('23.12 08:35');
        expect(factOf(irk, 'overdueNow')?.value).toMatch(/\(на 23\.12 15:00\)$/);
    });

    it('не было прохода или дата битая — «ещё не было»', () => {
        expect(markText(null, 'Europe/Moscow')).toBe(KPI_TASK_STORE_TEXT.never);
        expect(markText(undefined, 'Europe/Moscow')).toBe(KPI_TASK_STORE_TEXT.never);
        expect(markText('мусор', 'Europe/Moscow')).toBe(KPI_TASK_STORE_TEXT.never);

        const facts = kpiTaskStoreFacts(
            status({
                sync: sync({
                    deltaAt: null,
                    openReloadedAt: null,
                    fullLoadedAt: null,
                    cursorChangedAt: null,
                }),
            }),
        );
        for (const key of ['delta', 'openReload', 'fullReload', 'cursor']) {
            expect(factOf(facts, key)?.value).toBe('ещё не было');
        }
    });

    it('полная загрузка есть, курсора нет — «дочитка упёрлась в предел», а не «ещё не было»', () => {
        const fact = factOf(
            kpiTaskStoreFacts(status({ sync: sync({ cursorChangedAt: null }) })),
            'cursor',
        );
        expect(fact?.value).toBe(KPI_TASK_STORE_TEXT.cursorLost);
        expect(fact?.tone).toBe('warning');
        expect(fact?.title).toBe(KPI_TASK_STORE_TEXT.cursorLostHint);
    });

    it('перечитка открытых — не «ночная»: отметку ставят и кнопка, и полная перечитка', () => {
        const fact = factOf(kpiTaskStoreFacts(status()), 'openReload');
        expect(fact?.label).toBe('Перечитка открытых');
        expect(fact?.title).toBe(KPI_TASK_STORE_TEXT.openReloadHint);
    });

    it('числа базы с разрядами, просрочено — на момент ответа', () => {
        const facts = kpiTaskStoreFacts(status());
        expect(factOf(facts, 'rows')?.value).toMatch(/^44\s438$/);
        expect(factOf(facts, 'open')?.value).toMatch(/^8\s445$/);
        expect(factOf(facts, 'overdueNow')?.value).toMatch(
            /^6\s579 \(на 23\.12 10:00\)$/,
        );
        expect(countText(Number.NaN)).toBe('—');
    });

    it('интервал дочитки и группа обзвона словами', () => {
        const facts = kpiTaskStoreFacts(status());
        expect(factOf(facts, 'interval')?.value).toBe('раз в 15 мин');
        expect(factOf(facts, 'group')?.value).toBe('№ 89');
        expect(
            factOf(kpiTaskStoreFacts(status({ sync: sync({ groupId: null }) })), 'group')
                ?.value,
        ).toBe('не загружалась');
    });

    it('загрузки ещё не было — только режим и числа, без отметок проходов', () => {
        const facts = kpiTaskStoreFacts(status({ sync: null, rows: 0, open: 0, overdueNow: 0 }));
        expect(facts.map(fact => fact.key)).toEqual([
            'mode',
            'interval',
            'rows',
            'open',
            'overdueNow',
        ]);
    });
});

describe('итог последнего прохода и ошибка', () => {
    it('удачно / не удался / идёт — словами и тоном', () => {
        const msk = 'Europe/Moscow';
        expect(syncStatusView(sync(), msk)).toEqual({ text: 'удачно', tone: 'success' });
        expect(syncStatusView(sync({ status: 'error' }), msk)).toEqual({
            text: 'не удался',
            tone: 'destructive',
        });
        const loading = syncStatusView(sync({ status: 'loading' }), msk);
        expect(loading.tone).toBe('warning');
        expect(loading.text).toBe('идёт или оборвался (с 23.12 09:46)');
    });

    it('ошибка по-русски — как есть', () => {
        expect(
            syncErrorView('таблиц хранилища задач в базе нет — миграции не применены'),
        ).toEqual({
            text: 'таблиц хранилища задач в базе нет — миграции не применены',
        });
    });

    it('ошибка без русского текста — общая фраза, сам текст — в подсказке', () => {
        expect(syncErrorView('QUERY_LIMIT_EXCEEDED: Too many requests')).toEqual({
            text: KPI_TASK_STORE_TEXT.errorFallback,
            title: 'QUERY_LIMIT_EXCEEDED: Too many requests',
        });
    });

    it('без ошибки — строки «Ошибка» нет', () => {
        expect(syncErrorView(null)).toBeNull();
        expect(syncErrorView('   ')).toBeNull();
        expect(factOf(kpiTaskStoreFacts(status()), 'error')).toBeUndefined();

        const failed = kpiTaskStoreFacts(
            status({ sync: sync({ status: 'error', error: 'Битрикс не ответил' }) }),
        );
        expect(factOf(failed, 'error')).toMatchObject({
            label: 'Ошибка',
            value: 'Битрикс не ответил',
            tone: 'destructive',
        });
    });

    it('проход идёт, а ошибка от прошлого — приглушённая «Ошибка прошлого прохода», не красная', () => {
        const facts = kpiTaskStoreFacts(
            status({
                sync: sync({ status: 'loading', error: 'Битрикс не ответил' }),
            }),
        );
        expect(factOf(facts, 'error')).toMatchObject({
            label: 'Ошибка прошлого прохода',
            value: 'Битрикс не ответил',
            tone: 'muted',
        });
    });
});

describe('перечитка', () => {
    const result = (
        patch: Partial<KpiTaskStoreReloadResult> = {},
    ): KpiTaskStoreReloadResult => ({
        domain: 'garantservisvoronezh.bitrix24.ru',
        scope: 'full',
        kind: 'full-reload',
        status: 'queued',
        message: 'Полная перечитка задач группы обзвона поставлена в очередь.',
        jobId: 'kpi-task-store:admin:full-reload:x:1',
        ...patch,
    });

    it('поставлено — «Поставлено в очередь» и пояснение сервера', () => {
        expect(reloadResultView(result())).toEqual({
            text: 'Поставлено в очередь. Полная перечитка задач группы обзвона поставлена в очередь.',
            tone: 'ok',
        });
    });

    it('уже идёт — предупреждение', () => {
        const view = reloadResultView(
            result({ status: 'already-running', message: '' }),
        );
        expect(view).toEqual({
            text: KPI_TASK_STORE_TEXT.alreadyRunning,
            tone: 'warning',
        });
    });

    it('пояснение сервера не по-русски не показывается', () => {
        expect(reloadResultView(result({ message: 'queued' })).text).toBe(
            KPI_TASK_STORE_TEXT.queued,
        );
    });

    it('подтверждение полной перечитки — цена и когда лучше запускать, для любого портала', () => {
        const { text } = reloadConfirmView('full');
        expect(text).toBe(
            'Полная перечитка — сотни запросов к Битриксу портала (на Воронеже — около 900) и 10–15 минут. Лучше запускать вечером или ночью.',
        );
        // Карточка — у каждого портала: Воронеж только пример.
        expect(text).not.toMatch(/к Битриксу Воронежа/);
        expect(reloadConfirmView('open')).toBe(KPI_TASK_STORE_CONFIRM_TEXT.open);
    });
});
