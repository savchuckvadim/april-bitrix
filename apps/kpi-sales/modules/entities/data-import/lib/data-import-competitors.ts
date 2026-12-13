import type { DataImportPreview, DataImportPreviewCompany } from '../model/types';
import { DATA_IMPORT_PREVIEW_TEXT } from './data-import-preview.texts';

type Competitor = DataImportPreviewCompany['competitors'][number];
type CompetitorsSummary = DataImportPreview['competitors'];

const T = DATA_IMPORT_PREVIEW_TEXT.competitors;

/** Строка сводки конкурентов: «Консультант+ — комплект «Проф» — 2 строки». */
export interface CompetitorSummaryLine {
    key: string;
    text: string;
    /** Не распознали — уйдёт в «Другое». */
    unrecognized: boolean;
}

/** Сводка конкурентов строками: распознанные с комплектами, затем нераспознанные. */
export const competitorSummaryLines = (summary: CompetitorsSummary): CompetitorSummaryLine[] => [
    ...summary.recognized.map(item => ({
        key: `${item.brand}|${item.kit ?? ''}`,
        text: [item.brandTitle, item.kit ? T.kit(item.kit) : null, T.rows(item.count)]
            .filter((part): part is string => Boolean(part))
            .join(' — '),
        unrecognized: false,
    })),
    ...summary.unrecognized.map(item => ({
        key: `raw|${item.raw}`,
        text: `«${item.raw}» — ${T.unrecognized} — ${T.rows(item.count)}`,
        unrecognized: true,
    })),
];

/**
 * Названия брендов по коду — из сводки предпросмотра (у компаний в ответе
 * только код бренда, а коды на экран не идут).
 */
export const competitorBrandTitles = (summary: CompetitorsSummary): ReadonlyMap<string, string> =>
    new Map(summary.recognized.map(item => [item.brand, item.brandTitle]));

/**
 * Конкурент компании для ячейки: «Консультант+ / Проф»; не распознан —
 * «Другое»; название бренда неизвестно — исходный текст.
 */
export const competitorLabel = (titles: ReadonlyMap<string, string>, competitor: Competitor): string => {
    const brand = competitor.recognized ? (titles.get(competitor.brand) ?? null) : T.other;
    if (!brand) return competitor.raw;
    return competitor.kit ? `${brand} / ${competitor.kit}` : brand;
};
