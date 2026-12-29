import { useEffect, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    loadOutsideParticipants,
    setParticipant,
} from '../model/DepartmentThunk';
import { DUSER_ROLE } from '../type/department-type';
import { isSamePerson, toParticipantOptions } from './participant-options';

/** Участники плана: из кого выбирать, кто выбран и как сменить. */
export const useParticipants = () => {
    const dispatch = useAppDispatch();
    const department = useAppSelector(state => state.department);
    const { users, notice } = department;
    const responsibleId = department[DUSER_ROLE.RESPONSIBLE]?.ID;
    const headId = department[DUSER_ROLE.CREATED_BY]?.ID;

    useEffect(() => {
        void dispatch(loadOutsideParticipants());
    }, [dispatch, responsibleId, headId]);

    const options = useMemo(() => toParticipantOptions(users), [users]);

    const choose = (role: DUSER_ROLE, userId: string) => {
        // Руководитель по умолчанию уходит в отчёт одним номером: повторный
        // выбор его же не должен подменить номер целой карточкой.
        if (isSamePerson(department[role], userId)) return;
        dispatch(setParticipant(role, userId));
    };

    return {
        options,
        notice,
        getValue: (role: DUSER_ROLE) => String(department[role]?.ID ?? ''),
        choose,
    };
};
