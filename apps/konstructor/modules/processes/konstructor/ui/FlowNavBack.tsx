'use client';

import { ArrowLeft } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { cn } from '@workspace/ui/lib/utils';
import { useFlowBack } from '../hooks/use-flow-back';

export interface FlowNavBackProps {
    /** Вкладка карточки CRM: кнопка в высоту тонкой полосы шагов */
    compact?: boolean;
}

/** Единственная «Назад» экранов сборки: в начале строки шагов, всегда на одном месте. */
export const FlowNavBack = ({ compact = false }: FlowNavBackProps) => {
    const back = useFlowBack();
    if (!back.isVisible) return null;

    return (
        <Button
            variant="ghost"
            size="sm"
            aria-label="Назад"
            className={cn('-ml-2 shrink-0', compact && 'h-7 text-xs')}
            disabled={back.isDisabled}
            onClick={back.go}
        >
            <ArrowLeft aria-hidden />
            <span className="hidden sm:inline">Назад</span>
        </Button>
    );
};
