'use client';

import { AlertCircle, Check, Loader2, Lock, type LucideIcon } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@workspace/ui/components/tabs';
import { cn } from '@workspace/ui/lib/utils';
import {
    DATA_IMPORT_STEPS,
    DATA_IMPORT_TEXT,
    importStepState,
    isDataImportStep,
    type DataImportStatus,
    type DataImportStep,
    type DataImportStepState,
} from '@/modules/entities/data-import';

interface ImportStepsProps {
    step: DataImportStep;
    status: DataImportStatus;
    onChange: (step: DataImportStep) => void;
}

const T = DATA_IMPORT_TEXT.steps;

const STATE_ICON: Readonly<Record<DataImportStepState, { icon: LucideIcon; className: string } | null>> = {
    done: { icon: Check, className: 'text-success' },
    running: { icon: Loader2, className: 'animate-spin text-primary' },
    problem: { icon: AlertCircle, className: 'text-destructive' },
    locked: { icon: Lock, className: '' },
    todo: null,
};

/**
 * Вкладки-шаги открытой загрузки. Закрытый шаг приглушён, но нажимается:
 * карточка сама объясняет, чего не хватает.
 */
export const ImportSteps = ({ step, status, onChange }: ImportStepsProps) => (
    <Tabs value={step} onValueChange={value => isDataImportStep(value) && onChange(value)}>
        <TabsList aria-label={T.ariaLabel} className="h-auto max-w-full flex-wrap justify-start">
            {DATA_IMPORT_STEPS.map((item, index) => {
                const state = importStepState(item, status);
                const view = STATE_ICON[state];
                return (
                    <TabsTrigger
                        key={item}
                        value={item}
                        className={cn('gap-1 text-xs', state === 'locked' && 'opacity-60')}
                    >
                        {index + 1}. {T.labels[item]}
                        {view && <view.icon aria-hidden className={cn('size-3.5', view.className)} />}
                        <span className="sr-only">, {T.states[state]}</span>
                    </TabsTrigger>
                );
            })}
        </TabsList>
    </Tabs>
);
