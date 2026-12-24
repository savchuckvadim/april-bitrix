'use client';

import { ArrowLeft } from 'lucide-react';
import { IconAction } from '@workspace/april-ui';
import { DATA_IMPORT_TEXT } from '@/modules/entities/data-import';

/** Стрелка «назад» в шапке раздела: к списку загрузок. */
export const DataImportBack = ({ onClick }: { onClick: () => void }) => (
    <IconAction
        icon={ArrowLeft}
        label={DATA_IMPORT_TEXT.steps.toList}
        onClick={onClick}
        size="md"
        side="bottom"
        align="start"
        className="ml-1 text-primary hover:text-primary/80"
    />
);
