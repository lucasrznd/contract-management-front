import { useState } from 'react';
import type { AutoCompleteChangeEvent } from 'primereact/autocomplete';

/**
 * Value binding for a single-selection AutoComplete over objects: spread the result on the AutoComplete.
 * The typed text stays in the input without reaching the form, which only receives a picked item,
 * or null when the field is cleared (or left without a match, with `forceSelection`).
 */
export function useAutoCompleteValue<T extends object>(value: T | null, onChange: (value: T | null) => void) {
    const [text, setText] = useState<string | null>(null);

    // When the form changes the value (reset, a record loaded for editing, a pick), the typed text is dropped.
    const [prevValue, setPrevValue] = useState(value);
    if (value !== prevValue) {
        setPrevValue(value);
        setText(null);
    }

    return {
        value: text ?? value,
        onChange: (e: AutoCompleteChangeEvent) => {
            if (typeof e.value === 'string' && e.value !== '') {
                setText(e.value);
                return;
            }
            setText(null);
            onChange(e.value && typeof e.value === 'object' ? (e.value as T) : null);
        },
    };
}
