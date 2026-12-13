'use client';

import { cn } from '@workspace/ui/lib/utils';
import type { DigestReport } from '@/modules/entities/digest';
import { useDigestDataValue } from '../hooks/use-digest-data';
import { useDigestDrillState } from '../hooks/use-digest-drill-state';
import { useDigestTab } from '../hooks/use-digest-tab';
import { DigestDataProvider } from '../lib/digest-data.context';
import { DigestDrillProvider } from '../lib/digest-drill.context';
import { DigestLayoutProvider } from '../lib/digest-layout.context';
import { DigestDrillScreen } from '../digest-drill';
import { DigestSummary } from '../digest-summary';
import { DigestTabsBar } from '../digest-tabs';
import { DigestWidgets } from './DigestWidgets';

interface DigestBodyProps {
    report: DigestReport;
}

/**
 * Тело дайджеста: итоги дня всегда сверху, под ними подвкладки — «Всё»
 * (все виджеты сворачиваемыми карточками) или один виджет. Клик по числу
 * сотрудника открывает экран «что за числом» вместо этого вида; обычный вид
 * при этом только прячется, чтобы «назад» вернул его как был.
 */
export const DigestBody = ({ report }: DigestBodyProps) => {
    const value = useDigestDataValue(report);
    const { tab, setTab } = useDigestTab();
    const drill = useDigestDrillState();

    return (
        <DigestDataProvider value={value}>
            <DigestLayoutProvider
                value={{ mode: tab === 'all' ? 'all' : 'single', openTab: setTab }}
            >
                <DigestDrillProvider value={drill.controls}>
                    <div className={cn('space-y-4', drill.target && 'hidden')}>
                        <DigestSummary />
                        <DigestTabsBar tab={tab} onChange={setTab} />
                        <DigestWidgets tab={tab} />
                    </div>
                    {drill.target && (
                        <DigestDrillScreen target={drill.target} onBack={drill.closeDrill} />
                    )}
                </DigestDrillProvider>
            </DigestLayoutProvider>
        </DigestDataProvider>
    );
};
