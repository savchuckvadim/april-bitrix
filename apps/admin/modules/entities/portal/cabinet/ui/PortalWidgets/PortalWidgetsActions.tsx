'use client';

import { useState } from 'react';
import { AButton } from '@workspace/april-ui';
import { ConfirmDialog } from '@/modules/shared/ui/confirm-dialog';
import { PORTAL_WIDGETS_TEXT as TEXT } from '../../consts/portal-widgets.const';
import type { PortalWidgetsState } from '../../lib/hooks/use-portal-widgets';
import {
    changeQuestion,
    type WidgetChoiceGroup,
} from '../../lib/view/portal-widgets.view';

interface PortalWidgetsActionsProps {
    state: PortalWidgetsState;
    groups: readonly WidgetChoiceGroup[];
}

type Question = 'apply' | 'reinstall';

/** «Обновить» и «Переустановить»; перед видимым сотрудникам — вопрос. */
export const PortalWidgetsActions = ({
    state,
    groups,
}: PortalWidgetsActionsProps) => {
    const [question, setQuestion] = useState<Question | null>(null);
    const { changed, canRefresh, isPending } = state;

    const applyTitle = !changed
        ? TEXT.refresh
        : canRefresh
          ? TEXT.apply
          : TEXT.save;
    const askFirst = changed && canRefresh;
    const reinstalling = question === 'reinstall';

    return (
        <div className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-2">
                <div>
                    <AButton
                        title={isPending ? TEXT.working : applyTitle}
                        size="small"
                        isActive={!isPending && (changed || canRefresh)}
                        clickHendler={() =>
                            askFirst ? setQuestion('apply') : state.apply()
                        }
                    />
                </div>
                <div>
                    <AButton
                        title={TEXT.reinstall}
                        size="small"
                        color="grey"
                        isActive={!isPending && !changed && canRefresh}
                        clickHendler={() => setQuestion('reinstall')}
                    />
                </div>
            </div>
            <p className="text-xs text-muted-foreground">{TEXT.buttonsHint}</p>
            <ConfirmDialog
                open={question !== null}
                onOpenChange={open => !open && setQuestion(null)}
                title={reinstalling ? TEXT.reinstallTitle : TEXT.confirmTitle}
                description={
                    reinstalling
                        ? TEXT.reinstallConfirm
                        : changeQuestion(state.change, groups)
                }
                confirmLabel={reinstalling ? TEXT.reinstall : TEXT.apply}
                onConfirm={reinstalling ? state.reinstall : state.apply}
            />
        </div>
    );
};
