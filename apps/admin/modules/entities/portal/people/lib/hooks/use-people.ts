'use client';

import {
    useMutation,
    useQuery,
    useQueryClient,
    type QueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { russianApiErrorText } from '@/modules/entities/pbx/lib/api-error-text';
import { PEOPLE_ERROR_TEXT } from '../../consts/people-errors.const';
import { PEOPLE_TEXT as TEXT } from '../../consts/people.const';
import { PERSON_DONE_TEXT } from '../../consts/person-actions.const';
import { PEOPLE_KEY, PEOPLE_RELATED_KEYS } from '../../consts/query-keys.const';
import type { PeopleResponse, UpdateListsPayload } from '../../model';
import { PeopleHelper } from '../api/people-helper';
import {
    patchFrom,
    personLists,
    withPersonLists,
} from '../view/people-lists.view';

const helper = new PeopleHelper();

const peopleKey = (portalId: number) => [...PEOPLE_KEY, portalId];

/** Отказ действия — тост с причиной по-русски. */
export const toastPeopleError = (error: unknown): void => {
    toast.error(TEXT.failedAction, {
        description: russianApiErrorText(error, PEOPLE_ERROR_TEXT),
    });
};

/** Перечитать людей и всё, где они ещё показаны; ждём только самих людей. */
export const reloadPeople = (
    qc: QueryClient,
    portalId: number,
): Promise<void> => {
    PEOPLE_RELATED_KEYS.forEach(
        queryKey => void qc.invalidateQueries({ queryKey }),
    );
    return qc.invalidateQueries({ queryKey: peopleKey(portalId) });
};

/** Люди портала: сотрудники Битрикс24, учётки и списки одной таблицей. */
export const usePeople = (portalId: number) =>
    useQuery({
        queryKey: peopleKey(portalId),
        queryFn: () => helper.list(portalId, false),
        retry: 1,
    });

/** «Обновить из Битрикс24»: сервер перечитывает сотрудников мимо кэша. */
export const useRefreshPeople = (portalId: number) => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: () => helper.list(portalId, true),
        onSuccess: people => {
            qc.setQueryData<PeopleResponse>(peopleKey(portalId), people);
            // Что Битрикс24 не ответил, скажет плашка над таблицей.
            if (people.employeesError === null) toast.success(TEXT.refreshed);
        },
        onError: toastPeopleError,
    });
};

/**
 * Правки списков идут по одной на портал: списки лежат в настройках портала,
 * и два одновременных сохранения могли бы затереть друг друга.
 */
const listsScope = (portalId: number) => ({ id: `people-lists-${portalId}` });

/**
 * Галочки списков: на экране — сразу, при отказе — откат. Когда сохранилась
 * последняя из нажатых подряд, экран сверяется с сервером.
 */
export const useUpdateLists = (portalId: number) => {
    const qc = useQueryClient();
    const queryKey = peopleKey(portalId);
    const mutationKey = ['portal-people-lists', portalId];

    const apply = ({ bitrixUserId, lists }: UpdateListsPayload) =>
        qc.setQueryData<PeopleResponse>(
            queryKey,
            data => data && withPersonLists(data, bitrixUserId, lists),
        );

    return useMutation({
        mutationKey,
        scope: listsScope(portalId),
        mutationFn: (payload: UpdateListsPayload) =>
            helper.updateLists(portalId, payload),
        onMutate: async (payload): Promise<UpdateListsPayload> => {
            await qc.cancelQueries({ queryKey });
            const current = personLists(
                qc.getQueryData<PeopleResponse>(queryKey),
                payload.bitrixUserId,
            );
            apply(payload);
            return { ...payload, lists: patchFrom(payload.lists, current) };
        },
        onError: (error, _payload, previous) => {
            if (previous) apply(previous);
            toastPeopleError(error);
        },
        onSettled: () => {
            // Эта правка ещё считается идущей: одна — значит, последняя.
            if (qc.isMutating({ mutationKey }) === 1) {
                void qc.invalidateQueries({ queryKey });
            }
        },
    });
};

/** Убрать человека из всех его списков; строка без учётки после этого уйдёт. */
export const useClearLists = (portalId: number) => {
    const qc = useQueryClient();
    return useMutation({
        scope: listsScope(portalId),
        mutationFn: (payload: UpdateListsPayload) =>
            helper.updateLists(portalId, payload),
        onSuccess: () => {
            toast.success(PERSON_DONE_TEXT.listsCleared);
            return reloadPeople(qc, portalId);
        },
        onError: toastPeopleError,
    });
};
