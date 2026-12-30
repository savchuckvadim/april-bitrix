/** Где обращения к старым серверам пока остаются и до какого шага. */
export interface LegacyException {
    /** Файл или папка от корня репозитория; папка — со слэшем на конце. */
    path: string;
    reason: string;
}

const OLD_CABINET = 'прежние страницы кабинета: решает владелец';
const KONSTRUCTOR_TYPES =
    'типы из пакета старого бэка, запросов нет: уберёт сессия конструктора';
const KONSTRUCTOR_SAVE =
    'сохранение шаблона КП идёт на старый бэк: уберёт сессия конструктора';
const DEV_MODE = 'запросы к Битриксу вне фрейма, только разработка';

/**
 * Список только сокращается: шаг сделан — строка отсюда ушла. План и порядок —
 * docs/legacy-removal.tasks.md.
 */
export const LEGACY_EXCEPTIONS: readonly LegacyException[] = [
    { path: 'packages/api/src/index.ts', reason: DEV_MODE },
    { path: 'packages/api/src/services/back-api.ts', reason: DEV_MODE },
    { path: 'packages/bitrix/src/core/', reason: DEV_MODE },

    // Конструктор — по файлам: новое обращение в нём тест должен заметить.
    { path: 'apps/konstructor/package.json', reason: KONSTRUCTOR_TYPES },
    {
        path: 'apps/konstructor/modules/entities/complect/type/complect.type.ts',
        reason: KONSTRUCTOR_TYPES,
    },
    {
        path: 'apps/konstructor/modules/entities/offer-template-block/ui/hero/OfferHeroPdf.tsx',
        reason: KONSTRUCTOR_TYPES,
    },
    {
        path: 'apps/konstructor/modules/entities/offer-template-block/ui/letter/render-pdf/RenderOfferLetter.tsx',
        reason: KONSTRUCTOR_TYPES,
    },
    {
        path: 'apps/konstructor/modules/entities/offer-template/model/OfferTemplateSlice.ts',
        reason: KONSTRUCTOR_TYPES,
    },
    {
        path: 'apps/konstructor/modules/entities/offer/hook/useOffer.ts',
        reason: KONSTRUCTOR_TYPES,
    },
    {
        path: 'apps/konstructor/modules/entities/offer/type/offer.type.ts',
        reason: KONSTRUCTOR_TYPES,
    },
    {
        path: 'apps/konstructor/modules/entities/offer-template/model/OfferTemplateThunk.ts',
        reason: KONSTRUCTOR_SAVE,
    },

    { path: 'packages/nest-api/', reason: OLD_CABINET },
    { path: 'packages/ai-api/', reason: OLD_CABINET },
    { path: 'apps/bitrix/package.json', reason: OLD_CABINET },
    { path: 'apps/bitrix/next.config.ts', reason: OLD_CABINET },
    { path: 'apps/bitrix/app/(product)/bitrix/', reason: OLD_CABINET },
    { path: 'apps/bitrix/app/api/bitrix/', reason: OLD_CABINET },
    { path: 'apps/bitrix/modules/app/model/thunk/', reason: OLD_CABINET },
    { path: 'apps/bitrix/modules/entities/ai-materials/', reason: OLD_CABINET },
    { path: 'apps/bitrix/modules/entities/ai-settings/', reason: OLD_CABINET },
    { path: 'apps/bitrix/modules/entities/bx-app/', reason: OLD_CABINET },
    { path: 'apps/bitrix/modules/entities/portal/', reason: OLD_CABINET },
    { path: 'apps/bitrix/modules/processes/auth/', reason: OLD_CABINET },
    { path: 'apps/bitrix/modules/shared/api/', reason: OLD_CABINET },
];
