'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
    DATA_IMPORT_STEPS,
    DATA_IMPORT_TEXT,
    type DataImportStep,
} from '@/modules/entities/data-import';
import { ActionButton } from '../common/ActionButton';

interface ImportStepFooterProps {
    step: DataImportStep;
    onStep: (step: DataImportStep) => void;
    onList: () => void;
}

const T = DATA_IMPORT_TEXT.steps;

/** Низ шага: «Назад» к прошлому и «Далее»; на последнем — к списку загрузок. */
export const ImportStepFooter = ({ step, onStep, onList }: ImportStepFooterProps) => {
    const index = DATA_IMPORT_STEPS.indexOf(step);
    const previous = DATA_IMPORT_STEPS[index - 1];
    const next = DATA_IMPORT_STEPS[index + 1];
    return (
        <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
                {previous && (
                    <ActionButton variant="outline" onClick={() => onStep(previous)}>
                        <ArrowLeft className="size-3.5" />
                        {T.back}
                    </ActionButton>
                )}
            </div>
            {next ? (
                <ActionButton variant="outline" onClick={() => onStep(next)}>
                    {T.next(T.labels[next])}
                    <ArrowRight className="size-3.5" />
                </ActionButton>
            ) : (
                <ActionButton variant="outline" onClick={onList}>
                    {T.toList}
                </ActionButton>
            )}
        </div>
    );
};
