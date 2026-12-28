import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/modules/app/model/store';
import { selectCatalog } from '@/modules/entities/catalog';
import {
    type BuildError,
    findBuildErrors,
    selectAlternativeSets,
    selectGeneralSet,
    selectRowSetContext,
} from '@/modules/entities/row-set';
// прямым путём: баррель редактора тянет весь его UI
import { selectAlertLevels } from '@/modules/features/composition-editor/model/CompositionViewSlice';

/** Ошибки составов всей сборки: одни на «Итог», шаги и карточки товаров, считаются один раз. */
export const selectBuildErrors: (state: RootState) => BuildError[] = createSelector(
    [selectGeneralSet, selectAlternativeSets, selectRowSetContext, selectCatalog, selectAlertLevels],
    (general, alternative, context, catalog, levels) =>
        findBuildErrors({ general, alternative, context, catalog, levels }),
);
