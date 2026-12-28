/** Сотрудник, которого выбрали в штатном окне Битрикса (`BX24.selectUser`). */
export interface BxSelectedUser {
    id: number;
    /** Имя, как его показывает портал */
    name: string;
    /** Должность; не заполнена — пустая строка */
    position: string;
}
