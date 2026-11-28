'use client';

import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Spinner } from '@workspace/april-ui/feedback';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { Button } from '@workspace/ui/components/button';
import { cn } from '@workspace/ui/lib/utils';
import { ScreenBackButton } from '@/modules/shared';
import { useFlowStepActions } from '../hooks/use-flow-step-actions';
import { flowSummaryButtons } from '../lib/flow-summary-buttons.util';

export interface FlowSummaryProps {
    title?: string;
    /** Действие экрана перед переходом; false — остаться на шаге. */
    onNext?: () => boolean | Promise<boolean>;
    nextDisabled?: boolean;
    /** Идёт действие перед переходом (сохранение): вместо «Далее» подпись с загрузкой, повторное нажатие закрыто. */
    nextBusyLabel?: string | null;
    /** Почему дальше нельзя или что произойдёт по кнопке. */
    hint?: ReactNode;
    /** Блоки над переходом: «Создать сделку», статус отправки сделки. */
    actions?: ReactNode;
    /** «Назад» над карточкой; false — экран ставит её в свой заголовок (FlowBackButton). */
    showBack?: boolean;
    /** «Далее»; false — экран сам предлагает действие вместо перехода (шаг «Цены» без сделки). */
    showNext?: boolean;
    children: ReactNode;
}

/**
 * Саммари шага (легаси ResultContainer): итог сборки и переход на следующий
 * шаг. Стоит в правой колонке ScreenSplit и липнет под степпером. «Назад» —
 * над карточкой, как «К документам» на экранах документов.
 */
export const FlowSummary = ({
    title = 'Итог',
    onNext,
    nextDisabled,
    nextBusyLabel,
    hint,
    actions,
    showBack = true,
    showNext = true,
    children,
}: FlowSummaryProps) => {
    const step = useFlowStepActions(onNext);
    const buttons = flowSummaryButtons({
        canGoBack: step.canGoBack,
        nextLabel: step.nextLabel,
        showBack,
        showNext,
    });

    return (
        <>
            {buttons.back ? <ScreenBackButton onClick={step.goBack} className="self-end" /> : null}
            <SectionCard
                title={title}
                tone="complect"
                accent
                footer={
                    <div className="flex w-full flex-col gap-2">
                        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
                        {actions}
                        {buttons.nextLabel ? (
                            <Button
                                onClick={step.goNext}
                                disabled={nextDisabled || Boolean(nextBusyLabel)}
                                className={cn(
                                    'w-full',
                                    step.isComplectTone &&
                                        'bg-complect-current text-complect-current-foreground hover:bg-complect-current/90',
                                )}
                            >
                                {nextBusyLabel ? (
                                    <>
                                        <Spinner size="sm" />
                                        {nextBusyLabel}
                                    </>
                                ) : (
                                    <>
                                        Далее: {buttons.nextLabel}
                                        <ArrowRight aria-hidden />
                                    </>
                                )}
                            </Button>
                        ) : null}
                    </div>
                }
            >
                {children}
            </SectionCard>
        </>
    );
};
