'use client';

import { useRef } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { SectionCard } from '@workspace/april-ui';
import {
    DATA_IMPORT_FILE_ACCEPT,
    DATA_IMPORT_TEXT,
    dataImportUploadAccess,
    type DataImportUpload,
} from '@/modules/entities/data-import';
import {
    useDataImportTemplate,
    useDataImportUpload,
    type DataImportContext,
} from '@/modules/feature/data-import';
import { ActionButton } from '../common/ActionButton';
import { NoteText } from '../common/NoteText';

interface UploadCardProps {
    context: DataImportContext;
    onUploaded: (upload: DataImportUpload) => void;
}

const T = DATA_IMPORT_TEXT.upload;

/**
 * Новая загрузка: шаблон и файл. «Проверить файл» отправляет таблицу на разбор —
 * в Битрикс ничего не пишется. В «Смотреть как…» загрузка выключена.
 */
export const UploadCard = ({ context, onUploaded }: UploadCardProps) => {
    const template = useDataImportTemplate();
    const upload = useDataImportUpload(context.actor);
    const inputRef = useRef<HTMLInputElement>(null);
    const access = dataImportUploadAccess(context.viewer);

    const submit = async () => {
        const result = await upload.submit();
        if (!result) return;
        if (inputRef.current) inputRef.current.value = '';
        onUploaded(result);
    };

    return (
        <SectionCard title={T.title} description={T.description}>
            <div className="flex flex-wrap items-center gap-2">
                <ActionButton
                    variant="outline"
                    pending={template.downloading === 'xlsx'}
                    onClick={() => void template.download('xlsx')}
                >
                    <Download className="size-3.5" />
                    {T.template}
                </ActionButton>
                <ActionButton
                    variant="outline"
                    pending={template.downloading === 'csv'}
                    onClick={() => void template.download('csv')}
                >
                    <Download className="size-3.5" />
                    {T.templateCsv}
                </ActionButton>
                <input
                    ref={inputRef}
                    type="file"
                    accept={DATA_IMPORT_FILE_ACCEPT}
                    className="hidden"
                    onChange={event => upload.pick(event.target.files?.[0] ?? null)}
                />
                <ActionButton
                    variant="outline"
                    disabledReason={access.reason}
                    disabled={upload.uploading}
                    onClick={() => inputRef.current?.click()}
                >
                    <FileSpreadsheet className="size-3.5" />
                    {T.pick}
                </ActionButton>
                <span className="max-w-64 truncate text-xs text-muted-foreground">
                    {upload.file?.name ?? T.noFile}
                </span>
                <ActionButton
                    pending={upload.uploading}
                    disabledReason={access.reason}
                    disabled={!upload.file || upload.error !== null || !context.actor}
                    onClick={() => void submit()}
                >
                    {upload.uploading ? T.uploading : T.submit}
                </ActionButton>
            </div>
            {template.error && <NoteText kind="error" className="mt-2">{template.error}</NoteText>}
            {upload.error && <NoteText kind="error" className="mt-2">{upload.error}</NoteText>}
        </SectionCard>
    );
};
