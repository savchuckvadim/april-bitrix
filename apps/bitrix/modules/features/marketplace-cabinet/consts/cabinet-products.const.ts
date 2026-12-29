/** Часть приложения April, которую подключают порталу. */
export interface ProductInfo {
    code: string;
    title: string;
    description: string;
}

/** Описания частей — на фронте: бэк отдаёт только код и состояние. */
export const PRODUCT_CATALOG: readonly ProductInfo[] = [
    {
        code: 'sales',
        title: 'Отдел продаж',
        description:
            'Звонки, конструктор КП и отчёты в карточках сделок и компаний.',
    },
    {
        code: 'service',
        title: 'Отдел сервиса',
        description:
            'Звонки, КП и отчёты отдела сервиса. Подключается вместе с отделом продаж.',
    },
];

/** Только эту часть кабинет ставит кнопкой; «Сервис» ставится вместе с ней. */
export const INSTALLABLE_PRODUCT = 'sales';
