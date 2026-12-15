'use client';

import { Settings } from 'lucide-react';
import { HeaderAction } from '@/modules/shared';
import { PORTAL_VIEW_TEXT } from '../consts/portal-view.texts';
import { useCanEditPortalView } from '../hooks/use-portal-view';
import { reportSettingsHref, type ReportSettingsFrom } from '../lib/report-settings-nav';

interface ReportSettingsLinkProps {
    /**
     * С какой страницы открывают настройки: туда вернёт стрелка «назад» в
     * шапке настроек. По умолчанию — из отчёта.
     */
    from?: ReportSettingsFrom;
    /**
     * Видна всем сотрудникам: кто не меняет настройки портала, открывает
     * только личный раздел «Моя таблица» (вид таблиц отчёта). По умолчанию —
     * только тем, кто может менять настройки.
     */
    forEveryone?: boolean;
}

/**
 * Кнопка-иконка «Настройки отчёта» в шапке: ведёт на страницу настроек.
 * Видна тому, кто может менять настройки (руководитель группы и выше,
 * суперпользователь) и не в режиме «Смотреть как…»; с forEveryone — всем
 * (остальным страница показывает только личный раздел).
 */
export const ReportSettingsLink = ({
    from = 'report',
    forEveryone = false,
}: ReportSettingsLinkProps) => {
    const canEdit = useCanEditPortalView();
    if (!canEdit && !forEveryone) return null;

    return (
        <HeaderAction
            icon={Settings}
            label={PORTAL_VIEW_TEXT.settingsLink}
            hint={canEdit ? PORTAL_VIEW_TEXT.settingsHint : PORTAL_VIEW_TEXT.settingsPersonalHint}
            href={reportSettingsHref(from)}
        />
    );
};
