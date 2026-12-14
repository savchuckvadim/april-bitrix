'use client';

import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/modules/entities/pbx/lib/api-error';
import { WebhookCheckHelper } from '../api/webhook-check-helper';

const helper = new WebhookCheckHelper();

/** Проверка вебхука портала; итог — в `data`, ошибка запроса — тостом. */
export const useWebhookCheck = (portalId: number) =>
    useMutation({
        mutationFn: () => helper.check(portalId),
        onError: error =>
            toast.error('Проверка не выполнена', { description: getApiErrorMessage(error) }),
    });
