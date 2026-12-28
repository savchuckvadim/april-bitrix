import { AButton, SectionCard } from '@workspace/april-ui';
import { ToneBadge } from '@workspace/april-ui/badges';
import type { ProductView } from '../../lib/cabinet-products';

interface ProductsCardProps {
    products: readonly ProductView[];
    installing: boolean;
    error: string | null;
    onInstall: () => void;
}

/** Части приложения, подключённые порталу, и установка заведённой части. */
export const ProductsCard = ({
    products,
    installing,
    error,
    onInstall,
}: ProductsCardProps) => (
    <SectionCard
        title="Подключённые части"
        description="Что входит в приложение, определяет договор с April"
    >
        <ul className="flex flex-col gap-4">
            {products.map(product => (
                <li key={product.code} className="rounded-lg border p-4">
                    <div className="flex items-center justify-between gap-2">
                        <h3 className="font-semibold">{product.title}</h3>
                        <ToneBadge tone={product.active ? 'success' : 'muted'}>
                            {product.active ? 'Подключена' : 'Не подключена'}
                        </ToneBadge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {product.description}
                    </p>
                    {product.installable && (
                        <div className="mt-3 w-52">
                            <AButton
                                title={
                                    installing
                                        ? 'Запускаем установку…'
                                        : 'Установить'
                                }
                                size="small"
                                isActive={!installing}
                                clickHendler={onInstall}
                            />
                        </div>
                    )}
                    {product.installable && error && (
                        <p className="mt-2 text-sm text-destructive">{error}</p>
                    )}
                </li>
            ))}
        </ul>
    </SectionCard>
);
