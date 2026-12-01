/**
 * The record id in a URL like `/empresas/42`, or null when it isn't one the API could have issued.
 * Ids are positive integers for now; when they become UUIDs (issue #13), only this check changes.
 */
export function parseRecordId(raw: string | undefined): number | null {
    if (!raw || !/^[1-9]\d*$/.test(raw)) return null;
    const id = Number(raw);
    return Number.isSafeInteger(id) ? id : null;
}
