'use client';

import { PEOPLE_TEXT as TEXT } from '../../consts/people.const';
import { usePeople } from '../../lib/hooks/use-people';
import { PeopleContent } from './components/PeopleContent';
import { PeopleError } from './components/PeopleError';

interface PeoplePanelProps {
    portalId: number;
}

/**
 * Сотрудники портала — на вкладке «Сотрудники» и на шаге мастера
 * «Подключение». Сбой повторной загрузки таблицу не убирает: в ней ещё видно
 * прежнее.
 */
export const PeoplePanel = ({ portalId }: PeoplePanelProps) => {
    const { data, error, isLoading, isFetching, refetch } =
        usePeople(portalId);

    if (isLoading) {
        return <p className="text-sm text-muted-foreground">{TEXT.loading}</p>;
    }
    if (!data) {
        return (
            <PeopleError
                error={error}
                isRetrying={isFetching}
                onRetry={() => void refetch()}
            />
        );
    }
    return <PeopleContent portalId={portalId} data={data} />;
};
