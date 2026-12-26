'use client';

import { usePathname } from 'next/navigation';
import { buildHeaderNav } from '../lib/build-header-nav';
import type { HeaderNavSection } from '../model/navigation.types';

/** Разделы шапки для открытой страницы. */
export const useHeaderNav = (): HeaderNavSection[] =>
    buildHeaderNav(usePathname());
