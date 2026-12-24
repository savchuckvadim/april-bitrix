'use client';

import { RadioGroup } from '@workspace/ui/components/radio-group';
import type { PresentationView } from '../lib/presentation-view.util';
import { PresentationAnswerOption } from './PresentationAnswerOption';
import { PresentationPicker } from './PresentationPicker';

export interface PresentationQuestionProps {
    view: PresentationView;
    onAnswer: (answer: boolean) => void;
    onSelect: (value: string) => void;
}

/**
 * «Да / Нет» на вопрос о презентации: «Да» с одной презентацией подписывает её
 * название, с несколькими даёт список выбора.
 */
export const PresentationQuestion = ({ view, onAnswer, onSelect }: PresentationQuestionProps) => (
    <div className="flex flex-col gap-2">
        <RadioGroup
            aria-label="Документы в продолжение презентации?"
            value={view.answer ? 'yes' : 'no'}
            onValueChange={value => onAnswer(value === 'yes')}
            className="grid-cols-2 gap-2"
        >
            <PresentationAnswerOption value="yes" title="Да" selected={view.answer} />
            <PresentationAnswerOption value="no" title="Нет" selected={!view.answer} />
        </RadioGroup>
        {view.singleLabel ? <p className="text-xs text-muted-foreground">Презентация: {view.singleLabel}</p> : null}
        {view.isPickerVisible ? (
            <PresentationPicker
                options={view.options}
                value={view.selectedValue}
                onChange={onSelect}
                hint={view.missingHint}
            />
        ) : null}
    </div>
);
