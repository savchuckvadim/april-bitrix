import type {
    PeopleList,
    PeopleResponse,
    Person,
    PersonEmployee,
    PersonMember,
} from '../../model';

/** Люди для тестов: всё обычное, меняется только нужное. */
export const personEmployee = (
    patch: Partial<PersonEmployee> = {},
): PersonEmployee => ({
    name: 'Петров Иван',
    position: 'Менеджер',
    departments: ['Отдел продаж'],
    email: 'ivan@client.test',
    ...patch,
});

export const personMember = (
    patch: Partial<PersonMember> = {},
): PersonMember => ({
    id: 'm-1',
    email: 'ivan@client.test',
    firstName: 'Иван',
    lastName: 'Петров',
    role: 'member',
    revoked: false,
    hasPassword: true,
    emailVerified: true,
    ...patch,
});

/** Сотрудник Битрикс24 без учётки. */
export const newcomer = (patch: Partial<Person> = {}): Person => ({
    key: 'bx:7',
    bitrixUserId: '7',
    employee: personEmployee(),
    member: null,
    telegram: [],
    lists: [],
    status: 'none',
    ...patch,
});

/** Сотрудник с действующей учёткой. */
export const enrolled = (patch: Partial<Person> = {}): Person =>
    newcomer({ member: personMember(), status: 'active', ...patch });

export const PEOPLE_LISTS: PeopleList[] = [
    { code: 'part_op', kind: 'part', title: 'ОП', description: 'Продажи' },
    { code: 'part_os', kind: 'part', title: 'ОС', description: 'Сервис' },
    {
        code: 'owner_report',
        kind: 'subscription',
        title: 'Отчёт владельцу',
        description: 'Раз в день',
    },
    {
        code: 'deal_audit',
        kind: 'subscription',
        title: 'Аудит сделок',
        description: 'Раз в неделю',
    },
];

export const peopleResponse = (people: Person[]): PeopleResponse => ({
    people,
    lists: PEOPLE_LISTS,
    employeesError: null,
});
