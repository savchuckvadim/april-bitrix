import type { FC } from 'react';

/** Название в две строки: длинное не раздувает список, целиком — по наведению. */
export const TaskName: FC<{ name: string }> = ({ name }) => (
    <p
        title={name}
        className="line-clamp-2 font-medium leading-snug [overflow-wrap:anywhere] text-foreground"
    >
        {name}
    </p>
);
