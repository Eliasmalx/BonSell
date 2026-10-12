import { useTheme } from '@/contexts/theme-context';

export function useColorScheme() {
  const { effectiveScheme } = useTheme();
  return effectiveScheme;
}