import { SectionCard } from '@workspace/april-ui/surfaces';
import { PEOPLE_TEXT as TEXT } from '../../../consts/people.const';

interface EmployeesErrorNoticeProps {
    /** Причина от сервера, по-русски. */
    reason: string;
}

/** Битрикс24 не ответил: почему, что видно сейчас и что сделать. */
export const EmployeesErrorNotice = ({ reason }: EmployeesErrorNoticeProps) => (
    <SectionCard
        title={TEXT.employeesErrorTitle}
        tone="warning"
        state="warning"
        accent
        density="compact"
    >
        <p className="text-sm">{reason}</p>
        <p className="text-sm text-muted-foreground">
            {TEXT.employeesErrorHint}
        </p>
    </SectionCard>
);
