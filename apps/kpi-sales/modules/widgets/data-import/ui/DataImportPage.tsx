'use client';

import { useCallback, useEffect, useState } from 'react';
import { ShieldOff } from 'lucide-react';
import { EmptyState, Spinner } from '@workspace/april-ui';
import {
    DATA_IMPORT_TEXT,
    type DataImportUpload,
    type DataImportWsEvent,
} from '@/modules/entities/data-import';
import {
    useCanOpenDataImport,
    useDataImportContext,
    useDataImportList,
    useDataImportSession,
    useDataImportWs,
    useSelectedImport,
} from '@/modules/feature/data-import';
import { NoteText } from './common/NoteText';
import { DataImportFrame } from './DataImportFrame';
import { ImportsCard } from './list/ImportsCard';
import { UploadCard } from './upload/UploadCard';
import { ImportWorkspace } from './workspace/ImportWorkspace';

/**
 * Раздел «Загрузка данных»: шаблон и файл → предпросмотр → проверка дублей →
 * запись в Битрикс; ниже — все загрузки портала. Открытая загрузка — в адресе.
 * Ход проверки, записи и отката приходит по WS (комната портала) — одна
 * подписка на страницу раздаёт события списку и открытой загрузке.
 */
export const DataImportPage = () => {
    const canOpen = useCanOpenDataImport();
    const context = useDataImportContext();
    const { importId, select } = useSelectedImport();
    const list = useDataImportList(context.actor);
    const session = useDataImportSession(importId, context.actor);
    const [uploads, setUploads] = useState<Record<string, DataImportUpload>>({});

    const { applyEvent: applyToList, refresh: refreshList } = list;
    const { applyEvent: applyToSession, refresh: refreshSession } = session;
    const onWsEvent = useCallback(
        (event: DataImportWsEvent) => {
            applyToList(event);
            applyToSession(event);
        },
        [applyToList, applyToSession],
    );
    useDataImportWs(canOpen ? context.domain : null, onWsEvent);

    // Состояние открытой загрузки сменилось (команда, событие, опрос) — строка
    // в списке тоже: перечитываем список и без WS.
    const openStatus = session.state?.session.status ?? null;
    useEffect(() => {
        if (openStatus) refreshList();
    }, [openStatus, refreshList]);

    const onUploaded = (upload: DataImportUpload) => {
        setUploads(prev => ({ ...prev, [upload.importId]: upload }));
        select(upload.importId);
        refreshList();
    };

    if (!context.ready) {
        return (
            <DataImportFrame>
                <div className="flex justify-center py-10">
                    <Spinner />
                </div>
            </DataImportFrame>
        );
    }
    if (!canOpen) {
        return (
            <DataImportFrame>
                <EmptyState
                    icon={ShieldOff}
                    title={DATA_IMPORT_TEXT.noAccess.title}
                    description={DATA_IMPORT_TEXT.noAccess.description}
                    layout="section"
                />
            </DataImportFrame>
        );
    }

    return (
        <DataImportFrame>
            <div className="space-y-4">
                {context.viewer.isViewAs && <NoteText kind="warning">{DATA_IMPORT_TEXT.viewAs}</NoteText>}
                <UploadCard context={context} onUploaded={onUploaded} />
                {importId && (
                    <ImportWorkspace
                        importId={importId}
                        context={context}
                        session={session}
                        upload={uploads[importId] ?? null}
                        imports={list.items}
                        onOpen={select}
                    />
                )}
                <ImportsCard
                    context={context}
                    list={list}
                    openId={importId}
                    onOpen={select}
                    onChanged={changedId => {
                        if (changedId === importId) refreshSession();
                    }}
                />
            </div>
        </DataImportFrame>
    );
};
