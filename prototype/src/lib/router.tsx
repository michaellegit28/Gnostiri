import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type ReactNode,
} from "react";
import { announce } from "./a11y";

/* ── Hash routing ───────────────────────────────────────────────────────────
   The prototype is a static bundle that must run from any path, so routes live
   in the URL hash. In the production app the same route table maps one-to-one
   onto Next.js routes (see IMPLEMENTATION_NOTES.md).                           */

export type Route = {
  /** Normalised path without the query, e.g. "/university/course/phy-204". */
  path: string;
  segments: string[];
  query: URLSearchParams;
};

function read(): Route {
  const raw = window.location.hash.replace(/^#/, "") || "/";
  const [p, q = ""] = raw.split("?");
  const path = p.startsWith("/") ? p : `/${p}`;
  return {
    path: path.length > 1 ? path.replace(/\/+$/, "") : "/",
    segments: path.split("/").filter(Boolean),
    query: new URLSearchParams(q),
  };
}

type RouterValue = {
  route: Route;
  navigate: (to: string, opts?: { replace?: boolean }) => void;
};

const RouterContext = createContext<RouterValue | null>(null);

export function RouterProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>(read);
  const first = useRef(true);

  useEffect(() => {
    const onHash = () => setRoute(read());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // Every path change starts the reader at the top of the reading region, with
  // focus there, so keyboard and screen-reader users continue from the new page's
  // first heading rather than from wherever the last page left them.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const main = document.getElementById("main");
    if (main) {
      main.scrollTop = 0;
      main.focus({ preventScroll: true });
    }
  }, [route.path]);

  const navigate = useCallback((to: string, opts?: { replace?: boolean }) => {
    const url = `#${to.startsWith("/") ? to : `/${to}`}`;
    if (opts?.replace) {
      window.history.replaceState(null, "", url);
      setRoute(read());
    } else if (window.location.hash !== url) {
      window.location.hash = url;
    }
  }, []);

  const value = useMemo(() => ({ route, navigate }), [route, navigate]);
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

function useRouter(): RouterValue {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error("useRoute must be used inside <RouterProvider>");
  return ctx;
}

export const useRoute = (): Route => useRouter().route;
export const useNavigate = () => useRouter().navigate;

export type Params = Record<string, string>;
const ParamsContext = createContext<Params>({});
export const ParamsProvider = ParamsContext.Provider;
export function useParams<T extends Params = Params>(): T {
  return useContext(ParamsContext) as T;
}

/** Match "/university/course/:code/lesson/:id" against a path's segments. */
export function match(pattern: string, segments: string[]): Params | null {
  const parts = pattern.split("/").filter(Boolean);
  if (parts.length !== segments.length) return null;
  const params: Params = {};
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].startsWith(":")) params[parts[i].slice(1)] = decodeURIComponent(segments[i]);
    else if (parts[i] !== segments[i]) return null;
  }
  return params;
}

/**
 * A real anchor: middle-click, ⌘-click and "open in new tab" all work, and the
 * href is a real URL. Inside the app it is an ordinary hash navigation.
 */
export function Link({
  to,
  children,
  ...rest
}: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a href={`#${to}`} {...rest}>
      {children}
    </a>
  );
}

/** Sets the document title; announces the new page when it changes after load. */
export function usePageTitle(title: string) {
  const last = useRef<string | null>(null);
  useEffect(() => {
    document.title = `${title} · Gnostiri`;
    if (last.current !== null && last.current !== title) announce(title);
    last.current = title;
  }, [title]);
}
