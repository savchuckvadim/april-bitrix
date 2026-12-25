'use client';

import { useState } from 'react';
import { russianApiErrorText } from '@/modules/entities/pbx/lib/api-error-text';
import { PEOPLE_ERROR_TEXT } from '../../consts/people-errors.const';
import type {
    AssignableRole,
    EnrollDraft,
    EnrollLetter,
    EnrollOutcome,
    Person,
} from '../../model';
import { enrollOutcomes } from '../view/enroll-results.view';
import {
    enrollDraft,
    enrollPayload,
    initialLetter,
    initialRole,
} from '../view/enroll.view';
import { useEnrollPeople } from './use-person-actions';

/**
 * Форма «Завести» — и для одного, и для пачки: у каждого свои поля, роль и
 * письмо общие. Одного не завели — форма остаётся открытой с причиной.
 */
export const useEnrollForm = (
    portalId: number,
    people: readonly Person[],
    onDone: (outcomes: EnrollOutcome[]) => void,
) => {
    const [first] = people;
    const [drafts, setDrafts] = useState<EnrollDraft[]>(() =>
        people.map(enrollDraft),
    );
    const [role, setRole] = useState<AssignableRole>(
        first ? initialRole(first) : 'member',
    );
    const [letter, setLetter] = useState<EnrollLetter>(
        first ? initialLetter(first) : 'password',
    );
    const [error, setError] = useState<string | null>(null);
    const enroll = useEnrollPeople(portalId);

    const change = (key: string, patch: Partial<EnrollDraft>) => {
        setError(null);
        setDrafts(prev =>
            prev.map(draft =>
                draft.key === key ? { ...draft, ...patch } : draft,
            ),
        );
    };

    const remove = (key: string) =>
        setDrafts(prev => prev.filter(draft => draft.key !== key));

    const submit = () => {
        setError(null);
        enroll.mutate(enrollPayload(drafts, role, letter), {
            onSuccess: ({ results }) => {
                const outcomes = enrollOutcomes(drafts, results, letter);
                const [only, ...rest] = outcomes;
                if (only && !only.ok && rest.length === 0) {
                    setError(only.text);
                } else {
                    onDone(outcomes);
                }
            },
            onError: failure =>
                setError(russianApiErrorText(failure, PEOPLE_ERROR_TEXT)),
        });
    };

    return {
        drafts,
        role,
        letter,
        error,
        isBusy: enroll.isPending,
        setRole,
        setLetter,
        change,
        remove,
        submit,
    };
};

export type EnrollFormState = ReturnType<typeof useEnrollForm>;
