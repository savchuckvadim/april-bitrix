'use client';

import { UserRound } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { Label } from '@workspace/ui/components/label';
import { useServiceManagerPick } from '../hooks/use-service-manager-pick';
import type { ServiceManager } from '../model/types';

export interface ServiceManagerFieldProps {
    value: ServiceManager | null;
    disabled: boolean;
    onChange: (manager: ServiceManager) => void;
}

/** «Менеджер ОС»: обязательное поле, сотрудник выбирается в окне Битрикса. */
export const ServiceManagerField = ({ value, disabled, onChange }: ServiceManagerFieldProps) => {
    const manager = useServiceManagerPick(onChange);

    return (
        <div className="space-y-1.5">
            <Label id="handover-manager-label">
                Менеджер ОС <span className="text-destructive">*</span>
            </Label>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                {value ? (
                    <div className="min-w-0 text-sm">
                        <span className="font-medium">{value.name}</span>
                        {value.position ? (
                            <span className="block text-xs text-muted-foreground">{value.position}</span>
                        ) : null}
                    </div>
                ) : null}
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-describedby="handover-manager-label"
                    disabled={disabled}
                    onClick={() => void manager.pick()}
                >
                    <UserRound aria-hidden className="size-4" />
                    {value ? 'Изменить' : 'Выбрать сотрудника'}
                </Button>
            </div>
            <p className="text-xs text-muted-foreground">
                {manager.note ?? 'Станет ответственным за сервисную сделку, компанию и контакты.'}
            </p>
        </div>
    );
};
