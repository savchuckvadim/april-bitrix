'use client';

import { Label } from '@workspace/ui/components/label';
import { RadioGroup, RadioGroupItem } from '@workspace/ui/components/radio-group';
import type { ExistingServiceDeal, HandoverMode } from '@/modules/entities/service-handover';
import { existingDealNote, handoverTargetOptions } from '../lib/handover-view.util';

export interface HandoverTargetChoiceProps {
    deal: ExistingServiceDeal;
    mode: HandoverMode;
    disabled: boolean;
    onChange: (mode: HandoverMode) => void;
}

/** Сервисная сделка уже есть: обновить её или создать новую. */
export const HandoverTargetChoice = ({ deal, mode, disabled, onChange }: HandoverTargetChoiceProps) => (
    <div className="space-y-2 rounded-md border p-3">
        <Label id="handover-target-label">Сервисная сделка</Label>
        <p className="text-xs text-muted-foreground">{existingDealNote(deal)}</p>
        <RadioGroup
            aria-labelledby="handover-target-label"
            value={mode}
            disabled={disabled}
            onValueChange={value => onChange(value as HandoverMode)}
            className="gap-2"
        >
            {handoverTargetOptions(deal).map(option => (
                <label key={option.mode} className="flex items-start gap-2 text-sm">
                    <RadioGroupItem value={option.mode} className="mt-0.5" />
                    <span className="min-w-0">
                        <span className="break-words">{option.label}</span>
                        <span className="block text-xs text-muted-foreground">{option.hint}</span>
                    </span>
                </label>
            ))}
        </RadioGroup>
    </div>
);
