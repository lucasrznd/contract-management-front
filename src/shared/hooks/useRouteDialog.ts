import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import type { UseQueryResult } from '@tanstack/react-query';
import { parseRecordId } from '@/shared/helpers/recordId.helper';

interface RouteDialogOptions<T> {
    /** The list's path, e.g. `/empresas`; the edit dialog lives at `/empresas/:id`. */
    basePath: string;
    /** Loads the record when the URL names one that wasn't picked from the list (shared link, refresh, new tab). */
    useFindById: (id: number | null, options: { enabled: boolean }) => Pick<UseQueryResult<T>, 'data' | 'isError'>;
}

/** Set on the history entry when the dialog was opened from the list, so closing it can step back to that entry. */
interface RouteDialogState {
    fromList?: boolean;
}

/**
 * Like useDialogState, but the edit dialog is reflected in the URL (`/empresas/42?page=2`), so it can be shared,
 * survives a refresh and the browser's back button closes it. The list's query params are kept both ways.
 * Opening with no record (to create one) stays local, without a route.
 *
 * A record picked from the list is shown right away; one named only by the URL is fetched (`loading` meanwhile).
 * An id that isn't valid, or that the API can't find, leads back to the list (the query already shows the error).
 */
export function useRouteDialog<T extends { id: number }>({ basePath, useFindById }: RouteDialogOptions<T>) {
    const { id: rawId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const id = parseRecordId(rawId);
    const listUrl = `${basePath}${location.search}`;

    const [creating, setCreating] = useState(false);
    const [picked, setPicked] = useState<T | null>(null);
    const [key, setKey] = useState(0);
    const [routeId, setRouteId] = useState<number | null>(null);

    // Leaving a record forgets the one picked from the list, so coming back to it (browser's forward button) fetches
    // fresh data instead of showing what was there before.
    if (id !== routeId) {
        setRouteId(id);
        if (id === null) setPicked(null);
    }

    const hasPicked = id !== null && picked?.id === id;
    const fetched = useFindById(id, { enabled: id !== null && !hasPicked });
    const current = id === null ? null : hasPicked ? picked : (fetched.data ?? null);

    const visible = creating || current !== null;

    // Kept while the dialog closes, so its content doesn't vanish mid-animation.
    const [shown, setShown] = useState<T | null>(null);
    if (current && current !== shown) setShown(current);

    // Changes each time the dialog opens (once its record is at hand), so the form inside remounts with its data.
    // A background refetch while it's open doesn't remount it, which would throw away what the user typed.
    const [wasVisible, setWasVisible] = useState(false);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible) setKey((k) => k + 1);
    }

    const failed = (rawId !== undefined && id === null) || (id !== null && !hasPicked && fetched.isError);
    useEffect(() => {
        if (failed) navigate(listUrl, { replace: true });
    }, [failed]);

    // A close already on its way (going back is asynchronous) must not step back a second time.
    const closedAt = useRef<string | null>(null);

    return {
        visible,
        item: creating ? null : shown,
        key,
        /** Waiting for the record named by the URL. */
        loading: id !== null && current === null && !failed,
        open: (item: T | null = null) => {
            if (!item) {
                setCreating(true);
                return;
            }
            setPicked(item);
            navigate(`${basePath}/${item.id}${location.search}`, { state: { fromList: true } });
        },
        close: () => {
            if (creating) {
                setCreating(false);
                return;
            }
            if (rawId === undefined || closedAt.current === location.key) return;
            closedAt.current = location.key;
            if ((location.state as RouteDialogState | null)?.fromList) navigate(-1);
            else navigate(listUrl, { replace: true });
        },
    };
}
