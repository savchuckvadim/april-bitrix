'use client';

import { BREAKDOWNS_TEXT } from '../consts/report-settings-breakdowns.texts';
import { ReportSettingsFlagCard } from './ReportSettingsFlagCard';

interface ReportSettingsTasksOverdueCardProps {
    enabled: boolean;
    onChange: (enabled: boolean) => void;
}

/**
 * «Просрочено по задачам»: один переключатель на портал — колонка
 * «Просрочено (задачи)» в конце таблицы событий. Выключено — бэк колонку
 * не считает и не отдаёт, в списке названий её нет.
 */
export const ReportSettingsTasksOverdueCard = ({
    enabled,
    onChange,
}: ReportSettingsTasksOverdueCardProps) => (
    <ReportSettingsFlagCard
        id="report-settings-tasks-overdue"
        text={BREAKDOWNS_TEXT.tasksOverdue}
        enabled={enabled}
        onChange={onChange}
    />
);
