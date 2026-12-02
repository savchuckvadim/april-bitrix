'use client';

import { Info } from 'lucide-react';
import { SectionCard } from '@workspace/april-ui';
import { EmptyState } from '@workspace/april-ui/feedback';
import { SwitchField } from '@workspace/april-ui/fields';
import {
    isCallViewMode,
    isCallViewRecommendations,
    type CallViewSettings,
} from '@/modules/entities/call-view';
import { REPORT_SETTINGS_CALL_VIEW_TEXT as T } from '../consts/report-settings-call-view.texts';
import { REPORT_SETTINGS_TEXT } from '../consts/report-settings.texts';
import {
    CALL_VIEW_MODE_OPTIONS,
    CALL_VIEW_RECOMMENDATION_OPTIONS,
    CALL_VIEW_SWITCHES,
    callViewSwitchPatch,
} from '../lib/report-settings-call-view';
import { ReportSettingsCallViewChoice } from './ReportSettingsCallViewChoice';
import { ReportSettingsSectionHead } from './ReportSettingsSectionHead';

const SECTION = REPORT_SETTINGS_TEXT.sections.callView;

interface ReportSettingsCallViewSectionProps {
    /** Вид разбора из формы; null — сервер этих настроек ещё не знает. */
    callView: CallViewSettings | null;
    onChange: (patch: Partial<CallViewSettings>) => void;
}

/**
 * Раздел «Вид разбора звонка»: раскладка и кому рекомендации — выбором из
 * вариантов, что скрыть — переключателями; у каждого строка о том, что
 * сотрудник перестанет видеть. Сервер этих настроек не знает (старая версия)
 * — вместо переключателей пометка.
 */
export const ReportSettingsCallViewSection = ({
    callView,
    onChange,
}: ReportSettingsCallViewSectionProps) => (
    <div className="space-y-4">
        <ReportSettingsSectionHead title={SECTION.title} description={SECTION.description} />
        {callView === null ? (
            <EmptyState icon={Info} title={T.oldServer} />
        ) : (
            <div className="grid items-start gap-4 lg:grid-cols-2">
                <SectionCard title={T.layoutCard} density="compact">
                    <div className="space-y-3">
                        <ReportSettingsCallViewChoice
                            label={T.mode.label}
                            hint={T.mode.hint}
                            options={CALL_VIEW_MODE_OPTIONS}
                            value={callView.mode}
                            onChange={value => isCallViewMode(value) && onChange({ mode: value })}
                        />
                        <ReportSettingsCallViewChoice
                            label={T.recommendations.label}
                            hint={T.recommendations.hint}
                            note={
                                callView.recommendations === 'leaders'
                                    ? T.recommendations.leadersHint
                                    : undefined
                            }
                            options={CALL_VIEW_RECOMMENDATION_OPTIONS}
                            value={callView.recommendations}
                            onChange={value =>
                                isCallViewRecommendations(value) &&
                                onChange({ recommendations: value })
                            }
                        />
                    </div>
                </SectionCard>
                <SectionCard title={T.blocksCard} density="compact">
                    <div className="space-y-2">
                        {CALL_VIEW_SWITCHES.map(flag => (
                            <SwitchField
                                key={flag}
                                id={`report-settings-call-view-${flag}`}
                                label={T[flag].label}
                                hint={T[flag].hint}
                                checked={callView[flag]}
                                onChange={checked => onChange(callViewSwitchPatch(flag, checked))}
                            />
                        ))}
                    </div>
                </SectionCard>
            </div>
        )}
    </div>
);
