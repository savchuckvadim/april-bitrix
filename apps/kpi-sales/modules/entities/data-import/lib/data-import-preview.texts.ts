import type {
    DataImportColumnOutcome,
    DataImportDestinationEntity,
    DataImportDestinationProblem,
} from '../model/review-types';

/**
 * Тексты таблиц предпросмотра: колонки файла, компании, конкуренты. Видит
 * клиент: по-русски, без кодов; объяснения — в подсказках.
 */
export const DATA_IMPORT_PREVIEW_TEXT = {
    columns: {
        title: 'Колонки файла и куда запишем',
        header: 'Колонка в файле',
        ours: 'Наша колонка',
        target: 'Куда в Битриксе',
        outcome: 'Что будет',
        loading: 'Сверяем колонки с полями портала…',
        unchecked:
            'Портал сейчас не ответил — поля компании не проверены. Проверим их ещё раз перед записью.',
        filled: (count: number) => `заполнено строк: ${count.toLocaleString('ru-RU')}`,
        partly: 'Запишем частично',
        skip: 'пропустим',
        openField: 'Открыть поле в настройках Битрикса',
        warnings: 'Замечания к колонкам',
        outcomes: {
            write: 'Запишем',
            no_field: 'Пропустим: поля нет на портале',
            unchecked: 'Не проверили',
            unrecognized: 'Колонку не распознали',
            empty: 'Колонка пустая во всех строках',
        } satisfies Record<DataImportColumnOutcome, string>,
        hints: {
            write: null,
            no_field:
                'Чтобы колонка загрузилась, попросите разработчика поставить поле или сопоставить колонку с полем портала (раздел «Импорт данных» в карточке портала).',
            unchecked: 'Портал не ответил. Поля проверим ещё раз перед записью.',
            unrecognized:
                'Заголовок не похож ни на одну колонку шаблона. Переименуйте его как в шаблоне — иначе колонку не загрузим.',
            empty: 'Во всех строках ячейки пустые — записывать нечего.',
        } satisfies Record<DataImportColumnOutcome, string | null>,
        problems: {
            missing: 'поля нет на портале',
            wrong_type: 'поле на портале другого типа',
            not_connected: 'поле есть, но не подключено к загрузке',
        } satisfies Record<DataImportDestinationProblem, string>,
        entity: {
            company: 'Компания',
            contact: 'Контакт',
            requisite: 'Реквизит',
        } satisfies Record<DataImportDestinationEntity, string>,
    },
    companies: {
        title: 'Компании',
        sampleNote: (shown: number, total: number) =>
            total > shown ? `показаны первые ${shown} из ${total.toLocaleString('ru-RU')}` : '',
        cols: {
            title: 'Название',
            inn: 'ИНН и реквизит',
            region: 'Регион',
            address: 'Юр. адрес',
            phones: 'Телефоны компании',
            emails: 'Почта компании',
            source: 'Источник',
            listName: 'Название списка',
            segment: 'Сегмент',
            amount: 'Сумма',
            competitor: 'Конкурент',
            comment: 'Комментарий',
            contacts: 'Контакты',
        },
        requisite: { ORGANIZATION: 'Организация', IP: 'ИП' },
        noRequisite: 'без реквизита',
        showContacts: 'Показать контакты',
        hideContacts: 'Скрыть контакты',
        contact: {
            name: 'Контакт',
            position: 'Должность',
            phones: 'Телефоны',
            emails: 'Почты',
            competitor: 'Конкурент',
            amount: 'Сумма',
        },
        rows: 'Строки файла',
    },
    competitors: {
        title: 'Конкуренты',
        kit: (kit: string) => `комплект «${kit}»`,
        other: 'Другое',
        unrecognized: 'не распознали — запишем как «Другое»',
        rows: (count: number) => `${count.toLocaleString('ru-RU')} ${rowsWord(count)}`,
        hint: [
            'Конкурент пишется в поле «Конкуренты», комплект — в «Комплект конкурента», исходный текст из файла — в «Конкурент (исходный текст)».',
            'У контакта пишется конкурент и сумма его строки.',
            'Если какого-то из этих полей нет на портале — это видно в таблице колонок.',
        ],
    },
    empty: '—',
} as const;

/** «строка / строки / строк» по числу. */
export function rowsWord(count: number): string {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return 'строка';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'строки';
    return 'строк';
}
