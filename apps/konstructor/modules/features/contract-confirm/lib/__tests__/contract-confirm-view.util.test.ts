import { describe, expect, it } from 'vitest';
import type { ContractTermPlan, ContractTermPlans } from '@/modules/entities/contract-document';
import { formatRub } from '@/modules/shared/lib/money';
import {
    buildContractConfirmView,
    confirmEntriesOf,
    contractConfirmLines,
    contractConfirmViewOf,
    formatRuDate,
} from '../contract-confirm-view.util';

const texts = (plan: ContractTermPlan | null) => contractConfirmLines(plan).map(line => line.text);

/** Бюджетный договор услуг: срок по датам 01.11.2026 – 31.10.2027, 1 200 ₽ в месяц. */
const budgetPlan = (patch: Partial<ContractTermPlan> = {}): ContractTermPlan => ({
    variant: 'budget-service',
    contractKind: 'service',
    months: 12,
    term: { months: 12, source: 'dates', dates: { months: 12, fullMonths: 12, extraDays: 0 }, datesProblem: null },
    datesTerm: { months: 12, fullMonths: 12, extraDays: 0 },
    start: '2026-11-01',
    end: '2027-10-31',
    quantity: 1,
    count: 1,
    monthSum: 1200,
    total: 14400,
    fullSum: 1200,
    formMonths: null,
    provider: { name: 'Гарант-Сервис', withTax: false },
    ...patch,
});

const advancePlan = (patch: Partial<ContractTermPlan> = {}): ContractTermPlan => ({
    ...budgetPlan({ variant: 'advance', months: 3, term: null, total: 3600, quantity: 3 }),
    ...patch,
});

const productPlan = (kind: 'lic' | 'abon', patch: Partial<ContractTermPlan> = {}): ContractTermPlan => ({
    ...budgetPlan({ variant: 'product-term', contractKind: kind, months: 12, term: null, total: 14400 }),
    ...patch,
});

describe('бюджетная организация и договор услуг', () => {
    it('общая стоимость = сумма в месяц × срок, источник срока объяснён', () => {
        expect(texts(budgetPlan())).toEqual([
            `Договор для бюджетной организации. Общая стоимость договора = ${formatRub(1200)} × 12 мес. = ${formatRub(14400)}`,
            `Сумма в месяц за единицу: ${formatRub(1200)}`,
            'Срок 12 мес. посчитан по датам договора: с 01.11.2026 по 31.10.2027.',
            'Поставщик «Гарант-Сервис» работает без НДС',
        ]);
    });

    it('неполный месяц: пояснение про округление вверх', () => {
        const plan = budgetPlan({
            months: 13,
            total: 15600,
            term: { months: 13, source: 'dates', dates: { months: 13, fullMonths: 12, extraDays: 15 }, datesProblem: null },
            end: '2027-11-15',
        });
        const lines = contractConfirmLines(plan);
        expect(lines[0]?.text).toContain('× 13 мес.');
        const rounding = lines.find(line => line.text.startsWith('Неполный месяц'));
        expect(rounding).toEqual({
            text: 'Неполный месяц округлён вверх до целого: 12 полных мес. и ещё 15 дн.',
            tone: 'warning',
        });
    });

    it('дат нет, срок из поля формы', () => {
        const plan = budgetPlan({
            months: 18,
            total: 21600,
            start: '',
            end: '',
            formMonths: '18',
            term: { months: 18, source: 'form', dates: null, datesProblem: null },
        });
        expect(texts(plan)).toContain('Срок 18 мес. взят из поля «Количество месяцев действия договора».');
    });

    it('дат и срока нет, срок по количеству товара с пометкой «проверьте»', () => {
        const plan = budgetPlan({
            months: 5,
            total: 6000,
            start: '',
            end: '',
            term: { months: 5, source: 'quantity', dates: null, datesProblem: null },
        });
        const lines = contractConfirmLines(plan);
        expect(lines.map(line => line.text)).toContain('Дат договора и срока в форме нет.');
        expect(lines.find(line => line.text.includes('по количеству в КП, проверьте'))).toEqual({
            text: 'Срок 5 мес. по количеству в КП, проверьте.',
            tone: 'warning',
        });
    });

    it('неверные и неполные даты объяснены, срок взят дальше по порядку', () => {
        const invalid = budgetPlan({
            months: 3,
            total: 3600,
            term: { months: 3, source: 'quantity', dates: null, datesProblem: 'invalid' },
        });
        expect(texts(invalid).some(text => text.startsWith('Даты договора заданы неверно'))).toBe(true);
        const incomplete = budgetPlan({
            months: 3,
            total: 3600,
            term: { months: 3, source: 'form', dates: null, datesProblem: 'incomplete' },
        });
        expect(texts(incomplete)).toContain('Даты договора заполнены не полностью, по ним срок не считается.');
    });

    it('срок определить нельзя: предупреждение вместо суммы', () => {
        const lines = contractConfirmLines(budgetPlan({ months: null, total: null, term: null }));
        expect(lines).toHaveLength(1);
        expect(lines[0]).toMatchObject({ tone: 'warning' });
    });
});

