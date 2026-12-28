import { describe, expect, it } from 'vitest';
import type { PortalAppSettingsBlock } from '@/modules/entities/portal/app-settings';
import { questionnaireAppCodes } from './questionnaire-app-codes';

const block = (
    appCode: PortalAppSettingsBlock['appCode'],
): PortalAppSettingsBlock => ({ appCode, settings: [], groups: [] });

describe('questionnaireAppCodes', () => {
    it('порядок приложений — как в настройках портала', () => {
        expect(
            questionnaireAppCodes([block('portal'), block('event-sales')]),
        ).toEqual(['portal', 'event-sales']);
        expect(questionnaireAppCodes([])).toEqual([]);
    });

    it('отдел сервиса анкеты не показывает — в форме его нет', () => {
        expect(
            questionnaireAppCodes([
                block('event-service'),
                block('event-sales'),
            ]),
        ).toEqual(['event-sales']);
    });
});
