'use client';

import { useState } from 'react';
import { AButton, AInput } from '@workspace/april-ui';
import { Label } from '@workspace/ui/components/label';
import { EmployeePicker } from '@/modules/entities/portal/employees';
import { CABINET_TEXT as TEXT } from '../../../consts/cabinet.const';
import { useInviteCabinetMember } from '../../../lib/hooks/use-cabinet';
import type { CabinetAddMember, CabinetPasswordLink } from '../../../model';

type Field = 'email' | 'firstName' | 'lastName';

const EMPTY: Record<Field, string> = {
    email: '',
    firstName: '',
    lastName: '',
};

/** Сотрудник Битрикс24 не выбран. */
const NO_EMPLOYEE = 0;
const EMPLOYEE_INPUT_ID = 'cabinet-member-employee';

interface CabinetAddMemberFormProps {
    portalId: number;
    onLink: (link: CabinetPasswordLink) => void;
}

/**
 * «Дать доступ»: человек получает учётку организации и доступ к кабинету
 * портала. Первый участник становится владельцем; «сразу владелец» —
 * передача прав April новому корневому пользователю.
 */
export const CabinetAddMemberForm = ({
    portalId,
    onLink,
}: CabinetAddMemberFormProps) => {
    const [form, setForm] = useState<Record<Field, string>>(EMPTY);
    const [employeeId, setEmployeeId] = useState(NO_EMPLOYEE);
    const [makeOwner, setMakeOwner] = useState(false);
    const invite = useInviteCabinetMember(portalId, result => {
        setForm(EMPTY);
        setEmployeeId(NO_EMPLOYEE);
        setMakeOwner(false);
        if (result.passwordLink) onLink(result.passwordLink);
    });

    const set = (name: Field, value: string) =>
        setForm(prev => ({ ...prev, [name]: value }));
    const ready =
        form.email.includes('@') &&
        form.firstName.trim().length > 0 &&
        form.lastName.trim().length > 0;

    const submit = () => {
        const payload: CabinetAddMember = {
            email: form.email.trim(),
            firstName: form.firstName.trim(),
            lastName: form.lastName.trim(),
            ...(employeeId > 0 ? { bitrixUserId: String(employeeId) } : {}),
            ...(makeOwner ? { makeOwner: true } : {}),
        };
        invite.mutate(payload);
    };

    const field = (name: Field, label: string) => (
        <AInput<Field>
            label={label}
            errorMessage={null}
            nameForHandler={name}
            value={form[name]}
            handleChange={set}
            handleOnFocus={() => undefined}
        />
    );

    return (
        <div className="flex flex-col gap-3">
            <h4 className="text-sm font-medium">{TEXT.addTitle}</h4>
            <p className="text-sm text-muted-foreground">{TEXT.addHint}</p>
            <div className="grid gap-3 md:grid-cols-2">
                {field('email', TEXT.email)}
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor={EMPLOYEE_INPUT_ID}>{TEXT.employee}</Label>
                    <EmployeePicker
                        portalId={portalId}
                        id={employeeId}
                        onChange={setEmployeeId}
                        allowNone
                        inputId={EMPLOYEE_INPUT_ID}
                    />
                </div>
                {field('lastName', TEXT.lastName)}
                {field('firstName', TEXT.firstName)}
            </div>
            <p className="text-xs text-muted-foreground">{TEXT.employeeHint}</p>
            <label className="flex items-center gap-2 text-sm">
                <input
                    type="checkbox"
                    checked={makeOwner}
                    onChange={event => setMakeOwner(event.target.checked)}
                />
                {TEXT.makeOwner}
            </label>
            <div className="w-48">
                <AButton
                    title={TEXT.add}
                    isActive={ready && !invite.isPending}
                    clickHendler={submit}
                />
            </div>
        </div>
    );
};
