import { createSelector } from '@reduxjs/toolkit';
import { normalizeEventReportEventType } from '@workspace/event-sales-flow';
import type { RootState } from '@/modules/app/model/store';
import { isPresentationDone } from '@/modules/entities/EventPresentation/lib/presentation-done';
// Прямой путь: барель отчёта о презентации тянет UI формы.
import { presentationReportEventKey } from '@/modules/features/AfterPresentation/lib/check-presentation.event-key';
import { EventItemResultType } from '@/modules/widgets/EventItem/model/EventItemSlice';
import { parseEventTags } from './event-tags-catalog';
import { buildEventTagOptions, type EventTagOption } from './event-tags-options';

const PRESENTATION = 'presentation';
const WARM = 'warm';

/**
 * Типы события ЭТОГО отчёта в кодах бэка: тип дела, а при проведённой
 * презентации — и «презентация». Презентация без отметки «проведена» при
 * результативном отчёте уходит звонком (как в build-flow-payload). Код дела
 * приводится той же нормализацией, что у бэка
 * (`normalizeEventReportEventType` зеркального пакета): `ss`/`event` →
 * звонок, старые синонимы → свои коды, неизвестное → звонок, — иначе блок
 * показал бы признак, который сервер отбросит, или спрятал бы нужный.
 */
export const selectReportEventTypesKey = (state: RootState): string => {
    const raw = state.eventTask.current?.eventType ?? null;
    const done = isPresentationDone(state.eventPresentation);
    const isResult = state.eventItemMenu.type === EventItemResultType.RESULT;
    const taskType =
        raw === PRESENTATION && !done && isResult
            ? WARM
            : raw
              ? normalizeEventReportEventType(raw)
              : null;
    const types = [taskType, done ? PRESENTATION : null].filter(
        (type): type is string => Boolean(type),
    );
    return [...new Set(types)].join(',');
};

/** Каталог признаков портала — разбор настройки один раз на её значение. */
export const selectEventTagCatalog = createSelector(
    [(state: RootState) => state.app.config.eventTags],
    raw => parseEventTags(raw),
);

/** Отметки текущей формы: чужие (другого дела/клиента) не действуют. */
const selectCurrentOverrides = createSelector(
    [
        (state: RootState) => state.eventTags,
        (state: RootState) => presentationReportEventKey(state),
    ],
    (tags, eventKey) => (tags.eventKey === eventKey ? tags.overrides : {}),
);

/** Признаки формы отчёта с отметками. Каталог пуст — пустой список. */
export const selectEventTagOptions = createSelector(
    [
        selectEventTagCatalog,
        selectReportEventTypesKey,
        (state: RootState) => state.app.bitrix.company,
        selectCurrentOverrides,
    ],
    (catalog, typesKey, company, overrides): EventTagOption[] =>
        buildEventTagOptions({
            catalog,
            eventTypes: typesKey ? typesKey.split(',') : [],
            company: (company ?? null) as unknown as Record<
                string,
                unknown
            > | null,
            overrides,
        }),
);

/**
 * Коды отмеченных признаков — в `report.tags` payload отчёта. Каталог пуст
 * (портал признаков не завёл) — сразу пусто, форма отчёта не читается.
 */
export const selectReportTags = (state: RootState): string[] =>
    selectEventTagCatalog(state).length
        ? selectEventTagOptions(state)
              .filter(option => option.checked)
              .map(option => option.code)
        : [];
