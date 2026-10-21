import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';

/**
 * Calls `refetch` whenever the screen regains focus (e.g. back from an edit
 * screen), but not on the first focus, which is the query's own initial load.
 */
export function useRefetchOnFocus(refetch: () => unknown) {
  const focusedBefore = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (focusedBefore.current) void refetch();
      focusedBefore.current = true;
    }, [refetch]),
  );
}
