import { describe, expect, it } from 'vitest';
import { CONNECTION_STEP_TEXT } from '../../consts/connection-steps.const';
import { CONNECTION_STEP_CODES } from '../../model';
import { fallbackSteps, type ConnectionStepView } from './connection-flow.view';
import {
    attentionTitles,
    canPickEmployee,
    currentStepCode,
    entitiesMarkAction,
    findStep,
    isConnectionStepCode,
    neighbourSteps,
    stepDescription,
    stepHref,
    stepShortTitle,
    waitingTitles,
    wizardNavItems,
} from './connection-wizard.view';

const step = (
    code: string,
    status: ConnectionStepView['status'],
): ConnectionStepView => ({
    code,
    title: `Шаг ${code}`,
    status,
    summary: '',
    hint: '',
});

/** Владелец заведён, а почту ещё не подтвердил. */
const waitingOwner = { ...step('owner', 'warn'), waiting: true };

const steps = [
    step('client', 'done'),
    step('owner', 'warn'),
    step('webhook', 'todo'),
    step('app_keys', 'blocked'),
];

describe('тексты шагов', () => {
    it('у каждого шага есть название, короткая подпись и описание', () => {
        CONNECTION_STEP_CODES.forEach(code => {
            const text = CONNECTION_STEP_TEXT[code];
            expect(text.title).not.toBe('');
            expect(text.short).not.toBe('');
            expect(text.description).not.toBe('');
        });
    });
});

describe('isConnectionStepCode', () => {
    it('знает девять шагов и не принимает чужие', () => {
        expect(CONNECTION_STEP_CODES).toHaveLength(9);
        expect(isConnectionStepCode('auth_mode')).toBe(true);
        expect(isConnectionStepCode('organization')).toBe(false);
        expect(isConnectionStepCode('toString')).toBe(false);
    });
});

describe('stepShortTitle и stepDescription', () => {
    it('у известного шага — свои тексты', () => {
        expect(stepShortTitle(step('webhook', 'todo'))).toBe('Вебхук');
        expect(stepDescription('webhook')).toContain('вебхук портала');
    });

    it('у незнакомого — название сервера и без описания', () => {
        expect(stepShortTitle(step('billing', 'todo'))).toBe('Шаг billing');
        expect(stepDescription('billing')).toBeNull();
    });
});

describe('findStep', () => {
    it('находит по коду, нет — null', () => {
        expect(findStep(steps, 'owner')?.status).toBe('warn');
        expect(findStep(steps, 'widgets')).toBeNull();
    });
});

describe('currentStepCode', () => {
    it('шаг из адреса, если он есть в списке', () => {
        expect(currentStepCode(steps, 'app_keys')).toBe('app_keys');
    });

    it('без шага или с чужим — первый не сделанный', () => {
        expect(currentStepCode(steps, null)).toBe('owner');
        expect(currentStepCode(steps, 'organization')).toBe('owner');
    });

    it('где ждём клиента, мимо, пока есть другие обязательные', () => {
        expect(
            currentStepCode(
                [
                    step('client', 'done'),
                    waitingOwner,
                    step('webhook', 'todo'),
                ],
                null,
            ),
        ).toBe('webhook');
    });

    it('осталось только ждать — он и открыт, шаг по желанию не раньше', () => {
        expect(
            currentStepCode(
                [
                    step('client', 'done'),
                    waitingOwner,
                    step('webhook', 'done'),
                    step('employees', 'todo'),
                ],
                null,
            ),
        ).toBe('owner');
    });

    it('шаг по желанию — после всех обязательных', () => {
        const optional = step('employees', 'todo');
        expect(
            currentStepCode([optional, step('widgets', 'todo')], null),
        ).toBe('widgets');
        expect(
            currentStepCode([step('client', 'done'), optional], null),
        ).toBe('employees');
    });

    it('всё сделано или статусов нет — первый', () => {
        expect(
            currentStepCode(
                [step('client', 'done'), step('owner', 'done')],
                null,
            ),
        ).toBe('client');
        expect(currentStepCode(fallbackSteps(), null)).toBe('client');
    });

    it('шагов нет — null', () => {
        expect(currentStepCode([], 'owner')).toBeNull();
    });

    it('незнакомый шаг сервера можно открыть', () => {
        expect(currentStepCode([step('billing', 'todo')], null)).toBe(
            'billing',
        );
    });
});

describe('wizardNavItems', () => {
    it('галка у сделанных, подсветка у текущего, остальные впереди', () => {
        expect(wizardNavItems(steps, 'webhook')).toEqual([
            { code: 'client', label: 'Клиент', state: 'done' },
            { code: 'owner', label: 'Владелец', state: 'upcoming' },
            { code: 'webhook', label: 'Вебхук', state: 'current' },
            { code: 'app_keys', label: 'Ключи', state: 'upcoming' },
        ]);
    });
});

describe('attentionTitles', () => {
    it('только шаги с замечанием', () => {
        expect(attentionTitles(steps)).toEqual(['Владелец']);
        expect(attentionTitles(fallbackSteps())).toEqual([]);
    });

    it('где ждём клиента — отдельной строкой', () => {
        const waiting = [waitingOwner, step('webhook', 'warn')];
        expect(attentionTitles(waiting)).toEqual(['Вебхук']);
        expect(waitingTitles(waiting)).toEqual(['Владелец']);
        expect(waitingTitles(steps)).toEqual([]);
    });
});

describe('canPickEmployee', () => {
    it('портал отдаст сотрудников: вебхук задан или есть приложение', () => {
        expect(canPickEmployee([step('webhook', 'done')])).toBe(true);
        expect(canPickEmployee([step('webhook', 'warn')])).toBe(true);
    });

    it('вебхука нет или сводка не загрузилась — выбирать не из чего', () => {
        expect(canPickEmployee([step('webhook', 'todo')])).toBe(false);
        expect(canPickEmployee(fallbackSteps())).toBe(false);
        expect(canPickEmployee([])).toBe(false);
    });
});

describe('neighbourSteps', () => {
    it('соседи в середине и по краям', () => {
        expect(neighbourSteps(steps, 'owner')).toEqual({
            prev: 'client',
            next: 'webhook',
        });
        expect(neighbourSteps(steps, 'client').prev).toBeNull();
        expect(neighbourSteps(steps, 'app_keys').next).toBeNull();
    });

    it('шага нет в списке — соседей нет', () => {
        expect(neighbourSteps(steps, 'widgets')).toEqual({
            prev: null,
            next: null,
        });
    });
});

describe('stepHref', () => {
    it('ставит шаг и сохраняет остальные параметры', () => {
        expect(stepHref('/connect/portal/42', '', 'owner')).toBe(
            '/connect/portal/42?step=owner',
        );
        expect(
            stepHref('/portal/42/connection', 'a=1&step=client', 'owner'),
        ).toBe('/portal/42/connection?a=1&step=owner');
    });
});

describe('entitiesMarkAction', () => {
    it('у заведённого в админке — поставить или снять', () => {
        expect(entitiesMarkAction('manual', 'todo')).toBe('mark');
        expect(entitiesMarkAction('manual', 'done')).toBe('unmark');
    });

    it('у установленного клиентом и без сводки — нет', () => {
        expect(entitiesMarkAction('self_installed', 'todo')).toBeNull();
        expect(entitiesMarkAction(null, 'todo')).toBeNull();
        expect(entitiesMarkAction('manual', null)).toBeNull();
    });
});
