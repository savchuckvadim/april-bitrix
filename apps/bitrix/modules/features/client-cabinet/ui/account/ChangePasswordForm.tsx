'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AButton, AInput } from '@workspace/april-ui';
import { useCabinetAction } from '../../lib/cabinet-hooks';
import { changePassword } from '../../lib/cabinet-password.api';
import { PASSWORD_TEXT as TEXT } from '../../lib/cabinet-texts';
import { useNewPassword } from '../../lib/use-new-password';
import { NewPasswordFields } from '../auth/NewPasswordFields';

interface ChangePasswordFormProps {
    onChanged: () => void;
    onCancel: () => void;
}

/** Смена пароля: текущий и новый с повтором. Сессия остаётся открытой. */
export const ChangePasswordForm = ({ onChanged, onCancel }: ChangePasswordFormProps) => {
    const action = useCabinetAction();
    const [current, setCurrent] = useState('');
    const next = useNewPassword();

    const submit = async () => {
        if (await action.run(() => changePassword(current, next.password))) {
            onChanged();
        }
    };

    return (
        <div className="flex max-w-md flex-col gap-4">
            <AInput<'current'>
                label={TEXT.current}
                type="password"
                autoComplete="current-password"
                errorMessage={null}
                nameForHandler="current"
                value={current}
                handleChange={(_name, value) => setCurrent(value)}
                handleOnFocus={action.clearError}
            />
            <NewPasswordFields
                label={TEXT.newPassword}
                value={next}
                onFocus={action.clearError}
            />
            {action.error && <p className="text-sm text-destructive">{action.error}</p>}
            <div className="flex flex-wrap items-center gap-3">
                <AButton
                    title={action.busy ? TEXT.saving : TEXT.save}
                    isActive={!action.busy && current.length > 0 && next.ready}
                    clickHendler={() => void submit()}
                />
                <AButton title={TEXT.cancel} color="grey" clickHendler={onCancel} />
                <Link href="/auth/forgot-password" className="text-sm text-primary hover:underline">
                    {TEXT.forgot}
                </Link>
            </div>
        </div>
    );
};
