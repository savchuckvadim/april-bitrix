import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import { Bitrix } from '@workspace/bitrix';
import type { BXUser } from '@workspace/bx';
import { departmentActions } from './DepartmentSlice';
import { DUSER_ROLE } from '../type/department-type';
import { fetchServiceDepartment } from '../api/department-api';
import {
    getDepartmentFromLocalStorage,
    saveDepartmentToLocalStorage,
} from '../lib/department-cache';

const NOT_CHOSEN_TEXT =
    'Коллег в списке нет: в настройках портала не выбран отдел сервиса. Скажите об этом администратору.';
const NOT_LOADED_TEXT =
    'Список коллег не загрузился. Чтобы выбрать другого сотрудника, обновите страницу.';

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
            dispatch(departmentActions.addUsers(cached));
            return;
        }

        try {
            const users = await fetchServiceDepartment(domain);
            if (!users.length) {
                dispatch(departmentActions.setNotice(NOT_CHOSEN_TEXT));
                return;
            }
            dispatch(departmentActions.addUsers(users));
            saveDepartmentToLocalStorage(users, domain);
        } catch (error) {
            console.error('Состав отдела не загрузился', error);
            dispatch(departmentActions.setNotice(NOT_LOADED_TEXT));
        }
    };

/**
 * Имена участников не из отдела: руководитель портала в нём обычно не состоит,
 * и без имени его поле выглядит пустым. Зовём, только когда поля открыли.
 */
export const loadOutsideParticipants =
    () => async (dispatch: AppDispatch, getState: AppGetState) => {
        const { users, responsible, createdBy } = getState().department;
        const known = new Set(users.map(user => Number(user.ID)));
        const outsiders = [responsible, createdBy]
            .map(person => Number(person?.ID))
            .filter(id => id && !known.has(id));
        if (!outsiders.length) return;

        try {
            const people = await Bitrix.getService().user.getByIds(outsiders);
            dispatch(departmentActions.addUsers(people as unknown as BXUser[]));
        } catch (error) {
            console.error('Имена участников плана не загрузились', error);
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
