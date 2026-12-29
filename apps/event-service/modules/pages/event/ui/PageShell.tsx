import type { FC, ReactNode } from 'react';

/**
 * Обёртка страницы: фон темы и отступы. Высоту не задаёт: её держит каркас
 * приложения, а во вкладке задачи страница выше окна раздувала бы фрейм.
 */
export const PageShell: FC<{ children: ReactNode }> = ({ children }) => (
    <main className="bg-background p-2 sm:p-3">{children}</main>
);
