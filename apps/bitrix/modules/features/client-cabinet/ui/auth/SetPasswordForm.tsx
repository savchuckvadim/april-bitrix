'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AButton, Spinner } from '@workspace/april-ui';
import { inspectPasswordLink } from '@workspace/bitrix';
import { useCabinetAction, useCabinetLoad } from '../../lib/cabinet-hooks';
import { setPasswordByLink } from '../../lib/cabinet-password.api';
import { PASSWORD_TEXT as TEXT } from '../../lib/cabinet-texts';
import { useNewPassword } from '../../lib/use-new-password';
import { AuthShell } from './AuthShell';
import { NewPasswordFields } from './NewPasswordFields';

/**
 * Пароль по ссылке из письма: первый (приглашение в кабинет) или новый
 * (восстановление). Ссылка одноразовая — после сохранения гаснет, а человек
 * сразу попадает в кабинет.
 */
export const SetPasswordForm = ({ token }: { token: string }) => {
    const router = useRouter();
    const link = useCabinetLoad(() => inspectPasswordLink(token), [token]);
    const action = useCabinetAction();
    const password = useNewPassword();
    const [done, setDone] = useState(false);

    const submit = async () => {
        const saved = await action.run(() =>
            setPasswordByLink(token, password.password),
        );
        if (saved?.signedIn) router.replace('/account');
        else if (saved) setDone(true);
    };

    if (link.loading) {
        return (
            <AuthShell title={TEXT.password}>
                <Spinner />
            </AuthShell>
        );
    }

    if (!link.data?.valid) {
        return (
            <AuthShell title="Ссылка не действует">
                <p className="text-sm">
                    Ссылка устарела или уже использована. Запросите новую — она
                    придёт на почту учётной записи.
                </p>
                <Link href="/auth/forgot-password" className="text-sm text-primary hover:underline">
                    Запросить новую ссылку
                </Link>
            </AuthShell>
        );
    }

    if (done) {
        return (
            <AuthShell title={TEXT.savedTitle}>
                <p className="text-sm">{TEXT.saved}</p>
                <Link href="/auth/login" className="text-sm text-primary hover:underline">
                    {TEXT.login}
                </Link>
            </AuthShell>
        );
    }

    const isSetup = link.data.purpose === 'setup';
    return (
        <AuthShell
            title={isSetup ? 'Пароль для кабинета April' : TEXT.newPassword}
            description={
                link.data.emailMasked
                    ? `Учётная запись: ${link.data.emailMasked}`
                    : undefined
            }
        >
            <NewPasswordFields
                label={TEXT.password}
                value={password}
                onFocus={action.clearError}
            />
            {action.error && <p className="text-sm text-destructive">{action.error}</p>}
            <AButton
                title={action.busy ? TEXT.saving : TEXT.save}
                isActive={!action.busy && password.ready}
                clickHendler={() => void submit()}
            />
        </AuthShell>
    );
};
