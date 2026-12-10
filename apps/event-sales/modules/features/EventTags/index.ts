// Публичная поверхность фичи «Признаки события» (каталог портала event_tags).
export { eventTagsReducer, eventTagsActions } from './model/EventTagsSlice';
export {
    selectEventTagOptions,
    selectReportTags,
} from './lib/event-tags-selectors';
export { parseEventTags } from './lib/event-tags-catalog';
export type { EventTagDefinition } from './lib/event-tags-catalog';
export { EventTagsBlock } from './ui/EventTagsBlock';
