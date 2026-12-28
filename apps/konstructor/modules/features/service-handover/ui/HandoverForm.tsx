'use client';

import { Input } from '@workspace/ui/components/input';
import { Label } from '@workspace/ui/components/label';
import type { HandoverPrepared } from '@/modules/entities/service-handover';
import { BlockerNote } from '@/modules/shared/ui/BlockerNote/BlockerNote';
import { serviceDealCheckNote } from '../lib/handover-view.util';
import type { HandoverForm as HandoverFormValues } from '../model/types';
import { ArmIdsField } from './ArmIdsField';
import { HandoverTargetChoice } from './HandoverTargetChoice';
import { ServiceManagerField } from './ServiceManagerField';

export interface HandoverFormProps {
    prepared: HandoverPrepared;
    form: HandoverFormValues;
    /** Идёт отправка: поля закрыты */
    disabled: boolean;
    rpaWarning: string | null;
    onChange: (patch: Partial<HandoverFormValues>) => void;
}

/** Поля окна передачи: менеджер ОС, рег. лист компании, id комплектов, куда передавать. */
export const HandoverForm = ({ prepared, form, disabled, rpaWarning, onChange }: HandoverFormProps) => (
    <div className="flex flex-col gap-4">
        <ServiceManagerField value={form.manager} disabled={disabled} onChange={manager => onChange({ manager })} />
        <div className="space-y-1.5">
            <Label htmlFor="handover-registration-list">Рег. лист</Label>
            <Input
                id="handover-registration-list"
                value={form.registrationList}
                disabled={disabled}
                autoComplete="off"
                onChange={event => onChange({ registrationList: event.target.value })}
            />
            <p className="text-xs text-muted-foreground">
                Один на компанию. Пустое поле оставит в компании то, что записано сейчас.
            </p>
        </div>
        <ArmIdsField ids={form.armIds} disabled={disabled} onChange={armIds => onChange({ armIds })} />
        {prepared.existingServiceDeal ? (
            <HandoverTargetChoice
                deal={prepared.existingServiceDeal}
                mode={form.mode}
                disabled={disabled}
                onChange={mode => onChange({ mode })}
            />
        ) : null}
        <BlockerNote reason={serviceDealCheckNote(prepared)} />
        <BlockerNote reason={rpaWarning} />
    </div>
);
