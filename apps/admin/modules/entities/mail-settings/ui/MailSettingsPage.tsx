'use client';

import { HookNotice } from '@/modules/entities/hooks/ui/components/HookNotice';
import { russianApiErrorText } from '@/modules/entities/pbx/lib/api-error-text';
import { MAIL_ERROR_TEXT, MAIL_PAGE_TEXT as TEXT } from '../consts/mail-settings.const';
import { useMailSettings } from '../lib/hooks/use-mail-settings';
import { MailSettingsContent } from './MailSettingsContent';

/** «Настройки → Почта»: чем уходят письма April. */
export const MailSettingsPage = () => {
    const query = useMailSettings();

    if (query.isLoading) {
        return <p className="text-sm text-muted-foreground">{TEXT.loading}</p>;
    }
    if (!query.data) {
        return (
            <HookNotice
                tone="error"
                title={TEXT.loadError}
                message={russianApiErrorText(query.error, MAIL_ERROR_TEXT)}
            />
        );
    }

    return (
        <div className="space-y-4">
            <div className="space-y-1">
                <h1 className="text-xl font-semibold">{TEXT.title}</h1>
                <p className="text-sm text-muted-foreground">{TEXT.intro}</p>
            </div>
            <MailSettingsContent status={query.data} />
        </div>
    );
};
