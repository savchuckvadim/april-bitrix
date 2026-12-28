'use client';

import { TemplateShopScreen } from '@/modules/widgets/template-shop';
import { useTemplateSettings } from '../hooks/use-template-settings';
import { LazyAlertSettingsScreen, LazyInvoiceTemplatesScreen } from './lazy';
import { TemplateSettingsTabs } from './TemplateSettingsTabs';

/**
 * Настройки: витрина шаблонов КП, шаблоны счетов и личная строгость предупреждений.
 * Каждый раздел сам рисует заголовок, переключатель разделов стоит над ним.
 */
export const TemplateSettingsScreen = () => {
    const settings = useTemplateSettings();
    const tabs = <TemplateSettingsTabs value={settings.tab} onChange={settings.setTab} />;

    switch (settings.tab) {
        case 'invoice':
            return <LazyInvoiceTemplatesScreen tabs={tabs} />;
        case 'alerts':
            return <LazyAlertSettingsScreen tabs={tabs} />;
        default:
            return <TemplateShopScreen tabs={tabs} />;
    }
};
