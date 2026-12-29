import { describe, expect, it } from 'vitest';
import { shouldFitFrame } from '../frame-fit';

describe('shouldFitFrame', () => {
    it.each(['TASK_VIEW_TAB', 'TASK_VIEW_SIDEBAR', 'TASK_VIEW_TOP_PANEL'])(
        'вкладка задачи (%s): фрейм растёт за содержимым',
        place => {
            expect(shouldFitFrame(place)).toBe(true);
        },
    );

    it.each([
        ['вкладка карточки', 'CRM_COMPANY_DETAIL_TAB'],
        ['дело в таймлайне', 'CRM_DEAL_DETAIL_ACTIVITY'],
        ['карточка звонка', 'CALL_CARD'],
        ['настраиваемое дело и меню', 'DEFAULT'],
        ['место ещё неизвестно', ''],
    ])('%s: высоту не трогаем', (_, place) => {
        expect(shouldFitFrame(place)).toBe(false);
    });
});
