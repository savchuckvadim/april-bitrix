import Link from 'next/link';

interface ServiceSignalGroupsHintProps {
    portalId: number;
}

/**
 * Группы сервисных сигналов ищут на этой странице, но здесь на отдел одна
 * группа, а сигналы приходят в несколько — поэтому они в настройках.
 */
export const ServiceSignalGroupsHint = ({
    portalId,
}: ServiceSignalGroupsHintProps) => (
    <span className="block">
        <b>Сервисные сигналы</b> здесь не назначаются: их группы (одна или
        несколько) выбираются в{' '}
        <Link
            className="underline"
            href={`/portal/${portalId}/app-settings#setting-signals_task_group_ids`}
        >
            настройках отдела сервиса
        </Link>
        . «ОС Звонки» — группа для задач по звонкам этого отдела.
    </span>
);
