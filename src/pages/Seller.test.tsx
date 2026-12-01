import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosHeaders } from 'axios';
import { api } from '@/shared/api/api';
import { HelmetProvider } from 'react-helmet-async';
import { expect, test, vi } from 'vitest';
import SellerPage from './Seller';
import { renderWithProviders } from '@/test/renderWithProviders';
import { pageOf } from '@/test/pageOf';
import type { Seller } from '@/features/seller/types/seller.types';

const sellers: Seller[] = [
    { id: 1, name: 'Jorge Silva', phoneNumber: '19993818293', urlImage: null },
    { id: 2, name: 'Patrícia Gomes', phoneNumber: '43991234567', urlImage: null },
];
/** Not on the list's current page, so it's only reachable through its link. */
const ricardo: Seller = { id: 12, name: 'Ricardo Alves', phoneNumber: '1933815555', urlImage: null };

function notFound() {
    const config = { headers: new AxiosHeaders() };
    return new AxiosError('Not Found', 'ERR_BAD_REQUEST', config, null, {
        status: 404,
        statusText: 'Not Found',
        headers: {},
        config,
        data: { message: 'Vendedor não encontrado.' },
    });
}

/** GET /sellers answers the list; GET /sellers/12 answers Ricardo; any other id is a 404. */
function mockApi() {
    return vi.spyOn(api, 'get').mockImplementation(async (url) => {
        if (url === '/sellers') return { data: pageOf(sellers, { totalElements: 42 }) };
        if (url === '/sellers/12') return { data: ricardo };
        throw notFound();
    });
}

const renderPage = (url: string) =>
    renderWithProviders(
        <HelmetProvider>
            <SellerPage />
        </HelmetProvider>,
        { url, path: '/vendedores/:id?' },
    );

const dialogTitle = () => screen.queryByRole('heading', { name: 'Editar vendedor' });

test('a link to a record opens the list with its edit dialog, fetched by id', async () => {
    const get = mockApi();
    renderPage('/vendedores/12?page=2');

    expect(await screen.findByText('Carregando…')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Editar vendedor' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Nome completo')).toHaveValue('Ricardo Alves');
    expect(get).toHaveBeenCalledWith('/sellers/12');
});

test('editing a row puts its id in the URL, keeps the query and uses the row without fetching it', async () => {
    const get = mockApi();
    const { location } = renderPage('/vendedores?text=silva&sort=name,desc');

    await userEvent.click(await screen.findByRole('button', { name: 'Editar Jorge Silva' }));

    expect(await screen.findByRole('heading', { name: 'Editar vendedor' })).toBeInTheDocument();
    expect(location.pathname).toBe('/vendedores/1');
    expect(location.search).toBe('?text=silva&sort=name,desc');
    expect(get).not.toHaveBeenCalledWith('/sellers/1');
});

test('closing the dialog goes back to the list, keeping search, page and sort', async () => {
    mockApi();
    const { location } = renderPage('/vendedores/12?text=ric&page=2&sort=name,desc');
    await screen.findByRole('heading', { name: 'Editar vendedor' });

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(location.pathname).toBe('/vendedores'));
    expect(location.search).toBe('?text=ric&page=2&sort=name,desc');
});

test("closing a dialog opened from the list steps back, so the browser's forward reopens it", async () => {
    mockApi();
    const { location, navigate } = renderPage('/vendedores?page=1');
    await userEvent.click(await screen.findByRole('button', { name: 'Editar Jorge Silva' }));
    await screen.findByRole('heading', { name: 'Editar vendedor' });

    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    await waitFor(() => expect(location.pathname).toBe('/vendedores'));

    act(() => {
        navigate(1);
    });
    await waitFor(() => expect(location.pathname).toBe('/vendedores/1'));
});

test("the browser's back button closes the dialog", async () => {
    mockApi();
    const { location, navigate } = renderPage('/vendedores');
    await userEvent.click(await screen.findByRole('button', { name: 'Editar Patrícia Gomes' }));
    await screen.findByRole('heading', { name: 'Editar vendedor' });

    act(() => {
        navigate(-1);
    });

    await waitFor(() => expect(location.pathname).toBe('/vendedores'));
    await waitFor(() => expect(dialogTitle()).not.toBeInTheDocument());
});

test('an id that does not exist shows the error and goes back to the list', async () => {
    mockApi();
    const { location } = renderPage('/vendedores/99?page=2');

    expect(await screen.findByText('Vendedor não encontrado.')).toBeInTheDocument();
    await waitFor(() => expect(location.pathname).toBe('/vendedores'));
    expect(location.search).toBe('?page=2');
    expect(dialogTitle()).not.toBeInTheDocument();
});

test('an id in the wrong format goes back to the list without asking the API', async () => {
    const get = mockApi();
    const { location } = renderPage('/vendedores/abc?text=jorge');

    await waitFor(() => expect(location.pathname).toBe('/vendedores'));
    expect(location.search).toBe('?text=jorge');
    expect(get).not.toHaveBeenCalledWith(expect.stringMatching(/^\/sellers\/./));
});

test('creating a record stays off the URL', async () => {
    mockApi();
    const { location } = renderPage('/vendedores');

    await userEvent.click(await screen.findByRole('button', { name: /Novo vendedor/ }));

    expect(await screen.findByRole('heading', { name: 'Novo vendedor' })).toBeInTheDocument();
    expect(location.pathname).toBe('/vendedores');
});