describe('лицензия и абонемент: срок из товара', () => {
    it('абонемент: срок из абонемента, поставщик с НДС', () => {
        const lines = texts(productPlan('abon', { provider: { name: 'Гарант', withTax: true } }));
        expect(lines[0]).toBe('Срок берётся из абонемента: 12 мес.');
        expect(lines).toContain(`Сумма в месяц: ${formatRub(1200)}`);
        expect(lines).toContain('Поставщик «Гарант» работает с НДС');
    });

    it('лицензия: НДС не облагается независимо от поставщика', () => {
        const lines = texts(productPlan('lic', { months: 6, provider: { name: 'Гарант', withTax: true } }));
        expect(lines[0]).toBe('Срок берётся из лицензии: 6 мес.');
        expect(lines).toContain('НДС не облагается');
        expect(lines.some(text => text.startsWith('Поставщик'))).toBe(false);
    });

    it('несколько лицензий: названо их число, сумма в месяц за одну', () => {
        const lines = texts(productPlan('lic', { quantity: 3, count: 3 }));
        expect(lines[0]).toBe('Срок берётся из лицензии: 12 мес.');
        expect(lines[1]).toBe(`Лицензий: 3, сумма в месяц за одну: ${formatRub(1200)}`);
    });

    it('даты договора дают другой срок: пометка, что уйдёт срок товара', () => {
        const plan = productPlan('lic', {
            months: 12,
            end: '2027-04-30',
            datesTerm: { months: 6, fullMonths: 6, extraDays: 0 },
        });
        expect(contractConfirmLines(plan).find(line => line.tone === 'warning')?.text).toBe(
            'Даты договора (с 01.11.2026 по 30.04.2027) дают 6 мес., в договор уйдёт срок лицензии: 12 мес.',
        );
    });

    it('даты совпали со сроком товара или не заданы: пометки нет', () => {
        expect(contractConfirmLines(productPlan('abon')).some(line => line.tone === 'warning')).toBe(false);
        expect(
            contractConfirmLines(productPlan('abon', { start: '', end: '', datesTerm: null })).some(
                line => line.tone === 'warning',
            ),
        ).toBe(false);
    });
});

describe('остальные клиенты: аванс по количеству товара', () => {
    it('сумма в месяц и аванс одной строкой каждая', () => {
        expect(texts(advancePlan())).toEqual([
            `Сумма в месяц: ${formatRub(1200)}`,
            `Аванс: 3 мес. × ${formatRub(1200)} = ${formatRub(3600)} (по количеству товара)`,
            'Поставщик «Гарант-Сервис» работает без НДС',
        ]);
    });

    it('количество не задано: аванс не считается', () => {
        expect(contractConfirmLines(advancePlan({ months: null, total: null }))[0]).toMatchObject({ tone: 'warning' });
    });

    it('поставщика нет: строки про НДС нет', () => {
        expect(texts(advancePlan({ provider: null })).some(text => text.includes('НДС'))).toBe(false);
    });
});

