'use client';

import type { DataImportUpload } from '@/modules/entities/data-import';
import type { DataImportContext } from '@/modules/feature/data-import';
import { UploadCard } from '../upload/UploadCard';

interface NewImportScreenProps {
    context: DataImportContext;
    onUploaded: (upload: DataImportUpload) => void;
}

/** Экран «Новая загрузка»: шаблон и файл. */
export const NewImportScreen = (props: NewImportScreenProps) => <UploadCard {...props} />;
