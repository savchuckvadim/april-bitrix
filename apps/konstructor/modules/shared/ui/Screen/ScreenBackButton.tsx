import { ArrowLeft } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';

export interface ScreenBackButtonProps {
    onClick: () => void;
    /** Подпись; по умолчанию «Назад». */
    label?: string;
    className?: string;
    disabled?: boolean;
}

/** Стрелка «Назад» экрана: одна кнопка на все экраны, куда возвращает, решает вызывающий. */
export const ScreenBackButton = ({
    onClick,
    label = 'Назад',
    className,
    disabled,
}: ScreenBackButtonProps) => (
    <Button variant="ghost" onClick={onClick} className={className} disabled={disabled}>
        <ArrowLeft aria-hidden />
        {label}
    </Button>
);
