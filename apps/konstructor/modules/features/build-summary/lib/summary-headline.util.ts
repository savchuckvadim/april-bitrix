import type { SummaryFact } from './build-summary.util';

/** Что видно у свёрнутой сводки одной строкой: комплект и доступ. */
const HEADLINE_LABELS = ['Комплект', 'Доступ'];

export const summaryHeadline = (facts: SummaryFact[]): string =>
    facts
        .filter(fact => HEADLINE_LABELS.includes(fact.label))
        .map(fact => fact.value)
        .join(' · ');

/** У свёрнутой сводки остаются только факты, которые требуют внимания. */
export const collapsedFacts = (facts: SummaryFact[]): SummaryFact[] => facts.filter(fact => fact.isWarning || fact.isError);
