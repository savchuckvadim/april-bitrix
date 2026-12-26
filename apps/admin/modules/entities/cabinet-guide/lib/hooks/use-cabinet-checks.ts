'use client';

import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/modules/entities/pbx/lib/api-error';
import { CabinetChecksHelper } from '../api/cabinet-checks-helper';

const helper = new CabinetChecksHelper();

const onError = (error: unknown) =>
    toast.error('Проверка не выполнена', { description: getApiErrorMessage(error) });

/** Тестовое сообщение в привязанный чат; итог — тостом. */
export const useCabinetTelegramTest = (portalId: number) =>
    useMutation({
        mutationFn: (bindingId: string) => helper.testTelegram(portalId, bindingId),
        onSuccess: (result) =>
            result.ok
                ? toast.success('Telegram работает', { description: result.message })
                : toast.error('Telegram не доставил', { description: result.message }),
        onError,
    });
