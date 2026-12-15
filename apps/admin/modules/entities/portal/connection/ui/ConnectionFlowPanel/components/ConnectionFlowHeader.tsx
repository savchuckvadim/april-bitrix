'use client';

import { AButton, SectionCard, ToneBadge } from '@workspace/april-ui';
import { CABINET_GUIDE_PATH } from '@/modules/entities/cabinet-guide';
import { getApiErrorMessage } from '@/modules/entities/pbx/lib/api-error';
import { GuideLink } from '@/modules/shared/ui/guide';
import { CONNECTION_TEXT as TEXT } from '../../../consts/connection.const';
import {
    connectionProgress,
    type ConnectionFlowState,
    type ConnectionStepView,
} from '../../../lib/view/connection-flow.view';

interface ConnectionFlowHeaderProps {
    state: ConnectionFlowState;
    steps: ConnectionStepView[];
    error: unknown;
    isFetching: boolean;
    onRefresh: () => void;
}

/** Шапка вкладки: как идти по шагам, инструкция, «Обновить статус», итог и сбой загрузки. */
export const ConnectionFlowHeader = ({
    state,
    steps,
    error,
    isFetching,
    onRefresh,
}: ConnectionFlowHeaderProps) => {
    const progress = connectionProgress(steps);

    return (
        <SectionCard
            title={TEXT.title}
            actions={
                progress && (
                    <ToneBadge tone={progress.done === progress.total ? 'success' : 'warning'}>
                        {TEXT.progress(progress.done, progress.total)}
                    </ToneBadge>
                )
            }
        >
            <div className="flex flex-col gap-1 text-sm text-muted-foreground">
                {TEXT.intro.map(line => (
                    <p key={line}>{line}</p>
                ))}
            </div>
            <div className="flex flex-wrap items-center gap-4">
                <div className="w-44">
                    <AButton
                        title={isFetching ? TEXT.refreshing : TEXT.refresh}
                        size="small"
                        isActive={!isFetching}
                        clickHendler={onRefresh}
                    />
                </div>
                <GuideLink link={{ title: TEXT.guideLink, href: CABINET_GUIDE_PATH }} />
            </div>
            {state === 'loading' && <p className="text-sm text-muted-foreground">{TEXT.loading}</p>}
            {state === 'outdated' && (
                <div className="text-sm">
                    <p className="text-warning">{TEXT.outdated}</p>
                    <p className="text-muted-foreground">{TEXT.fallbackHint}</p>
                </div>
            )}
            {state === 'failed' && (
                <div className="text-sm">
                    <p className="text-destructive">
                        {TEXT.failed}: {getApiErrorMessage(error)}
                    </p>
                    <p className="text-muted-foreground">{TEXT.fallbackHint}</p>
                </div>
            )}
        </SectionCard>
    );
};
