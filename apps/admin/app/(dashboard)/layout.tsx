import { ContentFrame } from '@/modules/widgets';

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <ContentFrame>{children}</ContentFrame>;
}
