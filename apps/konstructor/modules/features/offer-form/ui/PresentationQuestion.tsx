'use client';

import { RadioGroup, RadioGroupItem } from '@workspace/ui/components/radio-group';
import type { PresentationView } from '../lib/presentation-view.util';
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
            className="flex gap-4"
        >
            <label className="flex items-center gap-2 text-sm">
                <RadioGroupItem value="yes" />
                Да
            </label>
            <label className="flex items-center gap-2 text-sm">
                <RadioGroupItem value="no" />
                Нет
            </label>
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
