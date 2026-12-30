import { FC } from 'react';
import type { EV_SS_CheckList } from '../../../type/event-ss-type';
import CheckListHeader from '../CheckListHeader/CheckListHeader';
import CheckBox from './CheckBox';

interface CheckListProps {
    checkList: EV_SS_CheckList;
    onCheck: (checkboxId: string, isDone: boolean) => void;
    onCheckAll: (checkList: EV_SS_CheckList) => void;
}

const CheckList: FC<CheckListProps> = ({ checkList, onCheck, onCheckAll }) => {
    const titleId = `signal-check-list-${checkList.ID}`;

    return (
        <div
            role="group"
            aria-labelledby={titleId}
            className="flex flex-col gap-2 rounded-lg border border-border p-3"
        >
            <CheckListHeader
                checkList={checkList}
                titleId={titleId}
                onCheckAll={() => onCheckAll(checkList)}
            />
            <div>
                {checkList.checkboxes.map(checkbox => (
                    <CheckBox
                        key={checkbox.ID}
                        checkbox={checkbox}
                        onCheck={onCheck}
                    />
                ))}
            </div>
        </div>
    );
};

export default CheckList;
