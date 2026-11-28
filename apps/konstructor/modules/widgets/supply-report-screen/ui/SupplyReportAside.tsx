'use client';

import { SectionCard } from '@workspace/april-ui/surfaces';
import { BuildSummary } from '@/modules/features/build-summary';
import { ComplectModeSelect } from '@/modules/features/complect-mode-select';
import { ProviderChoice } from '@/modules/features/provider-select';
import { SupplyReportGenerateButton } from '@/modules/features/supply-report-form';

/**
 * Правая колонка отчёта о поставке: сводка сборки и под ней блоки итога над
 * кнопкой «Сформировать отчёт». Каждый блок самостоятелен: сам решает,
 * показываться ли (выбор вариантов виден при двух и более незакрытых вариантах,
 * поставщик при выборе из нескольких), и занимает свою строку колонки через
 * общий отступ. Новый блок (например, «Контакты») ставится в этот список
 * рядом с выбором вариантов и поставщиком, остальное не меняется.
 */
export const SupplyReportAside = () => (
    <SectionCard
        title="Сборка"
        tone="complect"
        accent
        footer={
            <div className="flex w-full flex-col gap-3">
                <ComplectModeSelect />
                <ProviderChoice />
                <SupplyReportGenerateButton />
            </div>
        }
    >
        <BuildSummary />
    </SectionCard>
);
