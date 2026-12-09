import { describe, expect, it } from 'vitest';
import type { RelatedDeal } from '@/modules/entities/RelatedCrm';
import { findOpenCompanyWork } from './company-work';

const deal = (over: Partial<RelatedDeal>): RelatedDeal =>
    ({ id: 1, title: 'Сделка', closed: false, ...over }) as RelatedDeal;

describe('findOpenCompanyWork', () => {
    it('открытая сделка «ОП Основная» — работа компании', () => {
        const base = deal({
            id: 282185,
            stage: { categoryCode: 'sales_base' } as RelatedDeal['stage'],
        });
        expect(findOpenCompanyWork([base])?.id).toBe(282185);
    });

    it('закрытая основная и открытая презентация — работы нет', () => {
        expect(
            findOpenCompanyWork([
                deal({
                    id: 1,
                    closed: true,
                    stage: { categoryCode: 'sales_base' } as RelatedDeal['stage'],
                }),
                deal({
                    id: 2,
                    stage: {
                        categoryCode: 'sales_presentation',
                    } as RelatedDeal['stage'],
                }),
            ]),
        ).toBeNull();
    });
});
