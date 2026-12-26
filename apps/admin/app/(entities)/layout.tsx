import { ContentFrame } from '@/modules/widgets';

export default function EntitiesLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <ContentFrame>{children}</ContentFrame>;
}
