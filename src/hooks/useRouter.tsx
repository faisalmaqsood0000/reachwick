import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface RouterContextValue {
  pathname: string;
  search: string;
  navigate: (to: string) => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

function parseLocation(input: string): { pathname: string; search: string; hash: string } {
  try {
    const url = new URL(input, window.location.origin);
    return {
      pathname: url.pathname || '/',
      search: url.search || '',
      hash: url.hash || '',
    };
  } catch {
    const [withoutHash, hashPart] = input.split('#');
    const [pathPart, queryPart] = withoutHash.split('?');
    return {
      pathname: pathPart || '/',
      search: queryPart ? `?${queryPart}` : '',
      hash: hashPart ? `#${hashPart}` : '',
    };
  }
}

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [locationState, setLocationState] = useState<{ pathname: string; search: string }>(() => ({
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
  }));

  useEffect(() => {
    const onPopState = () => {
      setLocationState({
        pathname: window.location.pathname || '/',
        search: window.location.search || '',
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    const normalized = to.startsWith('/') ? to : `/${to}`;
    const parsed = parseLocation(normalized);
    const currentFull = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    const nextFull = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    if (nextFull !== currentFull) {
      window.history.pushState({}, '', nextFull);
      setLocationState({ pathname: parsed.pathname, search: parsed.search });
    }
    if (parsed.hash) {
      const targetId = decodeURIComponent(parsed.hash.slice(1));
      window.requestAnimationFrame(() => {
        window.setTimeout(() => {
          const el = document.getElementById(targetId);
          if (el) {
            const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
          } else {
            window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
          }
        }, 60);
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  return (
    <RouterContext.Provider
      value={{
        pathname: locationState.pathname,
        search: locationState.search,
        navigate,
      }}
    >
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter must be used inside RouterProvider');
  }
  return ctx;
}

interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  to: string;
  children: React.ReactNode;
}

export function Link({ to, onClick, children, ...rest }: LinkProps) {
  const { navigate } = useRouter();
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }
    e.preventDefault();
    onClick?.(e);
    navigate(to);
  };

  return (
    <a href={to} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