describe('окно целиком', () => {
    it('поля срока есть только у бюджетного договора услуг', () => {
        expect(buildContractConfirmView([{ key: 'single', title: null, plan: budgetPlan() }]).fields).toEqual({
            start: '2026-11-01',
            end: '2027-10-31',
            months: null,
        });
        expect(buildContractConfirmView([{ key: 'single', title: null, plan: advancePlan() }]).fields).toBeNull();
        expect(buildContractConfirmView([{ key: 'single', title: null, plan: productPlan('lic') }]).fields).toBeNull();
    });

    it('поле «Срок, мес.» показывается, когда форма договора его отдаёт', () => {
        const view = buildContractConfirmView([{ key: 'single', title: null, plan: budgetPlan({ formMonths: '' }) }]);
        expect(view.fields?.months).toBe('');
    });

    it('«ОК» доступен, когда у каждого договора есть срок', () => {
        const ok = { key: 'a', title: 'А', plan: budgetPlan() };
        const broken = { key: 'b', title: 'Б', plan: budgetPlan({ months: null, total: null }) };
        expect(buildContractConfirmView([ok]).canConfirm).toBe(true);
        expect(buildContractConfirmView([ok, broken]).canConfirm).toBe(false);
        expect(buildContractConfirmView([{ key: 'c', title: null, plan: null }]).canConfirm).toBe(false);
        expect(buildContractConfirmView([]).canConfirm).toBe(false);
    });

    it('у варианта в заголовке раздела его название', () => {
        const view = buildContractConfirmView([{ key: 'a', title: 'Бухгалтеру', plan: advancePlan() }]);
        expect(view.sections[0]).toMatchObject({ key: 'a', title: 'Бухгалтеру' });
    });
});

describe('договоры цели подтверждения', () => {
    const plans: ContractTermPlans = {
        single: budgetPlan(),
        units: [
            { key: '201', title: 'Бухгалтеру', plan: advancePlan() },
            { key: '202', title: 'Юристу', plan: advancePlan() },
        ],
    };

    it('один договор', () => {
        expect(confirmEntriesOf(plans, { scope: 'single' })).toEqual([{ key: 'single', title: null, plan: plans.single }]);
    });

    it('все договоры вариантов по порядку единиц', () => {
        expect(confirmEntriesOf(plans, { scope: 'all' }).map(entry => entry.key)).toEqual(['201', '202']);
    });

    it('договор одного варианта по ключу; нет такой единицы — пусто', () => {
        expect(confirmEntriesOf(plans, { scope: 'unit', unitKey: '202' }).map(entry => entry.title)).toEqual(['Юристу']);
        expect(confirmEntriesOf(plans, { scope: 'unit', unitKey: '999' })).toEqual([]);
    });
});

