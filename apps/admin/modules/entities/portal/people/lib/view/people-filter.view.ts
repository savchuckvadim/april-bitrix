import { PEOPLE_STATUS_FILTERS } from '../../consts/people.const';
import type { PeopleFilter, PeopleStatusFilter, Person } from '../../model';
import { memberName, personName } from './person.view';

/** Регистр и «ё» при поиске не важны. */
const normalize = (text: string): string =>
    text.toLowerCase().replace(/ё/g, 'е').trim();

/** Всё, по чему ищем человека: оба имени и обе почты. */
const searchText = (person: Person): string =>
    normalize(
        [
            personName(person),
            person.member && memberName(person.member),
            person.member?.email,
            person.employee?.email,
        ]
            .filter(Boolean)
            .join(' '),
    );

/** Каждое слово запроса есть в имени или почте; порядок слов не важен. */
export const matchesQuery = (person: Person, query: string): boolean => {
    const text = searchText(person);
    return normalize(query)
        .split(/\s+/)
        .every(word => text.includes(word));
};

export const matchesStatus = (
    person: Person,
    status: PeopleStatusFilter,
): boolean => status === 'all' || person.status === status;

export const filterPeople = (
    people: readonly Person[],
    { query, status }: PeopleFilter,
): Person[] =>
    people.filter(
        person => matchesStatus(person, status) && matchesQuery(person, query),
    );

/** Сколько людей под каждым чипом статуса при текущем запросе. */
export const statusCounts = (
    people: readonly Person[],
    query: string,
): Map<PeopleStatusFilter, number> =>
    new Map(
        PEOPLE_STATUS_FILTERS.map(status => [
            status,
            filterPeople(people, { query, status }).length,
        ]),
    );

/** Отбор по нажатому чипу; незнакомое значение ничего не меняет. */
export const statusFilterOf = (
    id: string,
    current: PeopleStatusFilter,
): PeopleStatusFilter =>
    PEOPLE_STATUS_FILTERS.find(status => status === id) ?? current;
