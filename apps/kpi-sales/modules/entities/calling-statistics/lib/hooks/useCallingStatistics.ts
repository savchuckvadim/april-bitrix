import { useAppSelector } from '@/modules/app/lib/hooks/redux';

export const useCallingStatistics = () => {
    const isLoading = useAppSelector(
        state => state.callingStatistics.isLoading,
    );
    // Приходил ли ответ (в том числе пустой/с ошибкой): до него данных нет
    // не потому, что звонков нет, а потому что их ещё не загрузили.
    const isFetched = useAppSelector(
        state => state.callingStatistics.isFetched,
    );
    // Отвечал ли сервер с открытия страницы (хоть «в очереди»): до первого
    // ответа каркас держит заставку.
    const isAnswered = useAppSelector(
        state => state.callingStatistics.isAnswered,
    );
    const data = useAppSelector(state => state.callingStatistics.items);
    // Запрос по действующему фильтру упал (сам не повторяется).
    const failure = useAppSelector(state => state.callingStatistics.failure);

    return { data, isLoading, isFetched, isAnswered, failure };
};
