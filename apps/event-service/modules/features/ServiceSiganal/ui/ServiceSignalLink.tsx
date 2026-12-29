import { FC } from 'react';
import { AButton } from '@workspace/april-ui';
import { useAppDispatch } from '@/modules/app/lib/hooks/redux';
import { useTask } from '@/modules/entities/EventServiceTask';
import { serviceSignalActions } from '../model/ServiceSignalSlice';

/** Кнопка «сигнал»: открывает текст сигнала вместо формы. */
const ServiceSignalLink: FC = () => {
    const dispatch = useAppDispatch();
    const { isSS } = useTask();

    if (!isSS) return null;

    return (
        <AButton
            title="сигнал"
            color="april"
            clickHendler={() =>
                dispatch(serviceSignalActions.setActiveStatus({ status: true }))
            }
        />
    );
};

export default ServiceSignalLink;
