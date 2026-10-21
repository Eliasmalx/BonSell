import { isPublicRoute, rewriteSystemPath } from '@/lib/routing';

describe('isPublicRoute', () => {
  it.each([
    [['(tabs)']],
    [['(tabs)', 'favorites']],
    [['(tabs)', 'chat']],
    [['(tabs)', 'listing', '[id]']],
    [['(tabs)', 'user', '[id]']],
    [['+not-found']],
    [['privacy']],
    [['terms']],
  ])('allows %j without an account', (segments) => {
    expect(isPublicRoute(segments)).toBe(true);
  });

  it.each([
    [['(tabs)', 'profile']],
    [['(tabs)', 'publish']],
    [['profile', 'edit']],
    [['chat', '[id]']],
  ])('requires an account for %j', (segments) => {
    expect(isPublicRoute(segments)).toBe(false);
  });
});

describe('rewriteSystemPath', () => {
  it.each([
    'bonsell://expo-development-client/?url=http%3A%2F%2F192.168.1.41%3A8081',
    '/expo-development-client/?url=x',
    'expo-development-client',
  ])('sends the dev-launch URL %s to home', (path) => {
    expect(rewriteSystemPath(path)).toBe('/');
  });

  it.each([
    '/',
    '/listing/42',
    'bonsell://listing/42',
    '/(auth)/callback?code=abc',
    '/expo-development-clientele',
  ])('keeps app path %s', (path) => {
    expect(rewriteSystemPath(path)).toBe(path);
  });
});
