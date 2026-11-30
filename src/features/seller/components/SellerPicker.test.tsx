import { useState } from 'react';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '@/shared/api/api';
import { expect, test, vi } from 'vitest';
import SellerPicker from './SellerPicker';
import { renderWithProviders } from '@/test/renderWithProviders';
import { pageOf } from '@/test/pageOf';
import type { Seller } from '../types/seller.types';

const sellers = [
    { id: 1, name: 'João Silva', phoneNumber: '19993818293', urlImage: 'https://storage/joao.png' },
    { id: 2, name: 'Joana Lima', phoneNumber: '43991234567', urlImage: null },
];

/** Holds the value like the form's Controller does, so every change re-renders the picker. */
function ControlledPicker({
    initial = null,
    onChange,
}: {
    initial?: Seller | null;
    onChange: (s: Seller | null) => void;
}) {
    const [value, setValue] = useState<Seller | null>(initial);
    return (
        <SellerPicker
            inputId="seller"
            value={value}
            onChange={(seller) => {
                setValue(seller);
                onChange(seller);
            }}
        />
    );
}

test('suggests the sellers the API finds for the text and picks one', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: pageOf(sellers) });
    const onChange = vi.fn();
    renderWithProviders(<ControlledPicker onChange={onChange} />);

    await userEvent.type(screen.getByRole('combobox'), 'joao');

    expect(await screen.findByAltText('João Silva')).toHaveAttribute('src', 'https://storage/joao.png');
    await userEvent.click(await screen.findByText('João Silva'));
    expect(onChange).toHaveBeenCalledWith(sellers[0]);
    expect(screen.getByRole('combobox')).toHaveValue('João Silva');
    expect(get).toHaveBeenCalledWith('/sellers', {
        params: { text: 'joao', page: undefined, size: 20, sort: ['name,asc', 'id,asc'] },
    });
});

test('keeps the typed text in the input while searching, without changing the form value', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: pageOf(sellers) });
    const onChange = vi.fn();
    renderWithProviders(<ControlledPicker onChange={onChange} />);

    await userEvent.type(screen.getByRole('combobox'), 'joao');

    expect(await screen.findByText('Joana Lima')).toBeInTheDocument();
    expect(screen.getByRole('combobox')).toHaveValue('joao');
    expect(onChange).not.toHaveBeenCalled();
});

test('shows the seller already set, as when editing', () => {
    renderWithProviders(<ControlledPicker initial={sellers[0]} onChange={() => {}} />);

    expect(screen.getByRole('combobox')).toHaveValue('João Silva');
});

test('clears the field when it is left without picking a seller', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: pageOf(sellers) });
    const onChange = vi.fn();
    renderWithProviders(<ControlledPicker initial={sellers[1]} onChange={onChange} />);

    const input = screen.getByRole('combobox');
    await userEvent.clear(input);
    await userEvent.type(input, 'xyz');
    await userEvent.tab();

    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(input).toHaveValue('');
});

test('the dropdown button lists the first sellers', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: pageOf(sellers) });
    renderWithProviders(<SellerPicker inputId="seller" value={null} onChange={() => {}} />);

    await userEvent.click(screen.getByRole('button', { name: 'Listar vendedores' }));

    expect(await screen.findByText('Joana Lima')).toBeInTheDocument();
    await waitFor(() => expect(get.mock.lastCall![1]!.params.text).toBeUndefined());
});
