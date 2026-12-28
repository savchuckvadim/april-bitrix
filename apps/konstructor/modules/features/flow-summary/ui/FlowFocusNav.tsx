'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { BlockedHint } from '@/modules/shared/ui';
import { useFlowStepActions } from '../hooks/use-flow-step-actions';

/**
 * «Назад» и «Далее: …» одной строкой для экрана без шапки и степпера
 * (выбор комплекта на узком экране): выход остаётся рядом с кнопками, а не
 * уезжает вниз колонки итога. «Далее» без собранной главной строки скрыто,
 * закрытое — неактивно, причина в подсказке.
 */
export const FlowFocusNav = () => {
    const step = useFlowStepActions();

    return (
        <>
            {step.canGoBack ? (
                <Button variant="ghost" size="sm" onClick={step.goBack}>
                    <ArrowLeft aria-hidden />
                    Назад
                </Button>
            ) : null}
            {step.nextLabel && step.hasMainRow ? (
                <div className="ml-auto">
                    <BlockedHint reason={step.lockReason}>
                        <Button variant="ghost" size="sm" onClick={step.goNext} disabled={step.isNextLocked}>
                            Далее: {step.nextLabel}
                            <ArrowRight aria-hidden />
                        </Button>
                    </BlockedHint>
                </div>
            ) : null}
        </>
    );
};