describe('общий договор на все варианты', () => {
    const plansOf = (first: ContractTermPlan | null, second: ContractTermPlan | null): ContractTermPlans => ({
        single: budgetPlan(),
        units: [
            { key: '201', title: 'Бухгалтеру', plan: first },
            { key: '202', title: 'Юристу', plan: second },
        ],
    });
    const viewOf = (first: ContractTermPlan | null, second: ContractTermPlan | null) =>
        contractConfirmViewOf(plansOf(first, second), { scope: 'common' });
    const linesOf = (view: ReturnType<typeof viewOf>, index: number) =>
        view.sections[index]?.lines.map(line => line.text);

    it('первым итог по всем вариантам, под ним сумма каждого', () => {
        const view = viewOf(budgetPlan(), budgetPlan({ monthSum: 800, total: 9600 }));
        expect(view.sections.map(section => section.title)).toEqual(['Весь договор', 'Бухгалтеру', 'Юристу']);
        expect(linesOf(view, 0)?.[0]).toBe(
            `Договор для бюджетной организации. Общая стоимость договора = ${formatRub(2000)} × 12 мес. = ${formatRub(24000)}`,
        );
        expect(linesOf(view, 1)).toEqual([`Сумма в месяц: ${formatRub(1200)}`, `Стоимость: ${formatRub(14400)}`]);
        expect(linesOf(view, 2)).toEqual([`Сумма в месяц: ${formatRub(800)}`, `Стоимость: ${formatRub(9600)}`]);
        expect(view.canConfirm).toBe(true);
    });

    it('даты и срок правятся там же, где у одного договора', () => {
        expect(viewOf(budgetPlan(), budgetPlan()).fields).toEqual({
            start: '2026-11-01',
            end: '2027-10-31',
            months: null,
        });
    });

    it('абонемент: к сроку добавлена стоимость всего договора', () => {
        const view = viewOf(productPlan('abon', { fullSum: 14400 }), productPlan('abon', { fullSum: 9600 }));
        expect(linesOf(view, 0)).toContain(`Стоимость договора: ${formatRub(24000)}`);
        expect(linesOf(view, 2)).toContain(`Стоимость: ${formatRub(9600)}`);
    });

    it('лицензий у вариантов разное число: в итоге месяц от всей стоимости, у варианта своё число', () => {
        const view = viewOf(
            productPlan('lic', { fullSum: 14400 }),
            productPlan('lic', { quantity: 2, count: 2, fullSum: 28800 }),
        );
        expect(linesOf(view, 0)).toEqual([
            'Срок берётся из лицензии: 12 мес.',
            `Сумма в месяц: ${formatRub(3600)}`,
            'НДС не облагается',
            `Стоимость договора: ${formatRub(43200)}`,
        ]);
        expect(linesOf(view, 2)).toEqual([
            `Лицензий: 2, сумма в месяц за одну: ${formatRub(1200)}`,
            `Стоимость: ${formatRub(28800)}`,
        ]);
    });

    it('даты стёрли в окне, а количество у вариантов разное: общей суммы нет, формировать нельзя', () => {
        const byQuantity = (months: number) =>
            budgetPlan({
                months,
                total: 1200 * months,
                term: { months, source: 'quantity', dates: null, datesProblem: null },
                start: '',
                end: '',
            });
        const view = viewOf(byQuantity(1), byQuantity(3));
        expect(view.canConfirm).toBe(false);
        expect(view.sections[0]?.lines).toEqual([
            { text: expect.stringContaining('Срок у вариантов разный'), tone: 'warning' },
        ]);
        expect(view.fields).not.toBeNull();
        expect(viewOf(byQuantity(3), byQuantity(3)).canConfirm).toBe(true);
    });

    it('у одного варианта срок не определён: формировать нельзя, причина в его разделе', () => {
        const view = viewOf(budgetPlan(), budgetPlan({ months: null, total: null, term: null }));
        expect(view.canConfirm).toBe(false);
        expect(view.sections[2]?.lines[0]).toMatchObject({ tone: 'warning' });
    });

    it('вариант не собрался: итога нет, вместо него предупреждение', () => {
        const view = viewOf(budgetPlan(), null);
        expect(view.canConfirm).toBe(false);
        expect(view.sections[0]?.lines[0]).toMatchObject({ tone: 'warning' });
    });
});

describe('дата в окне', () => {
    it('ISO превращается в дд.мм.гггг, прочее остаётся как есть', () => {
        expect(formatRuDate('2026-11-01')).toBe('01.11.2026');
        expect(formatRuDate('')).toBe('');
        expect(formatRuDate('вчера')).toBe('вчера');
    });
});
