'use client';

import {
    competitorLabel,
    DATA_IMPORT_PREVIEW_TEXT,
    type DataImportPreviewCompany,
} from '@/modules/entities/data-import';

interface CompetitorsCellProps {
    /** Нет поля — старая загрузка. */
    competitors: DataImportPreviewCompany['competitors'] | undefined;
    /** Названия брендов конкурентов по коду. */
    brandTitles: ReadonlyMap<string, string>;
}

/** Конкуренты компании или контакта: подпись и исходный текст из файла. */
export const CompetitorsCell = ({ competitors, brandTitles }: CompetitorsCellProps) => {
    if (!competitors?.length) return <>{DATA_IMPORT_PREVIEW_TEXT.empty}</>;
    return (
        <>
            {competitors.map(competitor => (
                <div key={competitor.raw}>
                    {competitorLabel(brandTitles, competitor)}
                    <div className="text-[11px] text-muted-foreground">«{competitor.raw}»</div>
                </div>
            ))}
        </>
    );
};
