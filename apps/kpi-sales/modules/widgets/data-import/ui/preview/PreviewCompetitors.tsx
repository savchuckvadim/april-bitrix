'use client';

import { ToneBadge } from '@workspace/april-ui';
import { DATA_IMPORT_TEXT, formatImportCount, type DataImportUpload } from '@/modules/entities/data-import';

const T = DATA_IMPORT_TEXT.preview;

/** Конкуренты: распознанные бренды с комплектами и нераспознанные написания с частотами. */
export const PreviewCompetitors = ({ competitors }: { competitors: DataImportUpload['competitors'] }) => {
    if (competitors.recognized.length === 0 && competitors.unrecognized.length === 0) return null;
    return (
        <div className="space-y-2">
            <h4 className="text-sm font-medium">{T.competitors}</h4>
            {competitors.recognized.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                    <span className="mr-1 text-xs text-muted-foreground">
                        {T.competitorsRecognized} ({formatImportCount(competitors.recognizedRows)}):
                    </span>
                    {competitors.recognized.map(item => (
                        <ToneBadge key={`${item.brand}-${item.kit ?? ''}`} tone="neutral" variant="outline">
                            {item.kit ? `${item.brandTitle} / ${item.kit}` : item.brandTitle} ·{' '}
                            {formatImportCount(item.count)}
                        </ToneBadge>
                    ))}
                </div>
            )}
            {competitors.unrecognized.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                    <span className="mr-1 text-xs text-muted-foreground">
                        {T.competitorsUnrecognized} ({formatImportCount(competitors.unrecognizedRows)}):
                    </span>
                    {competitors.unrecognized.map(item => (
                        <ToneBadge key={item.raw} tone="warning" variant="outline">
                            {item.raw} · {formatImportCount(item.count)}
                        </ToneBadge>
                    ))}
                </div>
            )}
        </div>
    );
};
