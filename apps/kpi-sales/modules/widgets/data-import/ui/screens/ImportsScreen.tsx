'use client';

import type { DataImportContext, DataImportListResult } from '@/modules/feature/data-import';
import { ImportsCard } from '../list/ImportsCard';

interface ImportsScreenProps {
    context: DataImportContext;
    list: DataImportListResult;
    onOpen: (importId: string) => void;
    onNew: () => void;
}

/** Экран «Список»: загрузки портала и начало новой. */
export const ImportsScreen = (props: ImportsScreenProps) => <ImportsCard {...props} />;
