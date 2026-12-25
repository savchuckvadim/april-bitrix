'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
    CONNECTION_BOARD_KEY,
    CONNECTION_FLOW_KEY,
} from '@/modules/entities/portal/connection/consts/query-keys.const';
import { APP_WIDGETS_TEXT as TEXT } from '../../consts/app-widgets.const';
import { APP_WIDGETS_KEY } from '../../consts/query-keys.const';
import type {
    AppWidgetCode,
    UpdateWidgetPayload,
    WidgetCatalog,
} from '../../model';
import { AppWidgetsHelper } from '../api/app-widgets-helper';
import { replaceWidget } from '../view/widget-catalog.view';

const helper = new AppWidgetsHelper();

/** Виджеты и справочник мест. */
export const useAppWidgets = () =>
    useQuery({
        queryKey: APP_WIDGETS_KEY,
        queryFn: () => helper.catalog(),
        retry: 1,
    });

/**
 * Что устаревает после сохранения: рекомендуемые места у соседних виджетов
 * и сверка мест в шагах порталов.
 */
const STALE_KEYS: ReadonlyArray<readonly string[]> = [
    APP_WIDGETS_KEY,
    CONNECTION_BOARD_KEY,
    CONNECTION_FLOW_KEY,
];

interface SaveWidgetVars {
    code: AppWidgetCode;
    payload: UpdateWidgetPayload;
}

/** Сохранить поля одного виджета. Ошибку показывает его карточка, без тоста. */
export const useSaveWidget = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ code, payload }: SaveWidgetVars) =>
            helper.update(code, payload),
        onSuccess: saved => {
            qc.setQueryData<WidgetCatalog>(
                APP_WIDGETS_KEY,
                catalog => catalog && replaceWidget(catalog, saved),
            );
            toast.success(TEXT.saved(saved.title.value));
            STALE_KEYS.forEach(
                queryKey => void qc.invalidateQueries({ queryKey }),
            );
        },
    });
};
