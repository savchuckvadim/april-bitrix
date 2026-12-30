import { FC } from 'react';
import { ToneBadge } from '@workspace/april-ui/badges';
import { Button } from '@workspace/ui/components/button';
import { getCheckListTitle, getProgress } from '../../../lib/check-list';
import type { EV_SS_CheckList } from '../../../type/event-ss-type';

export interface CheckListHeaderProps {
    checkList: EV_SS_CheckList;
    /** По этому id чек-лист и полоса берут себе название. */
    titleId: string;
    onCheckAll: () => void;
}

/** Название чек-листа, сколько выполнено и «сделать все». */
const CheckListHeader: FC<CheckListHeaderProps> = ({
    checkList,
    titleId,
    onCheckAll,
}) => {
    const { total, completed, percent, isAllDone } = getProgress(checkList);

    return (
        <div className="flex flex-col gap-2">
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <p id={titleId} className="text-sm font-medium break-words">
                        {getCheckListTitle(checkList)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        Выполнено {completed} из {total}
                    </p>
                </div>
                {isAllDone ? (
                    <ToneBadge tone="success" variant="soft">
                        Все сделано
                    </ToneBadge>
                ) : (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        onClick={onCheckAll}
                    >
                        Сделать все
                    </Button>
                )}
            </div>
            <div
                role="progressbar"
                aria-labelledby={titleId}
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={completed}
                className="h-1.5 overflow-hidden rounded-full bg-muted"
            >
                <div
                    className="h-full bg-primary"
                    style={{ width: `${percent}%` }}
                />
            </div>
        </div>
    );
};

export default CheckListHeader;
