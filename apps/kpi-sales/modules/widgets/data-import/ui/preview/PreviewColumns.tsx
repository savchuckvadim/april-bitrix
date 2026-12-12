'use client';

import { ToneBadge } from '@workspace/april-ui';
import { DATA_IMPORT_TEXT, type DataImportUpload } from '@/modules/entities/data-import';
import { TextList } from '../common/TextList';

const T = DATA_IMPORT_TEXT.preview;

/** Колонки файла: какие распознаны (заголовок → колонка шаблона) и какие нет. */
export const PreviewColumns = ({ columns }: { columns: DataImportUpload['columns'] }) => (
    <div className="space-y-2">
        <h4 className="text-sm font-medium">{T.columns}</h4>
        <div className="flex flex-wrap gap-1">
            <span className="mr-1 text-xs text-muted-foreground">{T.recognized}:</span>
            {columns.recognized.map(column => (
                <ToneBadge
                    key={`${column.key}-${column.header}`}
                    tone="success"
                    variant="soft"
                    title={column.header !== column.title ? column.header : undefined}
                >
                    {column.title}
                </ToneBadge>
            ))}
        </div>
        {columns.unrecognized.length > 0 && (
            <div className="flex flex-wrap gap-1">
                <span className="mr-1 text-xs text-muted-foreground">{T.unrecognized}:</span>
                {columns.unrecognized.map(header => (
                    <ToneBadge key={header} tone="warning" variant="outline">
                        {header}
                    </ToneBadge>
                ))}
            </div>
        )}
        <TextList title={T.columnsWarnings} items={columns.warnings} tone="warning" />
    </div>
);
