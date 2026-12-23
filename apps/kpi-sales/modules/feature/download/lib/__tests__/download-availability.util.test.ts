import { describe, expect, it } from 'vitest';
import { EReportType } from '@/modules/feature/report-widget-type/consts/report-type.consts';
import {
    isCsvDownloadReady,
    resolveDownloadAvailability,
    type DownloadSourceState,
} from '../download-availability.util';

const LOADED: DownloadSourceState = { isLoading: false, isFetched: true };
const LOADING: DownloadSourceState = { isLoading: true, isFetched: false };
const NEVER: DownloadSourceState = { isLoading: false, isFetched: false };
/** Данные есть, но идёт перезапрос по новому фильтру. */
const RELOADING: DownloadSourceState = { isLoading: true, isFetched: true };
/** Запрос по действующему фильтру упал (ответ раньше бывал). */
const FAILED: DownloadSourceState = {
    isLoading: false,
    isFetched: true,
    isFailed: true,
};
/**
 * На экране снимок прошлого раза из браузера: в сторе он выглядит
 * загруженным (ответ «пришёл», загрузки нет), а свежий расчёт ещё идёт
 * или не удался (ошибка не блокирующая — данные «есть»).
 */
const SNAPSHOT: DownloadSourceState = {
    isLoading: false,
    isFetched: true,
    isSnapshot: true,
};
/**
 * На экране предварительные цифры событий (отчёт по частям): в сторе они
 * выглядят загруженными, а итог ещё считается — часть колонок «…».
 */
const PROVISIONAL: DownloadSourceState = {
    isLoading: false,
    isFetched: true,
    isProvisional: true,
};

const REPORT_TABS = [
    EReportType.All,
    EReportType.EVENTS,
    EReportType.CALLINGS,
    EReportType.MERGED,
];

describe('resolveDownloadAvailability', () => {
    it.each(REPORT_TABS)(
        'вкладка отчёта %s: оба источника загружены — кнопка активна',
        type => {
            expect(
                resolveDownloadAvailability(type, {
                    events: LOADED,
                    callings: LOADED,
                }),
            ).toEqual({ visible: true, ready: true });
        },
    );

    it.each([
        ['события считаются', LOADING, LOADED],
        ['звонки считаются', LOADED, LOADING],
        ['события ещё не запрашивались', NEVER, LOADED],
        ['звонки ещё не запрашивались', LOADED, NEVER],
        ['события перезапрашиваются', RELOADING, LOADED],
        ['события не загрузились', FAILED, LOADED],
        ['звонки не загрузились', LOADED, FAILED],
        ['события показаны из снимка, свежие считаются', SNAPSHOT, LOADED],
        ['звонки показаны из снимка, свежие считаются', LOADED, SNAPSHOT],
        ['события предварительные, итог считается', PROVISIONAL, LOADED],
    ])(
        'вкладка отчёта: %s — кнопка видна, но неактивна',
        (_name, events, callings) => {
            expect(
                resolveDownloadAvailability(EReportType.All, {
                    events,
                    callings,
                }),
            ).toEqual({ visible: true, ready: false });
        },
    );

    it.each([EReportType.DIGEST, EReportType.AI])(
        'вкладка %s: выгрузки нет — кнопка скрыта',
        type => {
            expect(
                resolveDownloadAvailability(type, {
                    events: LOADED,
                    callings: LOADED,
                }),
            ).toEqual({ visible: false, ready: false });
        },
    );

    it('«Финансы»: свои листы — кнопка активна без событий и звонков', () => {
        expect(
            resolveDownloadAvailability(EReportType.FINANCE, {
                events: NEVER,
                callings: NEVER,
            }),
        ).toEqual({ visible: true, ready: true });
    });
});

describe('isCsvDownloadReady — CSV блока по правилу Excel', () => {
    it.each([
        ['события предварительные (отчёт по частям)', PROVISIONAL],
        ['события из снимка прошлого раза', SNAPSHOT],
        ['события считаются', LOADING],
        ['события не загрузились', FAILED],
    ])('блок событий: %s — CSV неактивна', (_name, events) => {
        expect(isCsvDownloadReady(['events'], { events, callings: LOADED })).toBe(
            false,
        );
    });

    it('блок событий: итог загружен — CSV активна (звонки блоку не нужны)', () => {
        expect(
            isCsvDownloadReady(['events'], { events: LOADED, callings: LOADING }),
        ).toBe(true);
    });

    it('объединённый блок: события предварительные — неактивна; оба итога — активна', () => {
        expect(
            isCsvDownloadReady(['events', 'callings'], {
                events: PROVISIONAL,
                callings: LOADED,
            }),
        ).toBe(false);
        expect(
            isCsvDownloadReady(['events', 'callings'], {
                events: LOADED,
                callings: LOADED,
            }),
        ).toBe(true);
    });
});
