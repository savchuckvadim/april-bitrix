import { isAnyOf, type ListenerMiddlewareInstance } from '@reduxjs/toolkit';
import { documentProvidertAC, resolveStateProvider } from '@/modules/entities/provider';
import { initPortal } from '@/modules/entities/portal';
import { applySetTaxChange, rowSetActions, type KRow } from '@/modules/entities/row-set';
import type { AppDispatch, RootState } from '../store';

/**
 * Налог поставщика ↔ цены строк (легаси changeProviderTax): LIC и бесплатные
 * строки пропускаются, ручные скидки сохраняются, слепки не пересобираются
 * по каталогу. Живёт в слое приложения: row-set о поставщике не знает, у
 * публичной версии поставщика нет.
 *
 * `rowSet.context.withTax` хранит налог, с которым посчитаны строки сейчас.
 * Слушатель сверяет его с налогом поставщика и пересчитывает только при
 * реальном расхождении. Сверка идёт и при приходе поставщика, и после
 * раскладки слепка (restore), поэтому порядок «слепок / поставщик» значения
 * не имеет.
 *
 * Поставщик «определился», когда пришёл список (status ready) и портал
 * загружен или упал: до этого в списке первым стоит поставщик из настроек
 * пользователя, а поставщик сделки (`document_provider`) ещё не прочитан.
 * Пока поставщик не определился, слушатель ничего не считает: иначе налог
 * приняли бы по чужому поставщику, а следующая смена на поставщика сделки
 * дала бы второй круг ×1.05 / ÷1.05. При приходе списка и портала слушатель
 * сам вычисляет поставщика сделки так же, как applyDealProvider (тот может
 * сработать позже в той же цепочке действий): поле сделки, затем слепок
 * сделки, выбор этой сессии сильнее обоих.
 *
 * Слепок без признака налога (`taxUnknown`): налог поставщика принимается
 * без пересчёта слепочных строк. Строки, собранные до этого момента
 * (их цены отличаются от `taxUnknownBases`), пересчитываются с налога, с которым они
 * собраны, на налог поставщика.
 */
export function setupProviderTaxListener(
    listenerMiddleware: ListenerMiddlewareInstance,
) {
    listenerMiddleware.startListening.withTypes<RootState, AppDispatch>()({
        matcher: isAnyOf(
            documentProvidertAC.setCurrent,
            documentProvidertAC.setFetched,
            rowSetActions.restore,
            initPortal.fulfilled,
            initPortal.rejected,
        ),
        effect: (action, listenerApi) => {
            const state = listenerApi.getState();
            const { current, status } = state.documentProvider;
            // нет поставщика (пустой список): пересчитывать не от чего
            if (!current) return;

            let provider = current;
            // выбор менеджера (setCurrent) действует сразу; остальные события
            // ждут, пока определится поставщик сделки
            if (!documentProvidertAC.setCurrent.match(action)) {
                const portalStatus = state.portal.status;
                const settled =
                    status === 'ready' &&
                    (portalStatus === 'succeeded' || portalStatus === 'failed');
                if (!settled) return;
                // поставщик сделки (поле, слепок) сильнее выбранного, кроме выбора
                // этой сессии. Для restore текущий остаётся: вариант и заготовка
                // поставщика не меняют; поставщика слепка сделки слушатель
                // поставил ещё до раскладки строк
                if (!rowSetActions.restore.match(action)) {
                    provider = resolveStateProvider(state) ?? current;
                }
            }

            const nowTaxed = Boolean(provider.withTax);
            const { catalog } = state.catalog;
            const { withTax: wasTaxed, taxUnknown, taxUnknownBases } =
                state.rowSet.context;
            if (nowTaxed === wasTaxed && !taxUnknown) return;

            // setWithTax снимает признак неизвестности вместе со списком ключей
            listenerApi.dispatch(rowSetActions.setWithTax(nowTaxed));
            if (nowTaxed === wasTaxed) return;

            const skipRow = taxUnknown
                ? (row: KRow) => taxUnknownBases?.[row.key] === row.price.base
                : null;
            for (const set of [
                state.rowSet.general,
                ...state.rowSet.alternative,
            ]) {
                if (!set.rows.length) continue;
                const next = applySetTaxChange(set, catalog, wasTaxed, nowTaxed, skipRow);
                // цены не изменились (например, одни лицензионные строки): набор не трогаем,
                // иначе спецификация договора и превью КП помечаются устаревшими зря
                if (next === set) continue;
                listenerApi.dispatch(rowSetActions.writeSyncedSet(next));
            }
        },
    });
}
