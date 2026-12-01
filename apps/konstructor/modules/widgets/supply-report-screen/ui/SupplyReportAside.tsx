'use client';

import { SectionCard } from '@workspace/april-ui/surfaces';
import { BuildSummary } from '@/modules/features/build-summary';
import { ComplectModeSelect } from '@/modules/features/complect-mode-select';
import { ProviderChoice } from '@/modules/features/provider-select';
import { SupplyReportFormatSelect, SupplyReportGenerateButton } from '@/modules/features/supply-report-form';
import { SupplyReadinessList } from './SupplyReadinessList';

/**
 * Правая колонка отчёта о поставке: сводка сборки, под ней чек-лист готовности
 * (по блокам «заполнено N из M», клик ведёт к блоку) и блоки итога над кнопкой
 * «Сформировать отчёт». Каждый блок над кнопкой самостоятелен: сам решает,
 * показываться ли (выбор вариантов виден при двух и более незакрытых вариантах,
 * формат «Word / PDF» виден всегда, поставщик при выборе из нескольких), и
 * занимает свою строку колонки через общий отступ. Новый блок ставится в этот
 * список рядом с выбором вариантов и поставщиком, остальное не меняется; новая
 * строка чек-листа добавляется в buildSupplyReadiness. Галка «Запустить процесс
 * поставки» стоит в кнопке отчёта.
 */
export const SupplyReportAside = () => (
    <SectionCard
        title="Сборка"
        tone="complect"
        accent
        footer={
            <div className="flex w-full flex-col gap-3">
                <ComplectModeSelect />
                <SupplyReportFormatSelect />
                <ProviderChoice />
                <SupplyReportGenerateButton />
            </div>
        }
    >
        <BuildSummary collapsible />
        <SupplyReadinessList />
    </SectionCard>
);
