import { FC } from 'react';
import { AText, EVCard } from '@workspace/april-ui';
import { useIsSmallDisplay } from '@/modules/app/lib/hooks/use-is-small-display';
import Communication from '@/modules/features/Communication';
import { EventContact } from '@/modules/entities/EventContact';
import { EV_CONTACT_TYPE } from '@/modules/entities/EventContact/type/event-contact-type';
import { EV_REPORT_PROP } from '@/modules/entities/EventReport/type/event-report-type';
import { EV_TARGET } from '@/modules/processes/event/types/ev-process-type';
import { useComment } from '../lib/use-comment';

export const Comment: FC = () => {
    const { text, error, currentTask, changeText, saveDraft } = useComment();
    const isSmallDisplay = useIsSmallDisplay();

    const title = currentTask?.type
        ? `Отчетность по событию ${currentTask.type}`
        : 'Комментарий';
    const taskHeight = currentTask ? 8 : 10;

    return (
        <EVCard
            title={title}
            width={12}
            size={isSmallDisplay ? 'small' : 'big'}
        >
            {currentTask && (
                <>
                    <Communication from={EV_TARGET.REPORT} />
                    <EventContact type={EV_CONTACT_TYPE.REPORT} />
                </>
            )}
            <AText
                label="Опишите кратко что было"
                height={isSmallDisplay ? 4 : taskHeight}
                handleChange={changeText}
                nameForHandler={EV_REPORT_PROP.COMMENT}
                errorMessage={error}
                handleBlur={saveDraft}
                current={text}
            />
        </EVCard>
    );
};
