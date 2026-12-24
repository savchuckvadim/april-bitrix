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
    useDataImportRoute,
    useDataImportSession,
    useDataImportWs,
} from '@/modules/feature/data-import';
import { NoteText } from './common/NoteText';
import { DataImportBack } from './DataImportBack';
import { DataImportFrame } from './DataImportFrame';
import { CurrentImportScreen } from './screens/CurrentImportScreen';
import { ImportsScreen } from './screens/ImportsScreen';
import { NewImportScreen } from './screens/NewImportScreen';

/**
 * Раздел «Загрузка данных»: три экрана по адресу — список загрузок, новая
 * загрузка и открытая (шаги: что в файле → проверка дублей → запись). Ход
 * проверки, записи и отката приходит по WS (комната портала) — одна
 * подписка на страницу раздаёт события списку и открытой загрузке.
 */
export const DataImportPage = () => {
    const canOpen = useCanOpenDataImport();
    const context = useDataImportContext();
    const { route, openList, openNew, openImport, setStep } = useDataImportRoute();
    const importId = route.screen === 'current' ? route.importId : null;
    const list = useDataImportList(context.actor);
    const session = useDataImportSession(importId, context.actor);
    const [uploads, setUploads] = useState<Record<string, DataImportUpload>>({});

    const { applyEvent: applyToList, refresh: refreshList } = list;
    const { applyEvent: applyToSession } = session;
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
        openImport(upload.importId, 'file');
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
        <DataImportFrame
            back={route.screen === 'list' ? undefined : <DataImportBack onClick={openList} />}
        >
            <div className="space-y-4">
                {context.viewer.isViewAs && <NoteText kind="warning">{DATA_IMPORT_TEXT.viewAs}</NoteText>}
                {route.screen === 'list' && (
                    <ImportsScreen context={context} list={list} onOpen={openImport} onNew={openNew} />
                )}
                {route.screen === 'new' && <NewImportScreen context={context} onUploaded={onUploaded} />}
                {route.screen === 'current' && (
                    <CurrentImportScreen
                        // Другая загрузка — локальное состояние экрана с нуля.
                        key={route.importId}
                        importId={route.importId}
                        step={route.step}
                        context={context}
                        session={session}
                        upload={uploads[route.importId] ?? null}
                        imports={list.items}
                        onStep={setStep}
                        onOpen={openImport}
                        onList={openList}
                    />
                )}
            </div>
        </DataImportFrame>
    );
};
