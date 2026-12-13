'use client';

import { SectionCard } from '@workspace/april-ui/surfaces';
import { Button } from '@workspace/ui/components/button';
import { Input } from '@workspace/ui/components/input';
import { useOnecCatalogImport } from '../../lib/hooks';
import { OnecImportReport } from '../OnecImportReport';

export interface OnecCatalogImportProps {
    portalId: number;
}

/**
 * Загрузка выгрузки бухгалтера: выбрать файл, проверить (отчёт без
 * записи), сохранить. Исчезнувшие из выгрузки элементы помечаются
 * удалёнными и остаются в базе вместе с соответствиями.
 */
export function OnecCatalogImport({ portalId }: OnecCatalogImportProps) {
    const importer = useOnecCatalogImport(portalId);

    return (
        <SectionCard
            title="Загрузить выгрузку"
            description="JSON из 1С со справочниками. Сначала проверка: отчёт покажет, что изменится, и ничего не запишет."
        >
            <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-2">
                    <Input
                        key={importer.inputKey}
                        type="file"
                        accept=".json,application/json"
                        className="max-w-sm"
                        disabled={importer.running !== null}
                        onChange={event => importer.selectFile(event.target.files?.[0] ?? null)}
                    />
                    <Button
                        type="button"
                        variant="outline"
                        disabled={!importer.canCheck}
                        onClick={importer.check}
                    >
                        {importer.running === 'check' ? 'Проверяем…' : 'Проверить'}
                    </Button>
                    <Button
                        type="button"
                        disabled={!importer.canApply}
                        onClick={importer.apply}
                    >
                        {importer.running === 'apply' ? 'Сохраняем…' : 'Сохранить'}
                    </Button>
                    {importer.file && (
                        <Button
                            type="button"
                            variant="ghost"
                            disabled={importer.running !== null}
                            onClick={importer.clearFile}
                        >
                            Убрать файл
                        </Button>
                    )}
                </div>
                <p className="text-xs text-muted-foreground">{importer.hint}</p>
                {importer.report && (
                    <OnecImportReport report={importer.report} applied={importer.applied} />
                )}
            </div>
        </SectionCard>
    );
}
