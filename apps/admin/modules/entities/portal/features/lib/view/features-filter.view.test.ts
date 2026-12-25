import { describe, expect, it } from 'vitest';
import type { FeatureStatusFilter } from '../../model';
import { feature } from './feature.fixture';
import {
    filterFeatures,
    statusCounts,
    statusFilterOf,
} from './features-filter.view';

const FEATURES = [
    feature({ code: 'calls', title: 'Звонки' }),
    feature({ code: 'offers', title: 'Конструктор КП', status: 'partial' }),
    feature({ code: 'audit', title: 'Аудит сделок', status: 'off' }),
    feature({ code: 'report', title: 'Отчёт по звонкам', status: 'unknown' }),
    feature({ code: 'new', title: 'Новинка', status: 'paused' }),
];

const codes = (query: string, status: FeatureStatusFilter): string[] =>
    filterFeatures(FEATURES, { query, status }).map(({ code }) => code);

describe('filterFeatures', () => {
    it('«Все» — и без данных, и с незнакомым статусом', () => {
        expect(codes('', 'all')).toEqual([
            'calls',
            'offers',
            'audit',
            'report',
            'new',
        ]);
    });

    it.each([
        ['ready', ['calls']],
        ['partial', ['offers']],
        ['off', ['audit']],
    ] as const)('отбор %s', (status, expected) => {
        expect(codes('', status)).toEqual(expected);
    });

    it('поиск по названию: регистр, «ё» и порядок слов не важны', () => {
        expect(codes('ЗВОНК', 'all')).toEqual(['calls', 'report']);
        expect(codes('звонкам отчет', 'all')).toEqual(['report']);
    });

    it('в описании и коде не ищет', () => {
        expect(codes('менеджера', 'all')).toEqual([]);
        expect(codes('audit', 'all')).toEqual([]);
    });

    it('отбор и поиск вместе', () => {
        expect(codes('звонк', 'ready')).toEqual(['calls']);
        expect(codes('звонк', 'off')).toEqual([]);
    });
});

describe('statusCounts', () => {
    it('число под каждым чипом', () => {
        expect(Object.fromEntries(statusCounts(FEATURES, ''))).toEqual({
            all: 5,
            ready: 1,
            partial: 1,
            off: 1,
        });
    });

    it('учитывает запрос', () => {
        const counts = statusCounts(FEATURES, 'звонк');

        expect(counts.get('all')).toBe(2);
        expect(counts.get('off')).toBe(0);
    });
});

describe('statusFilterOf', () => {
    it('незнакомый чип отбор не меняет', () => {
        expect(statusFilterOf('partial', 'all')).toBe('partial');
        expect(statusFilterOf('unknown', 'ready')).toBe('ready');
    });
});
