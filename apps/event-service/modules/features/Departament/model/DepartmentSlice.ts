import { PayloadAction, createSlice } from '@reduxjs/toolkit';
import type { BXUser } from '@workspace/bx';
import { DUSER_ROLE, DepartmentState } from '../type/department-type';
import { getDepartmentHead } from '../lib/department-head';

const initialState: DepartmentState = {
    users: [],
    notice: '',
    [DUSER_ROLE.RESPONSIBLE]: null,
    [DUSER_ROLE.CREATED_BY]: null,
};

const departmentSlice = createSlice({
    name: 'department',
    initialState,
    reducers: {
        setDefaultParticipants: (
            state: DepartmentState,
            action: PayloadAction<{ domain: string; currentUser: BXUser }>,
        ) => {
            const { domain, currentUser } = action.payload;
            state.users = [currentUser];
            state.notice = '';
            state[DUSER_ROLE.RESPONSIBLE] = currentUser;
            state[DUSER_ROLE.CREATED_BY] = getDepartmentHead(domain);
        },
        /** Отдел и участники не из него приходят порознь, в любом порядке. */
        addUsers: (state: DepartmentState, action: PayloadAction<BXUser[]>) => {
            const known = new Set(state.users.map(user => Number(user.ID)));
            state.users.push(
                ...action.payload.filter(user => !known.has(Number(user.ID))),
            );
        },
        setNotice: (state: DepartmentState, action: PayloadAction<string>) => {
            state.notice = action.payload;
        },
        setParticipant: (
            state: DepartmentState,
            action: PayloadAction<{ role: DUSER_ROLE; user: BXUser }>,
        ) => {
            state[action.payload.role] = action.payload.user;
        },
    },
});

export const departmentReducer = departmentSlice.reducer;
export const departmentActions = departmentSlice.actions;
