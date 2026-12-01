import { expect, test } from 'vitest';
import { parseRecordId } from '@/shared/helpers/recordId.helper';

test.each([
    ['42', 42],
    ['1', 1],
    [undefined, null],
    ['', null],
    ['0', null],
    ['007', null],
    ['-3', null],
    ['4.2', null],
    ['abc', null],
    ['12abc', null],
    ['99999999999999999999', null],
])('%j → %j', (raw, expected) => {
    expect(parseRecordId(raw)).toBe(expected);
});
