import { useState } from 'react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '@/shared/api/api';
import { expect, test, vi } from 'vitest';
import CompanyPicker from './CompanyPicker';
import { renderWithProviders } from '@/test/renderWithProviders';
import { pageOf } from '@/test/pageOf';
import type { Company } from '../types/company.types';

function company(id: number, tradeName: string, urlImage: string | null): Company {
    return {
        id,
        businessName: `${tradeName} LTDA`,
        tradeName,
        registrationNumber: '12345678000190',
        cpf: null,
        stateRegistration: null,
        phoneNumber: '43991234567',
        email: 'contato@empresa.com',
        streetName: 'Rua A',
        avenueName: 'Centro',
        number: 10,
        city: 'Londrina',
        state: 'PR',
        zipCode: '86000000',
        urlImage,
    };
}

const companies = [company(1, 'Padaria Sol', 'https://storage/sol.png'), company(2, 'Padaria Lua', null)];

/** Holds the value like the form's Controller does, so every change re-renders the picker. */
function ControlledPicker({
    initial = null,
    onChange,
}: {
    initial?: Company | null;
    onChange: (c: Company | null) => void;
}) {
    const [value, setValue] = useState<Company | null>(initial);
    return (
        <CompanyPicker
            inputId="company"
            value={value}
            onChange={(picked) => {
                setValue(picked);
                onChange(picked);
            }}
        />
    );
}

test('suggests the companies the API finds for the text and picks one', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: pageOf(companies) });
    const onChange = vi.fn();
    renderWithProviders(<ControlledPicker onChange={onChange} />);

    await userEvent.type(screen.getByRole('combobox'), 'padaria');

    expect(await screen.findByAltText('Padaria Sol')).toHaveAttribute('src', 'https://storage/sol.png');
    await userEvent.click(await screen.findByText('Padaria Sol'));
    expect(onChange).toHaveBeenCalledWith(companies[0]);
    expect(screen.getByRole('combobox')).toHaveValue('Padaria Sol');
    expect(get).toHaveBeenCalledWith('/companies', {
        params: expect.objectContaining({ text: 'padaria', size: 20 }),
    });
});

test('keeps the typed text in the input while searching, without changing the form value', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: pageOf(companies) });
    const onChange = vi.fn();
    renderWithProviders(<ControlledPicker onChange={onChange} />);

    await userEvent.type(screen.getByRole('combobox'), 'padaria');

    expect(await screen.findByText('Padaria Lua')).toBeInTheDocument();
    expect(screen.getByRole('combobox')).toHaveValue('padaria');
    expect(onChange).not.toHaveBeenCalled();
});

test('shows the company already set, as when editing', () => {
    renderWithProviders(<ControlledPicker initial={companies[0]} onChange={() => {}} />);

    expect(screen.getByRole('combobox')).toHaveValue('Padaria Sol');
});

test('clears the field when it is left without picking a company', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: pageOf(companies) });
    const onChange = vi.fn();
    renderWithProviders(<ControlledPicker initial={companies[1]} onChange={onChange} />);

    const input = screen.getByRole('combobox');
    await userEvent.clear(input);
    await userEvent.type(input, 'xyz');
    await userEvent.tab();

    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(input).toHaveValue('');
});
