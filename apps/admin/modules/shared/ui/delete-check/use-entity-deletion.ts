'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { russianApiErrorText } from '@/modules/entities/pbx/lib/api-error-text';
import { DELETE_CHECK_TEXT, DELETE_ERROR_TEXT } from './delete-check.const';
import type { DeleteTarget } from './delete-check.types';
import { deletionItemLine } from './delete-check.view';

/** Проверка и само удаление; пока окно закрыто, сервер не спрашивается. */
export const useEntityDeletion = (target: DeleteTarget, open: boolean) => {
    const qc = useQueryClient();
    const router = useRouter();

    const check = useQuery({
        queryKey: target.checkKey,
        queryFn: target.load,
        enabled: open,
        gcTime: 0,
        retry: false,
    });

    const remove = useMutation({
        mutationFn: target.remove,
        onSuccess: (result) => {
            toast.success(target.texts.done(result.title), {
                description: result.removed.length
                    ? `${DELETE_CHECK_TEXT.removed}: ${result.removed.map(deletionItemLine).join(', ')}`
                    : undefined,
            });
            router.replace(target.listPath);
            target.removedKeys.forEach((queryKey) => qc.removeQueries({ queryKey }));
            target.staleKeys.forEach(
                (queryKey) => void qc.invalidateQueries({ queryKey }),
            );
        },
        // 409: пока окно было открыто, что-то привязалось — показать, что мешает.
        onError: (error) => {
            const status = (error as { response?: { status?: number } }).response?.status;
            if (status === 409) void check.refetch();
        },
    });

    return {
        check: check.data,
        isLoading: check.isFetching && !check.data,
        loadError: check.error ? russianApiErrorText(check.error, DELETE_ERROR_TEXT) : null,
        deleteError: remove.error ? russianApiErrorText(remove.error, DELETE_ERROR_TEXT) : null,
        isDeleting: remove.isPending,
        confirm: (confirmation: string) => remove.mutate(confirmation),
        reset: () => remove.reset(),
    };
};

export type EntityDeletion = ReturnType<typeof useEntityDeletion>;
