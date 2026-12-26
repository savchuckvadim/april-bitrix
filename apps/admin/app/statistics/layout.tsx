import { ContentFrame } from '@/modules/widgets';

export default function StatisticsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <ContentFrame>{children}</ContentFrame>;
}
