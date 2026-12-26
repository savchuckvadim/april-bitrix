'use client';

import { AButton } from '@workspace/april-ui';
import { useStartForm } from '@/modules/entities/connect/lib/hooks/use-start-form';
import { initialStartForm } from '@/modules/entities/connect/lib/start-form';
import type { StartConnectionResult } from '@/modules/entities/connect/model';
import { StartOwnerFields } from '@/modules/entities/connect/ui/StartConnectionForm/components/StartOwnerFields';
import { OWNER_TEXT as TEXT } from '../../../consts/owner.const';

interface OwnerCreateFormProps {
    portalId: number;
    clientId: number;
    domain: string;
    /** На портале уже есть люди: владельцем можно сделать одного из них. */
    hasPeople: boolean;
    onStarted: (result: StartConnectionResult) => void;
}

/**
 * Владельца ещё нет — завести. Организация и портал известны, поэтому от
 * формы подключения здесь только поля владельца, а отказы не о них — под
 * формой.
 */
export const OwnerCreateForm = ({
    portalId,
    clientId,
    domain,
    hasPeople,
    onStarted,
}: OwnerCreateFormProps) => {
    const state = useStartForm(initialStartForm(clientId, domain), onStarted);
    const { errors, formError, submit, isBusy } = state;
    const error = formError ?? errors.client ?? errors.domain;

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
                <h3 className="text-sm font-medium">{TEXT.createTitle}</h3>
                {hasPeople && (
                    <p className="text-sm text-muted-foreground">
                        {TEXT.createHint}
                    </p>
                )}
            </div>
            <StartOwnerFields state={state} portalId={portalId} />
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="w-56">
                <AButton
                    title={isBusy ? TEXT.creating : TEXT.create}
                    isActive={!isBusy}
                    clickHendler={submit}
                />
            </div>
        </div>
    );
};
