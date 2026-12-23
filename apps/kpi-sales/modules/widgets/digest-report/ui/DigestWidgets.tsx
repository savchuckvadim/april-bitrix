'use client';

import type { ComponentType } from 'react';
import type { DigestTabKey } from '../lib/digest-tabs';
import { DigestFeed } from '../digest-feed';
import { DigestPlans } from '../digest-plans';
import { DigestPresentations } from '../digest-presentations';
import { DigestRatingBoard } from '../digest-ratings';
import { DigestSales } from '../digest-sales';
import { DigestTable } from '../digest-table';
import { DigestTimeline } from '../digest-timeline';

/** Виджет каждой подвкладки. */
const WIDGETS: Record<DigestTabKey, ComponentType> = {
    hours: DigestTimeline,
    employees: DigestTable,
    rating: DigestRatingBoard,
    plan: DigestPlans,
    presentations: DigestPresentations,
    sales: DigestSales,
    feed: DigestFeed,
};

interface DigestWidgetsProps {
    tab: DigestTabKey;
}

/** Виджет открытой подвкладки. */
export const DigestWidgets = ({ tab }: DigestWidgetsProps) => {
    const Widget = WIDGETS[tab];
    return <Widget />;
};
