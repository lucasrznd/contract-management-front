import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation, useNavigate, type NavigateFunction } from 'react-router';
import { ToastProvider } from '@/shared/components/ui/toast/ToastProvider';

interface RenderOptions {
    /** Where the router starts. */
    url?: string;
    /** Route pattern the component is rendered at (e.g. `/empresas/:id?`), so it can read params from `url`. */
    path?: string;
}

/**
 * Renders a component with the providers AppLayout normally gives it, at `url` (lists read their state from it).
 * `location` follows the URL as the component changes it; `navigate` drives the router like the browser would
 * (`navigate(-1)` is its back button).
 */
export function renderWithProviders(ui: ReactElement, { url = '/', path }: RenderOptions = {}) {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const location = { pathname: '', search: '' };
    const router = { navigate: (() => {}) as NavigateFunction };

    function LocationProbe() {
        const current = useLocation();
        location.pathname = current.pathname;
        location.search = current.search;
        router.navigate = useNavigate();
        return null;
    }

    const result = render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter initialEntries={[url]}>
                <ToastProvider>
                    {path ? (
                        <Routes>
                            <Route path={path} element={ui} />
                        </Routes>
                    ) : (
                        ui
                    )}
                </ToastProvider>
                <LocationProbe />
            </MemoryRouter>
        </QueryClientProvider>,
    );
    return { ...result, location, navigate: (...args: Parameters<NavigateFunction>) => router.navigate(...args) };
}
