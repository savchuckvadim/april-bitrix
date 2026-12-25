'use client';

import { useState } from 'react';
import type {
    ConfirmAction,
    IssuedLinkView,
    PeopleDialog,
    PeopleList,
    PeopleListCode,
    Person,
    PersonAction,
} from '../../model';
import { letterLinkView, telegramLinkView } from '../view/issued-link.view';
import {
    hasSubscriptions,
    listsPatch,
    togglePatch,
} from '../view/people-lists.view';
import { isAssignableRole } from '../view/person-actions.view';
import { personName } from '../view/person.view';
import { useClearLists, useUpdateLists } from './use-people';
import {
    useApprovePerson,
    useConfirmLetter,
    usePasswordLetter,
    useRejectPerson,
    useRevokePerson,
    useTelegramLink,
    useUpdatePerson,
} from './use-person-actions';

/**
 * Всё, что делают со строками экрана, и открытое окно. Окно одно на всех:
 * какое открыто и для кого — в `dialog`.
 */
export const usePeopleActions = (
    portalId: number,
    lists: readonly PeopleList[],
) => {
    const [dialog, setDialog] = useState<PeopleDialog | null>(null);
    const approve = useApprovePerson(portalId);
    const reject = useRejectPerson(portalId);
    const revoke = useRevokePerson(portalId);
    const update = useUpdatePerson(portalId);
    const clearLists = useClearLists(portalId);
    const updateLists = useUpdateLists(portalId);
    const passwordLetter = usePasswordLetter(portalId);
    const confirmLetter = useConfirmLetter(portalId);
    const telegram = useTelegramLink(portalId);

    // Галочки списков сюда не входят: их нажимают подряд, не дожидаясь ответа.
    const isBusy = [
        approve,
        reject,
        revoke,
        update,
        clearLists,
        passwordLetter,
        confirmLetter,
        telegram,
    ].some(mutation => mutation.isPending);

    const showLink = (person: Person, link: IssuedLinkView) =>
        setDialog({ kind: 'issued', name: personName(person), link });

    /** Нажали действие в строке: выполнить или сначала спросить. */
    const run = (action: PersonAction, person: Person): void => {
        switch (action) {
            case 'enroll':
            case 'restore':
                return setDialog({ kind: 'enroll', person });
            case 'link':
            case 'relink':
                return setDialog({ kind: 'employee', person });
            case 'reject':
            case 'revoke':
            case 'clearLists':
                return setDialog({ kind: 'confirm', action, person });
        }

        const membershipId = person.member?.id;
        if (!membershipId) return;
        switch (action) {
            case 'approve':
                return approve.mutate(membershipId);
            case 'telegram':
                return telegram.mutate(
                    { membershipId },
                    {
                        onSuccess: link =>
                            showLink(person, telegramLinkView(link)),
                    },
                );
            case 'confirmLetter':
                return confirmLetter.mutate(membershipId, {
                    onSuccess: link =>
                        showLink(person, letterLinkView('confirm', link)),
                });
            case 'passwordLetter':
                return passwordLetter.mutate(membershipId, {
                    onSuccess: link =>
                        showLink(person, letterLinkView('password', link)),
                });
        }
    };

    /** Сняли доступ: человек ещё в рассылках — спросить и о них. */
    const askAboutLists = (person: Person): void => {
        if (person.bitrixUserId === null) return;
        if (!hasSubscriptions(person, lists)) return;
        setDialog({ kind: 'confirm', action: 'clearAfterRevoke', person });
    };

    const clearAllLists = ({ bitrixUserId, lists: codes }: Person): void => {
        if (bitrixUserId === null) return;
        clearLists.mutate({ bitrixUserId, lists: listsPatch(codes, false) });
    };

    /** Подтвердили в окне. */
    const confirm = (action: ConfirmAction, person: Person): void => {
        if (action === 'clearLists' || action === 'clearAfterRevoke') {
            return clearAllLists(person);
        }
        const membershipId = person.member?.id;
        if (!membershipId) return;
        switch (action) {
            case 'reject':
                return reject.mutate(membershipId);
            case 'revoke':
                return revoke.mutate(membershipId, {
                    onSuccess: () => askAboutLists(person),
                });
            case 'makeOwner':
                return update.mutate({
                    membershipId,
                    payload: { role: 'owner' },
                });
        }
    };

    /** Выбрали роль в строке; владелец — через подтверждение. */
    const changeRole = (person: Person, role: string): void => {
        if (role === 'owner') {
            return setDialog({ kind: 'confirm', action: 'makeOwner', person });
        }
        if (!person.member || !isAssignableRole(role)) return;
        update.mutate({ membershipId: person.member.id, payload: { role } });
    };

    /** Связать учётку с сотрудником; null — убрать связь. */
    const linkEmployee = (person: Person, bitrixUserId: string | null) => {
        if (!person.member) return;
        update.mutate(
            { membershipId: person.member.id, payload: { bitrixUserId } },
            { onSuccess: () => setDialog(null) },
        );
    };

    const toggleList = (person: Person, code: PeopleListCode): void => {
        if (person.bitrixUserId === null) return;
        updateLists.mutate({
            bitrixUserId: person.bitrixUserId,
            lists: togglePatch(person, code),
        });
    };

    return {
        dialog,
        setDialog,
        isBusy,
        run,
        confirm,
        changeRole,
        linkEmployee,
        toggleList,
    };
};

export type PeopleActions = ReturnType<typeof usePeopleActions>;
