'use client';

import { AButton } from '@workspace/april-ui';
import { ToneBadge } from '@workspace/april-ui/badges';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { CABINET_GUIDE_LOCAL_APP_HREF } from '@/modules/entities/cabinet-guide/consts/cabinet-guide.const';
import { GuideLink } from '@/modules/shared/ui/guide';
import {
    CONNECTION_TEXT as TEXT,
    connectionLinks,
} from '../../../consts/connection.const';
import {
    connectionProgress,
    type ConnectionFlowState,
    type ConnectionStepView,
} from '../../../lib/view/connection-flow.view';
import type { ConnectionFlow } from '../../../model';
import { WizardLoadState } from './WizardLoadState';

interface WizardHeaderProps {
    portalId: number;
    state: ConnectionFlowState;
    steps: readonly ConnectionStepView[];
    flow: ConnectionFlow | null;
    error: unknown;
    isFetching: boolean;
    onRefresh: () => void;
}

/** Шапка мастера: какой портал, чей он, сколько готово и «Обновить статус». */
export const WizardHeader = ({
    portalId,
    state,
    steps,
    flow,
    error,
    isFetching,
    onRefresh,
}: WizardHeaderProps) => {
    const progress = connectionProgress(steps);
    const allDone = progress !== null && progress.done === progress.total;

    return (
        <SectionCard
            title={flow?.domain ?? TEXT.title}
            description={
                flow ? (flow.client?.name ?? TEXT.noClient) : undefined
            }
            actions={
                progress && (
                    <ToneBadge tone={allDone ? 'success' : 'warning'}>
                        {TEXT.progress(progress.done, progress.total)}
                    </ToneBadge>
                )
            }
        >
            <WizardLoadState state={state} error={error} />
            {allDone && <p className="text-sm">{TEXT.allDone}</p>}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <div className="w-44">
                    <AButton
                        title={isFetching ? TEXT.refreshing : TEXT.refresh}
                        size="small"
                        color="grey"
                        isActive={!isFetching}
                        clickHendler={onRefresh}
                    />
                </div>
                <GuideLink
                    link={{
                        title: TEXT.guideLink,
                        href: CABINET_GUIDE_LOCAL_APP_HREF,
                    }}
                />
                {state !== 'not_found' && (
                    <GuideLink
                        link={{
                            title: TEXT.portalLink,
                            href: connectionLinks.portal(portalId),
                        }}
                    />
                )}
                <GuideLink
                    link={{
                        title: TEXT.boardLink,
                        href: connectionLinks.board,
                    }}
                />
            </div>
        </SectionCard>
    );
};
