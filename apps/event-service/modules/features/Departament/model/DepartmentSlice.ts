import { PayloadAction, createSlice } from '@reduxjs/toolkit';
import type { BXUser } from '@workspace/bx';
import { DUSER_ROLE, DepartmentState } from '../type/department-type';
import { getDepartmentHead } from '../lib/department-head';

const initialState: DepartmentState = {
    users: [],
    [DUSER_ROLE.RESPONSIBLE]: null,
    [DUSER_ROLE.CREATED_BY]: null,
};

const departmentSlice = createSlice({
    name: 'department',
    initialState,
    reducers: {
        setDefaultParticipants: (
            state,
            action: PayloadAction<{ domain: string; currentUser: BXUser }>,
        ) => {
            const { domain, currentUser } = action.payload;
            state[DUSER_ROLE.RESPONSIBLE] = currentUser;
            state[DUSER_ROLE.CREATED_BY] = getDepartmentHead(domain);
        },
        setUsers: (state, action: PayloadAction<BXUser[]>) => {
            state.users = action.payload;
        },
        setParticipant: (
            state,
            action: PayloadAction<{ role: DUSER_ROLE; user: BXUser }>,
        ) => {
            state[action.payload.role] = action.payload.user;
        },
    },
});

export const departmentReducer = departmentSlice.reducer;
export const departmentActions = departmentSlice.actions;
