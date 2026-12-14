// SPDX-License-Identifier: EUPL-1.2
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useActiveSession } from './ActiveSessionContext';
import { useAppConfigContext } from './AppConfigContext';

interface MunicipalityChoice {
  id: string;
  name: string;
}
interface MunicipalContext {
  municipalities: MunicipalityChoice[];
  selected: string | null;
  policyScope: string | null;
  select: (id: string) => void;
}

const MunicipalContext = createContext<MunicipalContext>({
  municipalities: [], selected: null, policyScope: null, select: () => undefined,
});

export function useMunicipalContext() {
  return useContext(MunicipalContext);
}

export function MunicipalContextProvider({ children }: { readonly children: ReactNode }) {
  const { config } = useAppConfigContext();
  const { user } = useActiveSession();
  const location = useLocation();
  const navigate = useNavigate();
  const [lookup, setLookup] = useState<{ subject: string; municipalities: MunicipalityChoice[] }>();
  const [lastSelection, setLastSelection] = useState<{ subject: string; id: string }>();
  const [supported, setSupported] = useState(false);
  const subject = user?.sub ?? '';
  const api = config?.apiBaseUrl;

  useEffect(() => {
    if (!api) return;
    const controller = new AbortController();
    const update = async () => {
      try {
        const response = await fetch(`${api.replace(/\/$/, '')}/municipal-context`, {
          signal: controller.signal, credentials: 'include', cache: 'no-store',
        });
        if (!response.ok) return;
        const { municipalities } = await response.json() as { municipalities?: MunicipalityChoice[] };
        if (controller.signal.aborted || !Array.isArray(municipalities)) return;
        setSupported(true);
        setLookup({ subject, municipalities });
      } catch {
        // The API can be restarting during local deployment.
      }
    };
    void update();
    const timer = subject ? window.setInterval(update, 30_000) : undefined;
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [api, subject]);

  const municipalities = useMemo(() => lookup?.subject === subject ? lookup.municipalities : [], [lookup, subject]);
  const fromUrl = new URLSearchParams(location.search).get('municipality');
  const requested = fromUrl ?? (lastSelection?.subject === subject ? lastSelection.id : null);
  const selected = municipalities.some(({ id }) => id === requested) ? requested : null;

  const select = useCallback((id: string) => {
    if (id && !municipalities.some((municipality) => municipality.id === id)) return;
    setLastSelection({ subject, id });
    const search = new URLSearchParams(location.search);
    if (id) search.set('municipality', id);
    else search.delete('municipality');
    navigate({ search: search.toString() }, { replace: true });
  }, [subject, municipalities, location.search, navigate]);

  const policyScope = supported ? selected : fromUrl;
  const value = useMemo(() => ({ municipalities, selected, policyScope, select }), [municipalities, selected, policyScope, select]);
  return <MunicipalContext.Provider value={value}>{children}</MunicipalContext.Provider>;
}
