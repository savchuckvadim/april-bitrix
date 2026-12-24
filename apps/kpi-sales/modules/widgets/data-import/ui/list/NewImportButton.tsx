'use client';

import { Plus } from 'lucide-react';
import {
    DATA_IMPORT_TEXT,
    dataImportUploadAccess,
    type DataImportViewer,
} from '@/modules/entities/data-import';
import { ActionButton } from '../common/ActionButton';

interface NewImportButtonProps {
    viewer: DataImportViewer;
    onClick: () => void;
}

/** «Новая загрузка»; в «Смотреть как…» выключена с причиной. */
export const NewImportButton = ({ viewer, onClick }: NewImportButtonProps) => (
    <ActionButton disabledReason={dataImportUploadAccess(viewer).reason} onClick={onClick}>
        <Plus className="size-3.5" />
        {DATA_IMPORT_TEXT.list.newImport}
    </ActionButton>
);
