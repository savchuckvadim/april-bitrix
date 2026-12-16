import { describe, expect, it } from 'vitest';
import { DEFAULT_CONVERSION_CHAIN } from '../conversion-catalog';
import {
    chainUsesCallings,
    conversionSourcesStatus,
} from '../conversion-sources.util';

/*
 * Конверсии считаются только на готовых данных своего scope: объединённая
 * цепочка со звонковыми шагами без звонков дала бы шаги между оставшимися
 * показателями. Цепочка без звонковых показателей звонков не ждёт.
 */

/** Цепочка со звонковым бакетом «> 30 сек». */
const WITH_CALLS = ['30', 'presentation_done', 'ev_success_done'];

describe('chainUsesCallings', () => {
    it('цепочка по умолчанию звонков не читает (call_done в merged исключён)', () => {
        expect(chainUsesCallings(DEFAULT_CONVERSION_CHAIN)).toBe(false);
    });

    it('бакет длительности звонков в цепочке — читает', () => {
        expect(chainUsesCallings(WITH_CALLS)).toBe(true);
        expect(chainUsesCallings(['all', 'ev_success_done'])).toBe(true);
    });
});

describe('conversionSourcesStatus', () => {
    it('kpi — по событиям, звонки не важны', () => {
        expect(
            conversionSourcesStatus(
                'kpi',
                { events: 'ready', callings: 'pending' },
                WITH_CALLS,
            ),
        ).toBe('ready');
    });

    it('callings — по звонкам, события не важны', () => {
        expect(
            conversionSourcesStatus(
                'callings',
                { events: 'pending', callings: 'ready' },
                WITH_CALLS,
            ),
        ).toBe('ready');
    });

    it('merged со звонками в цепочке — события пришли, звонки грузятся: ждём', () => {
        expect(
            conversionSourcesStatus(
                'merged',
                { events: 'ready', callings: 'pending' },
                WITH_CALLS,
            ),
        ).toBe('pending');
    });

    it('merged со звонками в цепочке — звонки не загрузились: ошибка', () => {
        expect(
            conversionSourcesStatus(
                'merged',
                { events: 'ready', callings: 'failed' },
                WITH_CALLS,
            ),
        ).toBe('failed');
    });

    it('merged без звонков в цепочке — звонков не ждёт и без них не падает', () => {
        expect(
            conversionSourcesStatus(
                'merged',
                { events: 'ready', callings: 'pending' },
                DEFAULT_CONVERSION_CHAIN,
            ),
        ).toBe('ready');
        expect(
            conversionSourcesStatus(
                'merged',
                { events: 'ready', callings: 'failed' },
                DEFAULT_CONVERSION_CHAIN,
            ),
        ).toBe('ready');
    });

    it('merged без звонков в цепочке — события грузятся: ждём', () => {
        expect(
            conversionSourcesStatus(
                'merged',
                { events: 'pending', callings: 'ready' },
                DEFAULT_CONVERSION_CHAIN,
            ),
        ).toBe('pending');
    });
});
