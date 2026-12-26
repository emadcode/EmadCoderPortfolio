export const DEFAULT_CANONICAL_ORIGIN = 'https://emadcode.github.io/EmadCoderPortfolio';

export function isIndexableLocation(hostname: string, pathname: string): boolean {
  const host = hostname.toLowerCase();
  if (host === 'emadcoder.com' || host === 'www.emadcoder.com') {
    return true;
  }

  if (host === 'emadcode.github.io') {
    const isPortfolioPath =
      pathname === '/EmadCoderPortfolio' || pathname.startsWith('/EmadCoderPortfolio/');
    const isPreviewPath =
      pathname === '/EmadCoderPortfolio/preview' ||
      pathname.startsWith('/EmadCoderPortfolio/preview/');
    return isPortfolioPath && !isPreviewPath;
  }

  return false;
}

export function buildCanonicalUrl(
  pathname: string,
  canonicalOrigin: string = DEFAULT_CANONICAL_ORIGIN,
): string {
  const cleanOrigin = canonicalOrigin.replace(/\/+$/, '');
  const normalizedPath = pathname.startsWith('/') ? pathname : `/${pathname}`;

  if (normalizedPath === '/' || normalizedPath === '') {
    return `${cleanOrigin}/`;
  }

  let originPath = '';
  try {
    originPath = new URL(cleanOrigin).pathname.replace(/\/+$/, '');
  } catch {
    originPath = '';
  }

  const strippedPath =
    originPath && (normalizedPath === originPath || normalizedPath.startsWith(`${originPath}/`))
      ? normalizedPath.slice(originPath.length) || '/'
      : normalizedPath;

  return strippedPath === '/' ? `${cleanOrigin}/` : `${cleanOrigin}${strippedPath}`;
}
