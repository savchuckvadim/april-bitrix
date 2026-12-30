import { FC } from 'react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { Comment } from '@/modules/entities/EventComment';
import { EventContact } from '@/modules/entities/EventContact';
import { EV_CONTACT_TYPE } from '@/modules/entities/EventContact/type/event-contact-type';
import { useTask } from '@/modules/entities/EventServiceTask';
import { ServiceResults } from '@/modules/entities/ServiceResults/ui/ServiceResults';
import { Communication } from '@/modules/features/Communication';
import { ServiceSignalReport } from '@/modules/features/ServiceSiganal';
import { EV_TARGET } from '@/modules/processes/event/types/ev-process-type';
import { TaskSummary } from './TaskSummary';

/** Отчёт о том, что было. Карточка тянется до низа ряда вместе с полем. */
export const ReportCard: FC = () => {
    const { currentTask, isSS } = useTask();

    return (
        <SectionCard
            title={currentTask ? 'Отчёт по событию' : 'Новое событие'}
            description={currentTask && <TaskSummary task={currentTask} />}
            density="compact"
            className="min-w-0"
            contentClassName="flex grow flex-col gap-3 space-y-0"
        >
            <ServiceResults />
            {currentTask && (
                <div className="flex flex-col gap-3 xl:flex-row xl:*:min-w-0 xl:*:flex-1">
                    <Communication from={EV_TARGET.REPORT} />
                    <div>
                        <EventContact type={EV_CONTACT_TYPE.REPORT} />
                    </div>
                </div>
            )}
            {isSS && <ServiceSignalReport />}
            <Comment />
        </SectionCard>
    );
};
