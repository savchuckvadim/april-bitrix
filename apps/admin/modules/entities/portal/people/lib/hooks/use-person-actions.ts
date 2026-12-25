'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CabinetHelper } from '@/modules/entities/portal/cabinet/lib/api/cabinet-helper';
import { PERSON_DONE_TEXT as DONE } from '../../consts/person-actions.const';
import type {
    EnrollPayload,
    TelegramLinkPayload,
    UpdatePersonPayload,
} from '../../model';
import { PeopleHelper } from '../api/people-helper';
import { reloadPeople, toastPeopleError } from './use-people';

const helper = new PeopleHelper();
const cabinet = new CabinetHelper();

/**
 * Общая обвязка действий: тост, ошибка по-русски, перечитать людей. Действие
 * считается идущим, пока не пришёл свежий список, — кнопки не оживают над
 * старыми данными.
 */
const usePersonMutation = <TVars, TResult>(
    portalId: number,
    action: (vars: TVars) => Promise<TResult>,
    doneText: (vars: TVars) => string,
) => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: action,
        onSuccess: (_result, vars) => {
            toast.success(doneText(vars));
            return reloadPeople(qc, portalId);
        },
        onError: toastPeopleError,
    });
};

export const useApprovePerson = (portalId: number) =>
    usePersonMutation(
        portalId,
        (membershipId: string) => cabinet.approve(portalId, membershipId),
        () => DONE.approved,
    );

export const useRejectPerson = (portalId: number) =>
    usePersonMutation(
        portalId,
        (membershipId: string) => cabinet.revoke(portalId, membershipId),
        () => DONE.rejected,
    );

export const useRevokePerson = (portalId: number) =>
    usePersonMutation(
        portalId,
        (membershipId: string) => cabinet.revoke(portalId, membershipId),
        () => DONE.revoked,
    );

interface UpdatePersonVars {
    membershipId: string;
    payload: UpdatePersonPayload;
}

const updatedText = ({ payload }: UpdatePersonVars): string => {
    if (payload.role === 'owner') return DONE.ownerChanged;
    return payload.role ? DONE.roleChanged : DONE.employeeChanged;
};

/** Роль, передача прав владельца или связь с сотрудником Битрикс24. */
export const useUpdatePerson = (portalId: number) =>
    usePersonMutation(
        portalId,
        ({ membershipId, payload }: UpdatePersonVars) =>
            helper.update(portalId, membershipId, payload),
        updatedText,
    );

/** Письмо со ссылкой на пароль. Людей не меняет — перечитывать нечего. */
export const usePasswordLetter = (portalId: number) =>
    useMutation({
        mutationFn: (membershipId: string) =>
            cabinet.passwordLink(portalId, membershipId),
        onError: toastPeopleError,
    });

/** Письмо для подтверждения почты. */
export const useConfirmLetter = (portalId: number) =>
    useMutation({
        mutationFn: (membershipId: string) =>
            helper.confirmLink(portalId, membershipId),
        onError: toastPeopleError,
    });

/** Ссылка, по которой человек привязывает свой Telegram. */
export const useTelegramLink = (portalId: number) =>
    useMutation({
        mutationFn: (payload: TelegramLinkPayload) =>
            helper.telegramLink(portalId, payload),
        onError: toastPeopleError,
    });

/** Завести одного или пачку. Ошибку показывает форма, без тоста. */
export const useEnrollPeople = (portalId: number) => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload: EnrollPayload) =>
            helper.enroll(portalId, payload),
        // Не ждём: итог с ссылками важнее свежей таблицы под окном.
        onSuccess: () => void reloadPeople(qc, portalId),
    });
};
