import { describe, expect, it } from 'vitest';
import type { SummaryFact } from '../build-summary.util';
import { collapsedFacts, summaryHeadline } from '../summary-headline.util';

const facts: SummaryFact[] = [
    { label: 'Комплект', value: 'Офис' },
    { label: 'Вес', value: '11 из 11' },
    { label: 'Доступ', value: 'Интернет 3 ОД' },
    { label: 'Legal Tech', value: 'в комплекте: 5 (нестандартно)', isWarning: true, hint: 'текст' },
    { label: 'Консалтинг', value: 'Горячая линия' },
];

describe('свёрнутая сводка', () => {
    it('строка-заголовок: комплект и доступ', () => {
        expect(summaryHeadline(facts)).toBe('Офис · Интернет 3 ОД');
    });

    it('в свёрнутом виде остаются только предупреждения', () => {
        expect(collapsedFacts(facts).map(fact => fact.label)).toEqual(['Legal Tech']);
    });
});
