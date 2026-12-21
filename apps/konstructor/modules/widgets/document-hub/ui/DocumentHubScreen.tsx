'use client';

import { PackageOpen } from 'lucide-react';
import { ActionTile } from '@workspace/april-ui/actions';
import { EmptyState } from '@workspace/april-ui/feedback';
import { Button } from '@workspace/ui/components/button';
import { BuildSummary } from '@/modules/features/build-summary';
import { InvoiceIssueButton } from '@/modules/features/invoice-issue';
import { FlowBackButton, FlowSummary } from '@/modules/features/flow-summary';
import { ServicePeriodSwitch } from '@/modules/features/service-period';
import { Screen, ScreenHeader, ScreenSplit } from '@/modules/shared';
import { useDocumentHub } from '../hooks/use-document-hub';
import { CompositionDefaultNotice } from './CompositionDefaultNotice';

/**
 * Хаб сделки / шаг 4: выбор документа, справа — сводка сборки. Пока менеджер
 * выбирает тип документа, в итоге нет кнопок: «Далее» на последнем шаге некуда
 * вести, «Назад» стоит в заголовке, а сохранение сделки живёт на шаге «Цены».
 */
export const DocumentHubScreen = () => {
    const hub = useDocumentHub();

    if (!hub.hasMainRow) {
        return (
            <Screen width="narrow">
                <EmptyState
                    icon={PackageOpen}
                    title="Сборки ещё нет"
                    description="Документ делается по собранному комплекту и ценам."
                    actions={<Button onClick={hub.toCreate}>Начать сборку</Button>}
                />
            </Screen>
        );
    }

    return (
        <Screen>
            <ScreenHeader
                title="Документ"
                description="Проверьте сборку и выберите, какой документ сделать."
                actions={
                    <>
                        <ServicePeriodSwitch />
                        <InvoiceIssueButton variant="outline" />
                        <FlowBackButton />
                    </>
                }
            />
            <ScreenSplit
                aside={
                    <FlowSummary title="Сборка" showBack={false} showNext={false}>
                        <BuildSummary />
                    </FlowSummary>
                }
            >
                <div className="flex flex-col gap-4">
                    {hub.isCompositionDefault ? <CompositionDefaultNotice onOpen={hub.toComplect} /> : null}
                    {hub.compositionWarnings.length ? (
                        <div className="rounded-md bg-warning/10 px-3 py-2 text-xs text-warning" role="status">
                            {hub.compositionWarnings.map(message => (
                                <div key={message}>{message}</div>
                            ))}
                        </div>
                    ) : null}
                    <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                        {hub.documents.map(document => (
                            <ActionTile
                                key={document.kind}
                                icon={document.icon}
                                tone="complect"
                                title={document.title}
                                description={document.description}
                                onClick={() => hub.openDocument(document.kind)}
                            />
                        ))}
                    </div>
                </div>
            </ScreenSplit>
        </Screen>
    );
};
