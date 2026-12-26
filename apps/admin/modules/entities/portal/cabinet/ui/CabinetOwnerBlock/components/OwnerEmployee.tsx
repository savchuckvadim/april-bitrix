'use client';

import { useState } from 'react';
import { AButton } from '@workspace/april-ui';
import { Label } from '@workspace/ui/components/label';
import { NO_EMPLOYEE } from '@/modules/entities/connect/model';
import { useCanPickEmployee } from '@/modules/entities/portal/connection/lib/hooks/use-can-pick-employee';
import { EmployeePicker } from '@/modules/entities/portal/employees';
import { useUpdatePerson } from '@/modules/entities/portal/people/lib/hooks/use-person-actions';
import { OWNER_TEXT as TEXT } from '../../../consts/owner.const';
import type { CabinetMember } from '../../../model';

const INPUT_ID = 'cabinet-owner-employee';

interface OwnerEmployeeProps {
    portalId: number;
    owner: CabinetMember;
}

/**
 * Кто владелец в Битрикс24: выбрать, сменить или убрать связь. Без вебхука
 * портал список сотрудников не отдаст — тогда только слова, как есть сейчас.
 */
export const OwnerEmployee = ({ portalId, owner }: OwnerEmployeeProps) => {
    const { id: membershipId, bitrixUserId } = owner;
    const current = Number(bitrixUserId ?? NO_EMPLOYEE);
    const [employeeId, setEmployeeId] = useState(current);
    const canPick = useCanPickEmployee(portalId);
    const update = useUpdatePerson(portalId);

    if (!canPick) {
        return (
            <p className="text-xs text-muted-foreground">
                {bitrixUserId === null
                    ? TEXT.employeeLater
                    : TEXT.employeeLinked(bitrixUserId)}
            </p>
        );
    }

    const save = () =>
        update.mutate({
            membershipId,
            payload: {
                bitrixUserId:
                    employeeId === NO_EMPLOYEE ? null : String(employeeId),
            },
        });

    return (
        <div className="flex flex-col gap-1.5">
            <Label htmlFor={INPUT_ID}>{TEXT.employee}</Label>
            <EmployeePicker
                portalId={portalId}
                id={employeeId}
                onChange={setEmployeeId}
                allowNone
                disabled={update.isPending}
                inputId={INPUT_ID}
            />
            {employeeId === NO_EMPLOYEE && (
                <p className="text-xs text-warning">{TEXT.employeeHint}</p>
            )}
            {employeeId !== current && (
                <div className="w-48">
                    <AButton
                        title={
                            update.isPending
                                ? TEXT.employeeSaving
                                : TEXT.employeeSave
                        }
                        size="small"
                        isActive={!update.isPending}
                        clickHendler={save}
                    />
                </div>
            )}
        </div>
    );
};
