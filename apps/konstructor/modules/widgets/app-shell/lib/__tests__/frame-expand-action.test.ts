import { isValidElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { IconAction, type IconActionProps } from '@workspace/april-ui/actions';
import { FrameExpandAction } from '../../ui/FrameExpandAction';

/** DOM-окружения в тестах нет: смотрим, что кнопка отдаёт в IconAction. */
const propsOf = (isBusy: boolean, onExpand = vi.fn()): IconActionProps => {
    const element = FrameExpandAction({ isAvailable: true, isBusy, onExpand });
    if (!isValidElement<IconActionProps>(element) || element.type !== IconAction) {
        throw new Error('кнопка «Развернуть» не нарисована');
    }
    return element.props;
};

describe('кнопка «Развернуть на весь экран»', () => {
    it('вне вкладки карточки кнопки нет', () => {
        expect(
            FrameExpandAction({ isAvailable: false, isBusy: false, onExpand: vi.fn() }),
        ).toBeNull();
    });

    it('выравнивание идёт: кнопка занята (busy), disabled не ставится — фокус клавиатуры остаётся на ней', () => {
        const props = propsOf(true);

        expect(props.busy).toBe(true);
        expect(props.disabled).toBeUndefined();
        expect(props.label).toBe('Развернуть на весь экран');
    });

    it('выравнивание не идёт: кнопка свободна и зовёт выравнивание', () => {
        const onExpand = vi.fn();
        const props = propsOf(false, onExpand);

        props.onClick?.();

        expect(props.busy).toBe(false);
        expect(onExpand).toHaveBeenCalledTimes(1);
    });
});
