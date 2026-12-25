'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AButton, Spinner } from '@workspace/april-ui';
import { useCabinetAction, useCabinetLoad } from '../../lib/cabinet-hooks';
import { CONFIRM_EMAIL_TEXT as TEXT } from '../../lib/cabinet-texts';
import {
    confirmEmailState,
    confirmErrorText,
} from '../../lib/confirm-email-state';
import {
    confirmEmail,
    inspectConfirmEmailLink,
} from '../../lib/confirm-email.api';
import { AuthShell } from './AuthShell';

/**
 * Подтверждение почты по ссылке из письма. Открытие страницы ничего не
 * подтверждает — только кнопка.
 */
export const ConfirmEmailForm = ({ token }: { token: string }) => {
    const link = useCabinetLoad(() => inspectConfirmEmailLink(token), [token]);
    const action = useCabinetAction();
    const [confirmed, setConfirmed] = useState(false);
    const state = confirmEmailState({
        loading: link.loading,
        link: link.data,
        confirmed,
    });

    const submit = async () => {
        if (await action.run(() => confirmEmail(token))) {
            setConfirmed(true);
        } else {
            // Ссылка могла погаснуть, пока страница была открыта.
            link.reload();
        }
    };

    switch (state.kind) {
        case 'loading':
            return (
                <AuthShell title={TEXT.loadingTitle}>
                    <Spinner />
                </AuthShell>
            );
        case 'failed':
            return (
                <AuthShell title={TEXT.failedTitle}>
                    <p className="text-sm">{TEXT.failed}</p>
                    <AButton title={TEXT.retry} clickHendler={link.reload} />
                </AuthShell>
            );
        case 'invalid':
            return (
                <AuthShell title={TEXT.invalidTitle}>
                    <p className="text-sm">{TEXT.invalid}</p>
                </AuthShell>
            );
        case 'confirmed':
            return (
                <AuthShell title={TEXT.confirmedTitle}>
                    <p className="text-sm">{TEXT.confirmed}</p>
                    <Link
                        href="/auth/login"
                        className="text-sm text-primary hover:underline"
                    >
                        {TEXT.login}
                    </Link>
                </AuthShell>
            );
        case 'ready': {
            const error = confirmErrorText(action.error);
            return (
                <AuthShell title={TEXT.readyTitle}>
                    <p className="text-sm">{TEXT.ready(state.emailMasked)}</p>
                    {error && (
                        <p className="text-sm text-destructive">{error}</p>
                    )}
                    <AButton
                        title={action.busy ? TEXT.confirming : TEXT.confirm}
                        isActive={!action.busy}
                        clickHendler={() => void submit()}
                    />
                </AuthShell>
            );
        }
    }
};
