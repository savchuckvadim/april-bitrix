'use client';

import { useMemo, useState } from 'react';
import { SectionNav } from '@workspace/april-ui';
import type { PortalViewOptions } from '@/modules/feature/portal-view';
import { REPORT_SETTINGS_TEXT } from '../consts/report-settings.texts';
import type { useReportSettingsForm } from '../hooks/use-report-settings-form';
import { defaultColumnRows } from '../lib/report-settings-default-columns';
import { lastChangeText } from '../lib/report-settings-format';
import {
    REPORT_SETTINGS_PERSONAL_SECTION,
    REPORT_SETTINGS_PLANS_SECTION,
    REPORT_SETTINGS_SUPERUSER_SECTION,
    isPortalSettingsSection,
    isReportSettingsSection,
    reportSettingsNavItems,
    type ReportSettingsSection,
} from '../lib/report-settings-sections';
import { ReportSettingsBadgesSection } from './ReportSettingsBadgesSection';
import { ReportSettingsCallViewSection } from './ReportSettingsCallViewSection';
import { ReportSettingsDefaultColumnsCard } from './ReportSettingsDefaultColumnsCard';
import { ReportSettingsFooter } from './ReportSettingsFooter';
import { ReportSettingsIndicatorsSection } from './ReportSettingsIndicatorsSection';
import { ReportSettingsMyTableSection } from './ReportSettingsMyTableSection';
import { ReportSettingsPlansSection } from './ReportSettingsPlansSection';
import { ReportSettingsReportSection } from './ReportSettingsReportSection';
import { ReportSettingsTableViewSection } from './ReportSettingsTableViewSection';

interface ReportSettingsFormProps {
    settings: ReturnType<typeof useReportSettingsForm>;
    options: PortalViewOptions;
    /** Доступные разделы (availableReportSettingsSections). */
    sections: readonly ReportSettingsSection[];
    /** Раздел при входе (из адреса или первый доступный). */
    initialSection: ReportSettingsSection;
}

/**
 * Форма настроек по разделам: слева список разделов, справа открытый раздел
 * на всю оставшуюся ширину, под ним строка «Сохранить». На узком экране
 * список разделов становится рядом кнопок над содержимым. Ширина ограничена
 * только на очень широких окнах — в окне портала страница занята целиком.
 *
 * Форма одна на все разделы: переключение раздела несохранённые правки не
 * теряет, «Сохранить» сохраняет всё сразу. Список разделов прилипает под
 * шапкой страницы, пока прокручивается длинный раздел.
 */
export const ReportSettingsForm = ({
    settings,
    options,
    sections,
    initialSection,
}: ReportSettingsFormProps) => {
    const [section, setSection] = useState<ReportSettingsSection>(initialSection);
    const navItems = useMemo(() => reportSettingsNavItems(sections), [sections]);
    const { portal, form, canEditTableView } = settings;

    return (
        <div className="flex max-w-[1600px] flex-col gap-4 md:flex-row md:gap-6">
            <SectionNav
                items={navItems}
                current={section}
                onSelect={code => {
                    if (isReportSettingsSection(code)) setSection(code);
                }}
                ariaLabel={REPORT_SETTINGS_TEXT.sections.navLabel}
                className="md:sticky md:top-20 md:w-60 md:shrink-0 md:self-start"
            />
            <div className="min-w-0 flex-1 space-y-4">
                {section === 'report' && (
                    <ReportSettingsReportSection
                        tabs={options.tabs}
                        hiddenTabs={form.hiddenTabs}
                        chartsEnabled={form.chartsEnabled}
                        onTabChange={settings.setTabVisible}
                        onChartsChange={settings.setChartsEnabled}
                    />
                )}
                {section === 'calls' && (
                    <ReportSettingsBadgesSection
                        options={options}
                        form={form}
                        canTurnOff={settings.canTurnBadgeOff}
                        onChange={settings.setBadgeMain}
                        onReset={settings.resetBadges}
                    />
                )}
                {section === 'indicators' && (
                    <ReportSettingsIndicatorsSection
                        indicators={options.indicators}
                        form={form}
                        breakdownsCatalog={options}
                        breakdowns={settings.breakdowns}
                        onLabelChange={settings.setLabel}
                        onLabelReset={settings.resetLabel}
                        onDueChange={settings.setDueEnabled}
                        onDecisionCallsChange={settings.setDecisionCallsEnabled}
                        onAirtimeChange={settings.setAirtimeMerged}
                        onSwitchChange={settings.setPlanColumnsSwitch}
                        onPlanColumnShown={settings.setPlanColumnShown}
                    />
                )}
                {section === 'callView' && (
                    <ReportSettingsCallViewSection
                        callView={form.callView}
                        onChange={settings.setCallView}
                    />
                )}
                {section === REPORT_SETTINGS_PLANS_SECTION && <ReportSettingsPlansSection />}
                {section === REPORT_SETTINGS_SUPERUSER_SECTION && canEditTableView && (
                    <ReportSettingsTableViewSection
                        form={form}
                        onModeChange={settings.setTableHeaderMode}
                        onGroupsChange={settings.setTableGroups}
                    >
                        <ReportSettingsDefaultColumnsCard
                            rows={defaultColumnRows(options.indicators, form)}
                            actions={settings.defaultColumns}
                            appliedAt={portal.view.columnsForAllAt}
                            saving={portal.saving}
                        />
                    </ReportSettingsTableViewSection>
                )}
                {section === REPORT_SETTINGS_PERSONAL_SECTION && (
                    <ReportSettingsMyTableSection
                        indicators={options.indicators}
                        editorsOnlyNote={!settings.canEdit}
                    />
                )}
                {/* Личный раздел сохраняется сразу; строка «Сохранить» — для
                    настроек портала (видна и тут, если в других разделах
                    остались несохранённые правки). */}
                {(isPortalSettingsSection(section) || settings.dirty) && (
                    <ReportSettingsFooter
                        dirty={settings.dirty}
                        saving={portal.saving}
                        saved={settings.saved}
                        error={portal.error}
                        lastChange={lastChangeText(portal.view)}
                        onSave={settings.save}
                    />
                )}
            </div>
        </div>
    );
};
