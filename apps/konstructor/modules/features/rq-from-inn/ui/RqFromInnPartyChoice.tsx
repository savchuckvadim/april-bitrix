'use client';

import { Label } from '@workspace/ui/components/label';
import { RadioGroup, RadioGroupItem } from '@workspace/ui/components/radio-group';
import type { RqFromInnPartyItem } from '../lib/rq-from-inn-view.util';

export interface RqFromInnPartyChoiceProps {
    choices: readonly RqFromInnPartyItem[];
    value: string;
    disabled: boolean;
    onChange: (value: string) => void;
}

/** По ИНН несколько записей (головная и филиалы): менеджер выбирает, чьи данные взять. */
export const RqFromInnPartyChoice = ({ choices, value, disabled, onChange }: RqFromInnPartyChoiceProps) => (
    <div className="space-y-2">
        <Label id="rq-from-inn-party-label">Найдено несколько записей, выберите нужную</Label>
        <RadioGroup
            aria-labelledby="rq-from-inn-party-label"
            value={value}
            disabled={disabled}
            onValueChange={onChange}
            className="gap-2"
        >
            {choices.map(choice => (
                <label key={choice.value} className="flex items-start gap-2 text-sm">
                    <RadioGroupItem value={choice.value} className="mt-0.5" />
                    <span className="space-y-0.5">
                        <span className="block">{choice.title}</span>
                        {choice.meta ? <span className="block text-xs text-muted-foreground">{choice.meta}</span> : null}
                    </span>
                </label>
            ))}
        </RadioGroup>
    </div>
);
