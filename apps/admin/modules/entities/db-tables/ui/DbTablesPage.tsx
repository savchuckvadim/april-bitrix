'use client';

import * as React from 'react';
import { SectionCard } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import { useDbTables } from '../lib/hooks/use-db-tables';
import { bytesLabel } from '../lib/db-tables-format';
import { DB_TABLES_TEXT, DB_TABLES_TOP } from '../consts/db-tables.consts';
import { DbCleanupCard } from './DbCleanupCard';
import { DbTablesTable } from './DbTablesTable';

/** Раздел «База данных»: что сколько весит и что можно очистить. */
export const DbTablesPage = () => {
    const overview = useDbTables();
    const [showAll, setShowAll] = React.useState(false);
    const data = overview.data;
    const visible = data ? (showAll ? data.tables : data.tables.slice(0, DB_TABLES_TOP)) : [];

    return (
        <div className="space-y-4 pb-8">
            <h1 className="text-3xl font-bold">{DB_TABLES_TEXT.title}</h1>

            {overview.isLoading && <p className="text-sm text-muted-foreground">Загрузка…</p>}
            {overview.isError && (
                <p className="text-sm text-destructive">
                    {DB_TABLES_TEXT.loadError}: {overview.error.message}
                </p>
            )}

            {data && (
                <>
                    {data.cleanupTargets.map(target => (
                        <DbCleanupCard key={target.target} target={target} />
                    ))}
                    <SectionCard
                        title={`Таблицы — всего ${bytesLabel(data.totalBytes)}`}
                        description="Сначала самые большие. Число строк MySQL хранит примерно; дата изменения — ориентир, после перезапуска базы она пустая."
                    >
                        <DbTablesTable tables={visible} totalBytes={data.totalBytes} />
                        {data.tables.length > DB_TABLES_TOP && (
                            <Button variant="ghost" className="mt-2" onClick={() => setShowAll(value => !value)}>
                                {showAll ? 'Свернуть' : `Показать все (${data.tables.length})`}
                            </Button>
                        )}
                    </SectionCard>
                </>
            )}
        </div>
    );
};
