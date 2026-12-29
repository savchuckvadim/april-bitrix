import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import type { BXUser } from '@workspace/bx';
import { departmentActions } from './DepartmentSlice';
import { DUSER_ROLE } from '../type/department-type';
import { fetchServiceDepartment } from '../api/department-api';
import {
    getDepartmentFromLocalStorage,
    saveDepartmentToLocalStorage,
} from '../lib/department-cache';

/**
 * Участники плана по умолчанию ставятся сразу, список отдела догружается:
 * отчёт можно отправить, не дожидаясь списка.
 */
export const getDepartment =
    (domain: string, currentUser: BXUser) => async (dispatch: AppDispatch) => {
        dispatch(
            departmentActions.setDefaultParticipants({ domain, currentUser }),
        );

        const cached = getDepartmentFromLocalStorage(domain);
        if (cached) {
            dispatch(departmentActions.setUsers(cached));
            return;
        }

        try {
            const users = await fetchServiceDepartment(domain);
            if (!users.length) return;
            dispatch(departmentActions.setUsers(users));
            saveDepartmentToLocalStorage(users, domain);
        } catch (error) {
            console.error('Состав отдела не загрузился', error);
        }
    };

export const setParticipant =
    (role: DUSER_ROLE, userId: string) =>
    (dispatch: AppDispatch, getState: AppGetState) => {
        const user = getState().department.users.find(
            item => Number(item.ID) === Number(userId),
        );
        if (user) {
            dispatch(departmentActions.setParticipant({ role, user }));
        }
    };
