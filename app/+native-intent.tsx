import { rewriteSystemPath } from '@/lib/routing';

/** Rewrites incoming native URLs before Expo Router resolves them. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    return rewriteSystemPath(path);
  } catch {
    // Throwing here would crash the app; fall back to the original path.
    return path;
  }
}
