'use client';

import { useParams } from 'next/navigation';
import { OnecCatalogPanel } from '@/modules/entities/konstructor/onec-catalog';

export default function PortalKonstructorOnecCatalogPage() {
    const params = useParams<{ portalId: string }>();
    return <OnecCatalogPanel portalId={Number(params.portalId)} />;
}
