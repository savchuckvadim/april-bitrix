import { describe, expect, it } from 'vitest';
import { conversionSourcesStatus } from '../conversion-sources.util';

/*
 * Конверсии считаются только на готовых данных своего scope: объединённая
 * цепочка без звонков дала бы шаги между оставшимися показателями.
 */

describe('conversionSourcesStatus', () => {
    it('kpi — по событиям, звонки не важны', () => {
        expect(
            conversionSourcesStatus('kpi', {
                events: 'ready',
                callings: 'pending',
            }),
        ).toBe('ready');
    });

    it('callings — по звонкам, события не важны', () => {
        expect(
            conversionSourcesStatus('callings', {
                events: 'pending',
                callings: 'ready',
            }),
        ).toBe('ready');
    });

    it('merged — события пришли, звонки грузятся: ждём', () => {
        expect(
            conversionSourcesStatus('merged', {
                events: 'ready',
                callings: 'pending',
            }),
        ).toBe('pending');
    });

    it('merged — звонки не загрузились: ошибка', () => {
        expect(
            conversionSourcesStatus('merged', {
                events: 'ready',
                callings: 'failed',
            }),
        ).toBe('failed');
    });

    it('merged — оба пришли: готово', () => {
        expect(
            conversionSourcesStatus('merged', {
                events: 'ready',
                callings: 'ready',
            }),
        ).toBe('ready');
    });
});
