'use client';

import React from 'react';
import { logClient } from '../lib/helper/logClient';
import { ErrorPage } from '@/modules/pages';
import { errorHandler } from '../lib/error-handler';
import { isResizeObserverNoise } from '../lib/resize-observer-noise';
// логгер на клиенте

interface Props {
    children: React.ReactNode;
}

interface State {
    hasError: boolean;
}

export class ErrorBoundary extends React.Component<Props, State> {
    private unsubscribe?: () => void;
    private unsubscribeCritical?: () => void;

    constructor(props: Props) {
        super(props);
        this.state = { hasError: false };
    }

    componentDidMount() {
        // Отлавливаем глобальные ошибки
        window.addEventListener('error', this.handleGlobalError);
        window.addEventListener(
            'unhandledrejection',
            this.handleUnhandledRejection,
        );

        // Подписываемся на критические ошибки из ErrorHandler
        this.unsubscribeCritical = errorHandler.subscribeToCriticalErrors(
            this.handleCriticalError,
        );
    }

    componentWillUnmount() {
        window.removeEventListener('error', this.handleGlobalError);
        window.removeEventListener(
            'unhandledrejection',
            this.handleUnhandledRejection,
        );

        // Отписываемся от ErrorHandler
        if (this.unsubscribeCritical) {
            this.unsubscribeCritical();
        }
    }

    handleGlobalError = (event: ErrorEvent) => {
        // Безвредное сообщение браузера, экран ошибки не нужен.
        if (isResizeObserverNoise(event)) return;

        console.error('Global error caught:', event.error || event.message);
        this.setState({ hasError: true });
    };

    handleUnhandledRejection = (event: PromiseRejectionEvent) => {
        console.error('Unhandled promise rejection:', event.reason);
        this.setState({ hasError: true });
    };

    handleCriticalError = (error: Error) => {
        console.error('Critical error from ErrorHandler:', error);
        this.setState({ hasError: true });
    };

    static getDerivedStateFromError(): State {
        return { hasError: true };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        logClient('React ErrorBoundary', {
            error: error.toString(),
            stack: errorInfo.componentStack,
        });
    }

    render() {
        return this.state.hasError ? <ErrorPage /> : this.props.children;
    }
}
