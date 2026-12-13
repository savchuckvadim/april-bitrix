'use client';

import { useParams } from 'next/navigation';
import { OnecInvoicesPanel } from '@/modules/entities/konstructor/onec-invoices';

export default function PortalKonstructorOnecInvoicesPage() {
    const params = useParams<{ portalId: string }>();
    return <OnecInvoicesPanel portalId={Number(params.portalId)} />;
}
