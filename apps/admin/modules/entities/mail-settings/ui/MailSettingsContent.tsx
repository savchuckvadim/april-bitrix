'use client';

import { useMailForm } from '../lib/hooks/use-mail-form';
import type { MailSettingsStatus } from '../model';
import { MailFormCard } from './MailFormCard';
import { MailResetButton } from './MailResetButton';
import { MailStatusCard } from './MailStatusCard';
import { MailTestCard } from './MailTestCard';

/** Загруженные настройки: состояние, форма и тестовое письмо. */
export const MailSettingsContent = ({ status }: { status: MailSettingsStatus }) => {
    const state = useMailForm(status);
    return (
        <>
            <MailStatusCard status={status} />
            <MailFormCard
                state={state}
                extra={
                    status.source === 'admin' ? (
                        <MailResetButton
                            envAvailable={status.envAvailable}
                            onDone={state.clear}
                        />
                    ) : null
                }
            />
            <MailTestCard configured={status.configured} dirty={state.dirty} />
        </>
    );
};
