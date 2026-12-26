'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { russianApiErrorText } from '@/modules/entities/pbx/lib/api-error-text';
import {
    MAIL_ERROR_TEXT,
    MAIL_RESET_TEXT,
    MAIL_SETTINGS_KEY,
    MAIL_TEST_TEXT,
} from '../../consts/mail-settings.const';
import { MailSettingsHelper } from '../api/mail-settings-helper';

const helper = new MailSettingsHelper();

export const useMailSettings = () =>
    useQuery({
        queryKey: MAIL_SETTINGS_KEY,
        queryFn: () => helper.status(),
        retry: 1,
    });

export const useResetMailSettings = (onDone: () => void) => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: () => helper.reset(),
        onSuccess: (status) => {
            qc.setQueryData(MAIL_SETTINGS_KEY, status);
            toast.success(MAIL_RESET_TEXT.done);
            onDone();
        },
        onError: (error) => toast.error(russianApiErrorText(error, MAIL_ERROR_TEXT)),
    });
};

export const useMailTest = () =>
    useMutation({
        mutationFn: (email: string) => helper.test(email),
        onError: (error) =>
            toast.error(MAIL_TEST_TEXT.error, {
                description: russianApiErrorText(error, MAIL_ERROR_TEXT),
            }),
    });
