import { describe, expect, it } from 'vitest';
import { APP_DISPLAY_MODE } from '../../../types/app/app-type';
import { getDisplayMode } from '../display-mode';

describe('getDisplayMode', () => {
    it.each([
        ['CRM_COMPANY_DETAIL_TAB', APP_DISPLAY_MODE.ENTITY_CARD],
        ['CRM_COMPANY_DETAIL_ACTIVITY', APP_DISPLAY_MODE.TIMELINE],
        ['TASK_VIEW_TAB', APP_DISPLAY_MODE.TASK],
        ['CALL_CARD', APP_DISPLAY_MODE.CALL_CARD],
        // Настраиваемое дело открывается в слайдере, меню — на всю страницу.
        ['DEFAULT', APP_DISPLAY_MODE.PUBLIC],
        ['', APP_DISPLAY_MODE.PUBLIC],
    ])('%s → %s', (placement, mode) => {
        expect(getDisplayMode(placement)).toBe(mode);
    });
});
