'use client';

import { APP_WIDGETS_TEXT as TEXT } from '../../consts/app-widgets.const';
import { useAppWidgets } from '../../lib/hooks/use-app-widgets';
import { widgetGroups } from '../../lib/view/widget-catalog.view';
import { WidgetGroupSection } from './components/WidgetGroupSection';
import { WidgetsError } from './components/WidgetsError';

/**
 * «Виджеты приложения»: виджет — карточка, в ней сразу название, адрес и
 * места. Сбой повторной загрузки карточки не убирает: в них может быть
 * несохранённый ввод.
 */
export const AppWidgetsPage = () => {
    const { data, error, isLoading, isError, isFetching, refetch } =
        useAppWidgets();

    return (
        <div className="space-y-6">
            <div className="space-y-2">
                <h1 className="text-3xl font-bold">{TEXT.title}</h1>
                <p className="max-w-3xl text-sm text-muted-foreground">
                    {TEXT.intro}
                </p>
            </div>

            {isLoading && (
                <p className="text-sm text-muted-foreground">{TEXT.loading}</p>
            )}
            {isError && (
                <WidgetsError
                    error={error}
                    isRetrying={isFetching}
                    onRetry={() => void refetch()}
                />
            )}
            {data &&
                widgetGroups(data.widgets).map(group => (
                    <WidgetGroupSection
                        key={group.title}
                        group={group}
                        catalog={data}
                    />
                ))}
        </div>
    );
};
