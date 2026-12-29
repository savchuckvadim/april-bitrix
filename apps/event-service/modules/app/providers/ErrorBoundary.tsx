'use client';

import React from 'react';
import { ErrorPage } from '@/modules/pages';
import { logClient } from '../lib/helper/logClient';
import { isResizeObserverNoise } from '../lib/resize-observer-noise';

interface Props {
    children: React.ReactNode;
}

interface State {
    hasError: boolean;
}

/**
 * Экран поломки — только когда сломался сам показ страницы. Отказ фонового
 * запроса или ошибка в обработчике форму не закрывают: в ней неотправленный
 * отчёт. Они уходят в консоль.
 */
export class ErrorBoundary extends React.Component<Props, State> {
    state: State = { hasError: false };

    static getDerivedStateFromError(): State {
        return { hasError: true };
    }

    componentDidMount() {
        window.addEventListener('error', this.logGlobalError);
        window.addEventListener('unhandledrejection', this.logRejection);
    }

    componentWillUnmount() {
        window.removeEventListener('error', this.logGlobalError);
        window.removeEventListener('unhandledrejection', this.logRejection);
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        void logClient('React ErrorBoundary', {
            error: error.toString(),
            stack: errorInfo.componentStack,
        });
    }

    logGlobalError = (event: ErrorEvent) => {
        if (isResizeObserverNoise(event)) return;
        console.error('Ошибка вне показа:', event.error || event.message);
    };

    logRejection = (event: PromiseRejectionEvent) => {
        console.error('Необработанный отказ:', event.reason);
    };

    render() {
        return this.state.hasError ? <ErrorPage /> : this.props.children;
    }
}
