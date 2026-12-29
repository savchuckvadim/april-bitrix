import { FC, useState } from 'react';
import {
    ADate,
    AInput,
    ASelect,
    EVCard,
    EventCardAction,
} from '@workspace/april-ui';
import { useIsSmallDisplay } from '@/modules/app/lib/hooks/use-is-small-display';
import { Department } from '@/modules/features/Departament';
import Communication from '@/modules/features/Communication';
import { EventContact } from '@/modules/entities/EventContact';
import { EV_CONTACT_TYPE } from '@/modules/entities/EventContact/type/event-contact-type';
import { EV_TARGET } from '@/modules/processes/event/types/ev-process-type';
import { EV_PLAN_SERVICE_PROP } from '../type/event-plan-service-type';
import { usePlanService } from '../lib/hooks/use-plan-service';

const PlanService: FC = () => {
    const {
        plan,
        isPostponing,
        nameError,
        dateError,
        changePlan,
        clearNameError,
        clearDateError,
        toggleActive,
    } = usePlanService();
    const isSmallDisplay = useIsSmallDisplay();
    const [isDepartmentShow, setIsDepartmentShow] = useState(false);

    const type = plan[EV_PLAN_SERVICE_PROP.TYPE];

    return (
        <EVCard
            title={isPostponing ? 'Перенос' : 'Планирование'}
            width={12}
            size={isSmallDisplay ? 'smallest' : 'large'}
            withClose={true}
            isClose={!plan[EV_PLAN_SERVICE_PROP.IS_ACTIVE]}
            closeAction={toggleActive}
            actionComponent={
                <EventCardAction
                    title={isDepartmentShow ? 'Вернуться' : 'Сотрудник'}
                    hendler={() => setIsDepartmentShow(!isDepartmentShow)}
                />
            }
        >
            {isDepartmentShow ? (
                <Department />
            ) : (
                <>
                    {!isPostponing && (
                        <>
                            <Communication from={EV_TARGET.PLAN} />
                            <EventContact type={EV_CONTACT_TYPE.PLAN} />
                            <AInput
                                label="Название - что нужно сделать"
                                value={plan[EV_PLAN_SERVICE_PROP.NAME]}
                                errorMessage={nameError}
                                nameForHandler={EV_PLAN_SERVICE_PROP.NAME}
                                handleChange={changePlan}
                                handleOnFocus={clearNameError}
                            />
                            <ASelect
                                label="Тип звонка"
                                nameForHandler={EV_PLAN_SERVICE_PROP.TYPE}
                                handleChange={changePlan}
                                current={type.current}
                                items={type.items}
                            />
                        </>
                    )}
                    <ADate
                        label="Дата и время звонка"
                        value={plan[EV_PLAN_SERVICE_PROP.DATE]}
                        errorMessage={dateError}
                        nameForHandler={EV_PLAN_SERVICE_PROP.DATE}
                        handleChange={changePlan}
                        handleOnFocus={clearDateError}
                    />
                    <div className="mb-5" />
                </>
            )}
        </EVCard>
    );
};

export default PlanService;
