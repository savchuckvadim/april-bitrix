import { Layers } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';

export interface FullBuildLinkProps {
    onClick: () => void;
    disabled?: boolean;
}

/**
 * «К полной сборке» на шагах экспресс-счёта: переход в полный поток с тем,
 * что уже введено. Куда именно, решает вызывающий (fullBuildRoute).
 */
export const FullBuildLink = ({ onClick, disabled }: FullBuildLinkProps) => (
    <Button variant="link" onClick={onClick} disabled={disabled}>
        <Layers aria-hidden />
        К полной сборке
    </Button>
);
