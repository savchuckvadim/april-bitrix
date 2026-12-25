import { PERSON_TEXT } from '../../consts/people.const';
import type {
    ListsPatch,
    PeopleList,
    PeopleListCode,
    PeopleListKind,
    PeopleResponse,
    Person,
} from '../../model';

export const listsOfKind = (
    lists: readonly PeopleList[],
    kind: PeopleListKind,
): PeopleList[] => lists.filter(list => list.kind === kind);

/** Названия списков человека; кода на экране не бывает. */
export const listTitles = (
    codes: readonly PeopleListCode[],
    lists: readonly PeopleList[],
): string[] =>
    codes.map(
        code =>
            lists.find(list => list.code === code)?.title ??
            PERSON_TEXT.unknownList,
    );

/** Человек получает хотя бы одну рассылку — принадлежность не в счёт. */
export const hasSubscriptions = (
    person: Person,
    lists: readonly PeopleList[],
): boolean =>
    listsOfKind(lists, 'subscription').some(list =>
        person.lists.includes(list.code),
    );

/** Правка: одно и то же для нескольких списков. */
export const listsPatch = (
    codes: readonly PeopleListCode[],
    listed: boolean,
): ListsPatch => {
    const patch: ListsPatch = {};
    codes.forEach(code => {
        patch[code] = listed;
    });
    return patch;
};

/** Клик по чипу: был в списке — убрать, не был — добавить. */
export const togglePatch = (person: Person, code: PeopleListCode): ListsPatch =>
    listsPatch([code], !person.lists.includes(code));

const patchCodes = (patch: ListsPatch): PeopleListCode[] =>
    Object.keys(patch) as PeopleListCode[];

/** Списки человека после правки. */
export const patchedLists = (
    current: readonly PeopleListCode[],
    patch: ListsPatch,
): PeopleListCode[] => [
    ...current.filter(code => patch[code] !== false),
    ...patchCodes(patch).filter(code => patch[code] && !current.includes(code)),
];

/** Те же списки, но со значениями из `listed`: так правка откатывается. */
export const patchFrom = (
    patch: ListsPatch,
    listed: readonly PeopleListCode[],
): ListsPatch => {
    const result: ListsPatch = {};
    patchCodes(patch).forEach(code => {
        result[code] = listed.includes(code);
    });
    return result;
};

/** Применить правку к человеку на экране. */
export const withPersonLists = (
    data: PeopleResponse,
    bitrixUserId: string,
    patch: ListsPatch,
): PeopleResponse => ({
    ...data,
    people: data.people.map(person =>
        person.bitrixUserId === bitrixUserId
            ? { ...person, lists: patchedLists(person.lists, patch) }
            : person,
    ),
});

/** Списки человека на экране; человека нет — пусто. */
export const personLists = (
    data: PeopleResponse | undefined,
    bitrixUserId: string,
): PeopleListCode[] =>
    data?.people.find(person => person.bitrixUserId === bitrixUserId)?.lists ??
    [];
