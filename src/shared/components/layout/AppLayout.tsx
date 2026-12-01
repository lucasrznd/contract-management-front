import { Suspense, useEffect, useRef } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { Outlet, useLocation } from 'react-router';
import { ProgressSpinner } from 'primereact/progressspinner';
import AppSidenav from './AppSidenav';
import AppFooter from '@/shared/components/footer/AppFooter';
import RouteErrorBoundary from './RouteErrorBoundary';
import { ToastProvider } from '@/shared/components/ui/toast/ToastProvider';
import { ThemeProvider } from '@/shared/theme/ThemeProvider';
import styles from './AppLayout.module.css';

export default function AppLayout() {
    const { pathname, search, key } = useLocation();
    const mainRef = useRef<HTMLElement>(null);
    const last = useRef({ key, pathname, search });
    /** First path segment: `/empresas/42` is still the companies page, with a record's dialog open. */
    const section = pathname.split('/')[1];

    // Without full page reloads, reset scroll and focus like a fresh page load would. Opening or closing a record's
    // dialog (`/empresas` ↔ `/empresas/42`, same query) keeps the list where it was.
    useEffect(() => {
        const previous = last.current;
        if (previous.key === key) return;
        last.current = { key, pathname, search };
        const dialogToggled =
            previous.pathname !== pathname && previous.pathname.split('/')[1] === section && previous.search === search;
        if (dialogToggled) return;
        window.scrollTo(0, 0);
        mainRef.current?.focus({ preventScroll: true });
    }, [key]);

    return (
        <HelmetProvider>
            <ThemeProvider>
                <ToastProvider>
                    <div className={styles.shell}>
                        <AppSidenav />

                        <div className={styles.content}>
                            <main ref={mainRef} tabIndex={-1} className={styles.main}>
                                {/* Keyed by section so navigating away from a failed page clears the error, while a
                                    record's dialog (`/empresas/42`) doesn't remount the list beneath it. */}
                                <RouteErrorBoundary key={section}>
                                    <Suspense
                                        fallback={
                                            <div className={styles.fallback}>
                                                <ProgressSpinner />
                                            </div>
                                        }
                                    >
                                        <Outlet />
                                    </Suspense>
                                </RouteErrorBoundary>
                            </main>

                            <AppFooter />
                        </div>
                    </div>
                </ToastProvider>
            </ThemeProvider>
        </HelmetProvider>
    );
}
