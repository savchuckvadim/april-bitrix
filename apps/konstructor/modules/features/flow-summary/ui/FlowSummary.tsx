'use client';

import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { Button } from '@workspace/ui/components/button';
import { cn } from '@workspace/ui/lib/utils';
import { useFlowStepActions } from '../hooks/use-flow-step-actions';
import { COMPLECT_ACTION_CLASS } from '../lib/complect-action.const';

export interface FlowSummaryProps {
    title?: string;
    /** Действие экрана перед переходом; false — остаться на шаге. */
    onNext?: () => boolean | Promise<boolean>;
    nextDisabled?: boolean;
    /** Почему дальше нельзя или что произойдёт по кнопке. */
    hint?: ReactNode;
    /** Блоки над переходом: «Создать сделку», статус отправки сделки. */
    actions?: ReactNode;
    /** «Далее»; false — экран сам предлагает действие вместо перехода (шаг «Цены» без сделки). */
    showNext?: boolean;
    /** Под «Далее»: второстепенный переход («Сразу к счёту» на «Параметрах») */
    afterNext?: ReactNode;
    children: ReactNode;
}

/**
 * Саммари шага (легаси ResultContainer): итог сборки и переход на следующий
 * шаг. Стоит в правой колонке ScreenSplit и липнет под степпером. «Назад»
 * стоит в строке шагов. Шаг впереди закрыт с пояснением (ошибки в составе) —
 * причина красным над кнопками.
 */
export const FlowSummary = ({
    title = 'Итог',
    onNext,
    nextDisabled,
    hint,
    actions,
    showNext = true,
    afterNext,
    children,
}: FlowSummaryProps) => {
    const step = useFlowStepActions(onNext);
    // на последнем шаге («Документ») вести некуда: подписи нет
    const nextLabel = showNext ? step.nextLabel : null;

    return (
        <SectionCard
            title={title}
            tone="complect"
            accent
            footer={
                <div className="flex w-full flex-col gap-2">
                    {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
                    {step.lockReason ? (
                        <p role="status" className="text-xs font-medium text-destructive">
                            {step.lockReason}
                        </p>
                    ) : null}
                    {actions}
                    {nextLabel ? (
                        <Button
                            onClick={step.goNext}
                            disabled={nextDisabled || step.isNextLocked}
                            className={cn('w-full', step.isComplectTone && COMPLECT_ACTION_CLASS)}
                        >
                            Далее: {nextLabel}
                            <ArrowRight aria-hidden />
                        </Button>
                    ) : null}
                    {afterNext}
                </div>
            }
        >
            {children}
        </SectionCard>
    );
};
