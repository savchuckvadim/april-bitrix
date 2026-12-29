import { FC } from 'react';
import { EventContact } from '@/modules/entities/EventContact';
import { EV_CONTACT_TYPE } from '@/modules/entities/EventContact/type/event-contact-type';
import { Communication } from '@/modules/features/Communication';
import { Department } from '@/modules/features/Departament';
import { EV_TARGET } from '@/modules/processes/event/types/ev-process-type';
import { PlanDate } from './PlanDate';
import { PlanName } from './PlanName';
import { PlanType } from './PlanType';

interface PlanFieldsProps {
    /** Событие переносится: оно прежнее, спрашиваем только срок и людей. */
    isPostponing: boolean;
}

export const PlanFields: FC<PlanFieldsProps> = ({ isPostponing }) => (
    <>
        {!isPostponing && (
            <>
                <PlanName />
                <PlanType />
            </>
        )}
        <PlanDate />
        {!isPostponing && (
            <>
                <Communication from={EV_TARGET.PLAN} />
                <EventContact type={EV_CONTACT_TYPE.PLAN} />
            </>
        )}
        <Department />
    </>
);
