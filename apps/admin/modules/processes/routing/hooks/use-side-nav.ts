'use client';

import { usePathname } from 'next/navigation';
import { buildSideNav } from '../lib/build-side-nav';
import type { SideNavView } from '../model/navigation.types';

/** Боковое меню для открытой страницы. */
export const useSideNav = (): SideNavView => buildSideNav(usePathname());
