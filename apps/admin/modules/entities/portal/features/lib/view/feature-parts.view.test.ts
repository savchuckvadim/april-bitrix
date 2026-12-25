import { describe, expect, it } from 'vitest';
import type { FeaturesFilter } from '../../model';
import {
    feature,
    portalFeatures,
    SALES_PART,
    SERVICE_PART,
} from './feature.fixture';
import { featureParts, featuresSummary } from './feature-parts.view';

const ALL: FeaturesFilter = { query: '', status: 'all' };

const calls = feature();
const audit = feature({ code: 'audit', title: 'Аудит сделок', status: 'off' });
const serviceCalls = feature({
    code: 'service-calls',
    part: 'service',
    status: 'partial',
});

describe('featureParts', () => {
    it('части и возможности — в порядке сервера', () => {
        const data = portalFeatures(
            [audit, serviceCalls, calls],
            [SERVICE_PART, SALES_PART],
        );

        expect(featureParts(data, ALL)).toEqual([
            {
                code: 'service',
                title: 'Отдел сервиса',
                isDisabled: true,
                progress: { ready: 0, total: 1 },
                visible: [serviceCalls],
            },
            {
                code: 'sales',
                title: 'Отдел продаж',
                isDisabled: false,
                progress: { ready: 1, total: 2 },
                visible: [audit, calls],
            },
        ]);
    });

    it('отбор убирает карточки, но не часть и не её счётчик', () => {
        const [sales, service] = featureParts(
            portalFeatures([calls, audit, serviceCalls]),
            { query: '', status: 'ready' },
        );

        expect(sales?.visible).toEqual([calls]);
        expect(sales?.progress).toEqual({ ready: 1, total: 2 });
        expect(service?.visible).toEqual([]);
        expect(service?.progress).toEqual({ ready: 0, total: 1 });
    });

    it('часть без возможностей остаётся на экране', () => {
        const [, service] = featureParts(portalFeatures([calls]), ALL);

        expect(service?.progress).toEqual({ ready: 0, total: 0 });
    });

    it('незнакомая часть из списка — с названием сервера', () => {
        const tender = { code: 'tender', title: 'Тендеры', enabled: true };
        const tenders = feature({ code: 'tenders', part: 'tender' });

        const [part] = featureParts(portalFeatures([tenders], [tender]), ALL);

        expect(part?.title).toBe('Тендеры');
        expect(part?.visible).toEqual([tenders]);
    });

    it('части нет в списке — показывается кодом, одна на все возможности', () => {
        const data = portalFeatures([
            calls,
            feature({ code: 'a', part: 'tender' }),
            feature({ code: 'b', part: 'tender', status: 'off' }),
        ]);

        const parts = featureParts(data, ALL);

        expect(parts.map(part => part.title)).toEqual([
            'Отдел продаж',
            'Отдел сервиса',
            'tender',
        ]);
        expect(parts[2]?.isDisabled).toBe(false);
        expect(parts[2]?.progress).toEqual({ ready: 1, total: 2 });
    });
});

describe('featuresSummary', () => {
    it('готовые среди всех возможностей портала', () => {
        expect(
            featuresSummary(portalFeatures([calls, audit, serviceCalls])),
        ).toEqual({ ready: 1, total: 3 });
    });

    it('данных нет или возможностей нет — сводки нет', () => {
        expect(featuresSummary(undefined)).toBeNull();
        expect(featuresSummary(portalFeatures([]))).toBeNull();
    });
});
