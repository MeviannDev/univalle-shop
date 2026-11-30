export interface CatalogSearchConfig {
  readonly catalogServiceUrl: URL;
  readonly searchServiceUrl: URL;
}

export const CATALOG_SEARCH_CONFIG = Symbol('CATALOG_SEARCH_CONFIG');

export function loadCatalogSearchConfig(
  env: NodeJS.ProcessEnv = process.env,
): CatalogSearchConfig {
  return {
    catalogServiceUrl: loadServiceUrl(
      env.CATALOG_SERVICE_URL,
      'http://localhost:3006',
      'CATALOG_SERVICE_URL',
    ),
    searchServiceUrl: loadServiceUrl(
      env.SEARCH_SERVICE_URL,
      'http://localhost:3007',
      'SEARCH_SERVICE_URL',
    ),
  };
}

function loadServiceUrl(value: string | undefined, fallback: string, name: string): URL {
  let url: URL;
  try {
    url = new URL(value ?? fallback);
  } catch (error) {
    throw new Error(`${name} must be a valid absolute URL`, { cause: error });
  }

  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      `${name} must use HTTP(S) and cannot include credentials, a query, or a fragment`,
    );
  }

  return url;
}
