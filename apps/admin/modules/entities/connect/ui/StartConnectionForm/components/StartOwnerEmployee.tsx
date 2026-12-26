'use client';

import { Label } from '@workspace/ui/components/label';
import { useCanPickEmployee } from '@/modules/entities/portal/connection/lib/hooks/use-can-pick-employee';
import { EmployeePicker } from '@/modules/entities/portal/employees';
import { START_OWNER_TEXT as TEXT } from '../../../consts/start.const';
import type { StartFormState } from '../../../lib/hooks/use-start-form';

const INPUT_ID = 'connect-owner-employee';

interface StartOwnerEmployeeProps {
    portalId: number;
    state: StartFormState;
}

/**
 * Кто владелец в Битрикс24. Без вебхука портал список сотрудников не отдаст —
 * тогда поля нет, а связать можно позже, на шаге «Владелец».
 */
export const StartOwnerEmployee = ({
    portalId,
    state,
}: StartOwnerEmployeeProps) => {
    const { form, errors, change } = state;
    const canPick = useCanPickEmployee(portalId);
    if (!canPick) return null;

    return (
        <div className="flex flex-col gap-1.5">
            <Label htmlFor={INPUT_ID}>{TEXT.employee}</Label>
            <EmployeePicker
                portalId={portalId}
                id={form.ownerEmployee}
                onChange={ownerEmployee =>
                    change({ ownerEmployee }, 'ownerEmployee')
                }
                allowNone
                inputId={INPUT_ID}
            />
            {errors.ownerEmployee ? (
                <p className="text-sm text-destructive">
                    {errors.ownerEmployee}
                </p>
            ) : (
                <p className="text-xs text-muted-foreground">
                    {TEXT.employeeHint}
                </p>
            )}
        </div>
    );
};
