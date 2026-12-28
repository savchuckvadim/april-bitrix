import { describe, expect, it } from 'vitest';
import { ALERT_GROUP_TEXTS, ALERT_LEVEL_OPTIONS, describeAlertGroup, PORTAL_LEVEL } from '../alert-settings.util';

const [filling] = ALERT_GROUP_TEXTS;

describe('настройка строгости предупреждений', () => {
    it('две группы и четыре варианта: первый — как на портале', () => {
        expect(ALERT_GROUP_TEXTS.map(group => group.code)).toEqual(['filling', 'lt']);
        expect(ALERT_LEVEL_OPTIONS.map(option => option.value)).toEqual([PORTAL_LEVEL, 'warnings', 'errors', 'block']);
    });

    it('личного выбора нет: видно, что задано на портале для своего отдела', () => {
        const sales = describeAlertGroup(filling!, null, 'errors', false);
        expect(sales.value).toBe(PORTAL_LEVEL);
        expect(sales.tone).toBe('error');
        expect(sales.note).toContain('для отдела продаж сейчас «Ошибки»');
        expect(describeAlertGroup(filling!, null, 'warnings', true).note).toContain(
            'для отдела сервиса сейчас «Предупреждения»',
        );
    });

    it('личный выбор сильнее портала, пример показан его цветом', () => {
        const soft = describeAlertGroup(filling!, 'warnings', 'block', false);
        expect(soft).toMatchObject({ value: 'warnings', tone: 'warning' });
        expect(soft.note).not.toContain('портал');
        expect(describeAlertGroup(filling!, 'block', 'warnings', false)).toMatchObject({ value: 'block', tone: 'error' });
    });
});
