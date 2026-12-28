'use client';

import { BuildErrorsNote } from '@/modules/features/build-errors';
import { useBuildSummary } from '../hooks/use-build-summary';
import { SummaryCollapseToggle } from './SummaryCollapseToggle';
import { SummaryFacts } from './SummaryFacts';
import { SummaryTotal } from './SummaryTotal';

export interface BuildSummaryProps {
    /**
     * Страницы документов: факты сборки свёрнуты в строку «комплект · доступ»
     * и раскрываются по клику. Предупреждения и итог видны и в свёрнутом виде.
     */
    collapsible?: boolean;
}

/** Сводка текущей сборки: факты главной строки, ошибки состава и итог основного набора. */
export const BuildSummary = ({ collapsible = false }: BuildSummaryProps) => {
    const summary = useBuildSummary(collapsible);

    if (!summary.hasMainRow) return null;

    return (
        <div className="flex flex-col gap-3">
            {collapsible ? (
                <SummaryCollapseToggle
                    headline={summary.headline}
                    expanded={!summary.collapsed}
                    onToggle={summary.toggle}
                />
            ) : null}
            <SummaryFacts facts={summary.visibleFacts} />
            <BuildErrorsNote />
            <SummaryTotal total={summary.total} />
        </div>
    );
};
