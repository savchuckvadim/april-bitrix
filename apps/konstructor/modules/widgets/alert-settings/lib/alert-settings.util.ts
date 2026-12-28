import type { AlertGroup, AlertLevel, AlertTone } from '@/modules/entities/composition';

/** Значение переключателя «Как на портале»: личной строгости нет */
export const PORTAL_LEVEL = 'portal';

interface AlertGroupText {
    code: AlertGroup;
    title: string;
    description: string;
    /** Пример сообщения группы: так оно будет выглядеть при выбранной строгости */
    sample: string;
}

export const ALERT_GROUP_TEXTS: readonly AlertGroupText[] = [
    {
        code: 'filling',
        title: 'Наполнение',
        description:
            'Вес комплекта, правки неизменяемого комплекта, число пакетов ЭР, академия под другой срок.',
        sample: 'Неправильный вес комплекта: 5 вместо 6',
    },
    {
        code: 'lt',
        title: 'Legal Tech',
        description: 'Вес без пакета в каталоге, пустой пакет, пакет только для отдела сервиса.',
        sample: 'Платный Legal Tech: пакета весом 6 в каталоге нет',
    },
];

const LEVEL_LABEL: Record<AlertLevel, string> = {
    warnings: 'Предупреждения',
    errors: 'Ошибки',
    block: 'Не пропускать',
};

const LEVEL_NOTE: Record<AlertLevel, string> = {
    warnings: 'Жёлтым, работа не останавливается.',
    errors: 'Красным с пульсацией, работа не останавливается.',
    block: 'Красным с пульсацией, и следующие шаги закрыты, пока ошибка не исправлена.',
};

export const ALERT_LEVEL_OPTIONS: readonly { value: string; label: string }[] = [
    { value: PORTAL_LEVEL, label: 'Как на портале' },
    { value: 'warnings', label: LEVEL_LABEL.warnings },
    { value: 'errors', label: LEVEL_LABEL.errors },
    { value: 'block', label: LEVEL_LABEL.block },
];

/** Группа предупреждений на экране настроек */
export interface AlertGroupView extends AlertGroupText {
    /** Выбранный вариант переключателя */
    value: string;
    /** Что это значит словами */
    note: string;
    tone: AlertTone;
}

/** Группа с выбором сотрудника: без него — строгость портала для отдела сделки. */
export const describeAlertGroup = (
    group: AlertGroupText,
    personal: AlertLevel | null,
    portal: AlertLevel,
    serviceDepartment: boolean,
): AlertGroupView => {
    const level = personal ?? portal;
    const department = serviceDepartment ? 'отдела сервиса' : 'отдела продаж';
    return {
        ...group,
        value: personal ?? PORTAL_LEVEL,
        note: personal
            ? LEVEL_NOTE[level]
            : `На портале для ${department} сейчас «${LEVEL_LABEL[level]}». ${LEVEL_NOTE[level]}`,
        tone: level === 'warnings' ? 'warning' : 'error',
    };
};
