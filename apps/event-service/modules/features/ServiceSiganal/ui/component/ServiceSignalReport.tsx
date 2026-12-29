import { FC } from 'react';
import { useServiceSignal } from '../../lib/use-service-signal';
import CheckList from './CheckList/CheckList';
import Mark from './Mark/Mark';
import { SignalText } from './SignalText';

/** Сервисный сигнал в отчёте: его текст, оценка и чек-листы. */
const ServiceSignalReport: FC = () => {
    const { text, isTextOpen, toggleText, checkLists, check, checkAll } =
        useServiceSignal();

    return (
        <section
            aria-label="Сервисный сигнал"
            className="flex flex-col gap-3 border-y border-border py-3"
        >
            {text && (
                <SignalText
                    text={text}
                    isOpen={isTextOpen}
                    onToggle={toggleText}
                />
            )}
            <Mark />
            {checkLists.map(checkList => (
                <CheckList
                    key={checkList.ID}
                    checkList={checkList}
                    onCheck={check}
                    onCheckAll={checkAll}
                />
            ))}
        </section>
    );
};

export default ServiceSignalReport;
