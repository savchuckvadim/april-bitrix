import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { IconAction } from '../IconAction';

/*
 * DOM-окружения в тестах нет: кнопку берём из дерева элементов. IconAction —
 * функция без хуков, её результат — подсказка, а кнопка лежит в children.
 */

const Icon = () => null;

interface ButtonProps {
    disabled?: boolean;
    onClick?: () => void;
    'aria-disabled'?: boolean;
    'aria-busy'?: boolean;
    'aria-label'?: string;
}

const buttonOf = (node: ReactNode): ReactElement<ButtonProps> => {
    if (!isValidElement<{ children?: ReactNode }>(node)) throw new Error('IconAction ничего не вернул');
    const { children } = node.props;
    if (!isValidElement<ButtonProps>(children) || children.type !== 'button') {
        throw new Error('в подсказке нет кнопки');
    }
    return children;
};

describe('IconAction: действие уже идёт', () => {
    it('кнопка остаётся в порядке обхода клавиатурой: aria-disabled и aria-busy вместо disabled', () => {
        const onClick = vi.fn();
        const button = buttonOf(IconAction({ icon: Icon, label: 'Развернуть', onClick, busy: true }));

        expect(button.props['aria-disabled']).toBe(true);
        expect(button.props['aria-busy']).toBe(true);
        expect(button.props.disabled).toBeUndefined();
        expect(button.props['aria-label']).toBe('Развернуть');
    });

    it('повторное нажатие не проходит', () => {
        const onClick = vi.fn();
        const button = buttonOf(IconAction({ icon: Icon, label: 'Развернуть', onClick, busy: true }));

        button.props.onClick?.();

        expect(onClick).not.toHaveBeenCalled();
    });

    it('без busy кнопка обычная: нажатие проходит, aria-disabled и aria-busy нет', () => {
        const onClick = vi.fn();
        const button = buttonOf(IconAction({ icon: Icon, label: 'Развернуть', onClick }));

        button.props.onClick?.();

        expect(onClick).toHaveBeenCalledTimes(1);
        expect(button.props['aria-disabled']).toBeUndefined();
        expect(button.props['aria-busy']).toBeUndefined();
    });
});
