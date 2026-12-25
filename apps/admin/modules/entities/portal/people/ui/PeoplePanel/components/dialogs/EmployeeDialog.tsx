'use client';

import { useState } from 'react';
import { AButton } from '@workspace/april-ui';
import { Label } from '@workspace/ui/components/label';
import { EmployeePicker } from '@/modules/entities/portal/employees';
import { EMPLOYEE_DIALOG_TEXT as TEXT } from '../../../../consts/person-actions.const';
import { memberName, personName } from '../../../../lib/view/person.view';
import type { Person } from '../../../../model';
import { PeopleDialogFrame } from './PeopleDialogFrame';

/** Так список сотрудников обозначает «никто». */
const NOBODY = 0;
const INPUT_ID = 'people-employee';

interface EmployeeDialogProps {
    portalId: number;
    person: Person;
    isSaving: boolean;
    /** null — убрать связь. */
    onSave: (bitrixUserId: string | null) => void;
    onClose: () => void;
}

/** Связать учётку с сотрудником Битрикс24, сменить его или убрать связь. */
export const EmployeeDialog = ({
    portalId,
    person,
    isSaving,
    onSave,
    onClose,
}: EmployeeDialogProps) => {
    const current = Number(person.bitrixUserId ?? NOBODY);
    const [employeeId, setEmployeeId] = useState(current);
    const account =
        (person.member && memberName(person.member)) || personName(person);

    return (
        <PeopleDialogFrame
            title={TEXT.title}
            description={TEXT.description(account)}
            isBusy={isSaving}
            onClose={onClose}
            footer={
                <>
                    <AButton
                        title={TEXT.cancel}
                        size="small"
                        color="grey"
                        isActive={!isSaving}
                        clickHendler={onClose}
                    />
                    <AButton
                        title={isSaving ? TEXT.saving : TEXT.save}
                        size="small"
                        isActive={!isSaving && employeeId !== current}
                        clickHendler={() =>
                            onSave(
                                employeeId === NOBODY
                                    ? null
                                    : String(employeeId),
                            )
                        }
                    />
                </>
            }
        >
            <div className="flex flex-col gap-1.5">
                <Label htmlFor={INPUT_ID}>{TEXT.label}</Label>
                <EmployeePicker
                    portalId={portalId}
                    id={employeeId}
                    onChange={setEmployeeId}
                    allowNone
                    disabled={isSaving}
                    inputId={INPUT_ID}
                />
                {current !== NOBODY && (
                    <p className="text-xs text-muted-foreground">
                        {TEXT.removeHint}
                    </p>
                )}
            </div>
        </PeopleDialogFrame>
    );
};
