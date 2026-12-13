'use client';

import { useParams } from 'next/navigation';
import { OnecPaymentsPanel } from '@/modules/entities/konstructor/onec-payments';

export default function PortalKonstructorOnecPaymentsPage() {
    const params = useParams<{ portalId: string }>();
    return <OnecPaymentsPanel portalId={Number(params.portalId)} />;
}
