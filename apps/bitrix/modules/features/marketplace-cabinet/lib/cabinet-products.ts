import type { CabinetSummary } from '@workspace/bitrix';
import {
    INSTALLABLE_PRODUCT,
    PRODUCT_CATALOG,
    type ProductInfo,
} from '../consts/cabinet-products.const';

export interface ProductView extends ProductInfo {
    active: boolean;
    /** Часть у портала есть, но ещё не установлена — показать кнопку. */
    installable: boolean;
}

/**
 * Части приложения портала. Пусто — частей ему не заводили (портал подключили
 * мы сами): карточка с «Не подключён» читалась бы как поломка.
 */
export const productViews = (
    products: CabinetSummary['products'] | undefined,
): ProductView[] =>
    products?.length
        ? PRODUCT_CATALOG.map(item => {
              const own = products.find(product => product.code === item.code);
              const active = own?.status === 'active';
              return {
                  ...item,
                  active,
                  installable:
                      item.code === INSTALLABLE_PRODUCT &&
                      own !== undefined &&
                      !active,
              };
          })
        : [];
