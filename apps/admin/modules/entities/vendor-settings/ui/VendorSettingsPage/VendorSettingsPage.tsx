'use client';

import { getApiErrorMessage } from '@/modules/entities/pbx/lib/api-error';
import { HookNotice } from '@/modules/entities/hooks/ui/components/HookNotice';
import { useVendorSettings } from '../../lib/hooks/use-vendor-settings';
import { MAIL_GROUP, VENDOR_SETTINGS_TEXT, WIDGETS_GROUP } from '../../model';
import { MailSettingsLinkCard } from '../components/MailSettingsLinkCard';
import { VendorSettingGroupCard } from '../components/VendorSettingGroupCard';
import { WidgetsPageLinkCard } from '../components/WidgetsPageLinkCard';

/**
 * Раздел «Настройки April»: прокси за рубеж и ключи AI-сервисов уровня
 * April. Состав, описания и инструкции приходят с бэка — фронт показывает
 * группы и даёт сохранить или очистить каждое значение отдельно. Почта
 * (сохраняется целиком) и виджеты — на своих страницах, здесь ссылки.
 */
export const VendorSettingsPage = () => {
    const query = useVendorSettings();

    if (query.isLoading) {
        return (
            <p className="text-sm text-muted-foreground">{VENDOR_SETTINGS_TEXT.loading}</p>
        );
    }
    if (query.isError || !query.data) {
        return (
            <HookNotice
                tone="error"
                title={VENDOR_SETTINGS_TEXT.loadError}
                message={getApiErrorMessage(query.error)}
            />
        );
    }

    return (
        <div className="space-y-4">
            <div className="space-y-1">
                <h1 className="text-xl font-semibold">{VENDOR_SETTINGS_TEXT.title}</h1>
                <p className="text-sm text-muted-foreground">{VENDOR_SETTINGS_TEXT.intro}</p>
            </div>
            {query.data.groups.map((group) =>
                group.group === MAIL_GROUP ? null : group.group === WIDGETS_GROUP ? (
                    <WidgetsPageLinkCard
                        key={group.group}
                        group={group}
                        secretMask={query.data.secretMask}
                    />
                ) : (
                    <VendorSettingGroupCard
                        key={group.group}
                        group={group}
                        secretMask={query.data.secretMask}
                    />
                ),
            )}
            <MailSettingsLinkCard />
        </div>
    );
};
