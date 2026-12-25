'use client';

import { AButton } from '@workspace/april-ui';
import { FeaturesSummary } from '@/modules/entities/portal/features';
import { GuideLink } from '@/modules/shared/ui/guide';
import {
    CONNECTION_TEXT as TEXT,
    connectionLinks,
} from '../../../consts/connection.const';
import { useEntitiesMark } from '../../../lib/hooks/use-entities-mark';
import { entitiesMarkAction } from '../../../lib/view/connection-wizard.view';
import type { ConnectionOrigin, ConnectionStepStatus } from '../../../model';

interface ConnectionEntitiesStepProps {
    portalId: number;
    status: ConnectionStepStatus | null;
    origin: ConnectionOrigin | null;
}

/**
 * Шаг «Поля, смарт-процессы и справочники»: ставятся на вкладке портала. У
 * портала, заведённого в админке, готовность отмечает человек. Внизу —
 * сколько возможностей портала уже готово.
 */
export const ConnectionEntitiesStep = ({
    portalId,
    status,
    origin,
}: ConnectionEntitiesStepProps) => {
    const mark = useEntitiesMark(portalId);
    const action = entitiesMarkAction(origin, status);

    return (
        <div className="flex flex-col gap-3">
            <p className="text-sm">{TEXT.entitiesText}</p>
            <GuideLink
                link={{
                    title: TEXT.entitiesLink,
                    href: connectionLinks.entities(portalId),
                }}
            />
            {action && (
                <div className="flex flex-col gap-2">
                    <p className="text-xs text-muted-foreground">
                        {TEXT.entitiesMarkHint}
                    </p>
                    <div className="w-56">
                        <AButton
                            title={
                                action === 'mark'
                                    ? TEXT.entitiesMark
                                    : TEXT.entitiesUnmark
                            }
                            size="small"
                            color={action === 'mark' ? undefined : 'grey'}
                            isActive={!mark.isPending}
                            clickHendler={() => mark.mutate(action === 'mark')}
                        />
                    </div>
                </div>
            )}
            <FeaturesSummary portalId={portalId} />
        </div>
    );
};
