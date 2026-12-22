"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Info, X, createLucideIcon } from "lucide-react";
import { animate as animateValue, motion, useAnimate, useMotionValue, useReducedMotion, useTransform, type Transition } from "motion/react";
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { moduleRoutes, navigation } from "./routes";
import { sidebarPreferenceKey } from "@/lib/sidebar-preference";

const Menu = createLucideIcon("StudyMenu", [
  ["path", { d: "M3 6h18 M3 12h13 M3 18h8", key: "strokes" }],
]);
const labelVariants = {
  expanded: { opacity: 1 },
  collapsed: { opacity: 0 },
};

const aboutTransition = { duration: 0.8, ease: "easeInOut" as const };

function prefersReducedMotion() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function useActivePath() {
  const pathname = usePathname();
  return pathname.startsWith("/subjects/") ? "/subjects" : pathname;
}

interface NavigationProps {
  onNavigate: () => void;
  transition: Transition;
}

function NavigationLinks({ activePath, onNavigate, transition }: NavigationProps & { activePath?: string }) {
  return (
    <nav aria-label="Main navigation">
      {navigation.map(({ path, label, icon: Icon }) => (
        <Link className="nav-item" href={path} key={path} aria-label={label} title={label}
          aria-current={activePath === path ? "page" : undefined} onClick={onNavigate}>
          <Icon aria-hidden="true" />
          <motion.span className="sidebar-label" variants={labelVariants} transition={transition}>{label}</motion.span>
        </Link>
      ))}
    </nav>
  );
}

function RouteLinks(props: NavigationProps) {
  return <NavigationLinks {...props} activePath={useActivePath()} />;
}

function RouteTitle() {
  const activePath = useActivePath();
  return <span>{moduleRoutes.find(({ path }) => path === activePath)?.label ?? "Home"}</span>;
}

function RouteTransition({ play }: { play: () => void | (() => void) }) {
  const pathname = usePathname();
  const previous = useRef(pathname);
  useLayoutEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    if (pathname !== "/") return play();
  }, [pathname, play]);
  return null;
}

export function AppShell({ children, version }: { children: ReactNode; version: string }) {
  const [override, setOverride] = useState<boolean>();
  const [saved, setSaved] = useState(false);
  const collapsed = override ?? saved;
  const reducedMotion = useReducedMotion();
  const sidebarTransition = {
    duration: override === undefined || reducedMotion ? 0 : 0.4,
    ease: "easeInOut" as const,
  };
  const drawer = useRef<HTMLDialogElement>(null);
  const [content, animate] = useAnimate<HTMLElement>();
  const about = useRef<HTMLDialogElement>(null);
  const aboutProgress = useMotionValue(0);
  const aboutY = useTransform(aboutProgress, [0, 1], [18, 0]);
  const aboutShade = useTransform(aboutProgress, [0, 1], [0, 0.43]);
  const closingAbout = useRef(false);
  const aboutTrigger = useRef<HTMLButtonElement | null>(null);

  const playRouteTransition = useCallback(() => {
    if (prefersReducedMotion()) return;
    const transition = animate(content.current, { x: [-12, 0], opacity: [0.78, 1] }, { duration: 0.3, ease: "easeOut" });
    return () => { transition.complete(); };
  }, [animate, content]);

  function openAbout(trigger: HTMLButtonElement) {
    const dialog = about.current;
    if (!dialog || dialog.open) return;
    aboutTrigger.current = trigger;
    const reduce = prefersReducedMotion();
    aboutProgress.jump(reduce ? 1 : 0);
    dialog.showModal();
    if (!reduce) animateValue(aboutProgress, 1, aboutTransition);
    dialog.querySelector("h2")?.focus({ preventScroll: true });
  }

  async function closeAbout() {
    const dialog = about.current;
    if (!dialog?.open || closingAbout.current) return;
    closingAbout.current = true;
    try {
      if (!prefersReducedMotion()) {
        await animateValue(aboutProgress, 0, aboutTransition);
      }
    } finally {
      dialog.close();
      aboutTrigger.current?.focus({ preventScroll: true });
      closingAbout.current = false;
    }
  }

  useEffect(() => {
    try {
      if (localStorage.getItem(sidebarPreferenceKey) === "true") {
        queueMicrotask(() => setSaved(true));
      }
    } catch {
      // Storage can be disabled by the browser.
    }
    const desktop = matchMedia("(min-width: 768px)");
    const closeDrawer = () => {
      if (desktop.matches) drawer.current?.close();
    };
    desktop.addEventListener("change", closeDrawer);
    const resetSidebar = (event: StorageEvent) => {
      if (event.key !== sidebarPreferenceKey || event.newValue !== null) return;
      setSaved(false);
      setOverride(undefined);
    };
    window.addEventListener("storage", resetSidebar);
    return () => {
      desktop.removeEventListener("change", closeDrawer);
      window.removeEventListener("storage", resetSidebar);
    };
  }, []);

  function toggleSidebar() {
    setOverride(!collapsed);
    try {
      localStorage.setItem(sidebarPreferenceKey, String(!collapsed));
    } catch {
      // The toggle still works for the current visit.
    }
  }

  function renderSidebar(mobile: boolean) {
    const toggleLabel = mobile ? "Close navigation" : collapsed ? "Expand sidebar" : "Collapse sidebar";
    const navigationProps = { onNavigate: () => drawer.current?.close(), transition: sidebarTransition };
    return <>
      <div className="identity">
        <motion.div className="identity-logo" initial={false}
          animate={mobile ? undefined : { y: collapsed ? -23 : 0 }} transition={sidebarTransition}>
          <BookOpen aria-hidden="true" />
        </motion.div>
        <motion.span className="sidebar-label" variants={labelVariants} transition={sidebarTransition}>
          Smart Syllabus &amp;<br />Revision Tracker
        </motion.span>
        <motion.button type="button" className="icon-button sidebar-toggle" aria-label={toggleLabel} title={toggleLabel}
          initial={false} animate={mobile ? undefined : { x: collapsed ? 0 : 186, y: collapsed ? 22 : 0 }}
          transition={sidebarTransition}
          aria-expanded={mobile ? undefined : !collapsed}
          onClick={mobile ? () => drawer.current?.close() : toggleSidebar}>
          {mobile ? <X /> : <Menu />}
        </motion.button>
      </div>
      <Suspense fallback={<NavigationLinks {...navigationProps} />}>
        <RouteLinks {...navigationProps} />
      </Suspense>
      <div className="sidebar-footer">
        <button className="nav-item" type="button" aria-label="About" title="About" aria-haspopup="dialog"
          onClick={(event) => openAbout(event.currentTarget)}>
          <Info aria-hidden="true" />
          <motion.span className="sidebar-label" variants={labelVariants} transition={sidebarTransition}>About</motion.span>
        </button>
        <motion.span className="sidebar-label lab" variants={labelVariants} transition={sidebarTransition}>
          Nilsankar’s Lab
        </motion.span>
      </div>
    </>;
  }

  return <>
    <a className="skip-link" href="#main-content" tabIndex={0}
      onClick={() => content.current?.focus()}>Skip to content</a>
    <div className="app-shell">
      <motion.aside className="sidebar desktop-sidebar" aria-label="Application sidebar" initial={false}
        animate={collapsed ? "collapsed" : "expanded"}
        variants={{ expanded: { width: "17rem" }, collapsed: { width: "5rem" } }}
        transition={sidebarTransition}>
        {renderSidebar(false)}
      </motion.aside>
      <div className="workspace">
        <header className="topbar">
          <button type="button" className="icon-button mobile-toggle" aria-label="Open navigation"
            aria-haspopup="dialog" aria-controls="navigation-drawer" onClick={() => drawer.current?.showModal()}>
            <Menu />
          </button>
          <Suspense fallback={null}><RouteTitle /></Suspense>
        </header>
        <main id="main-content" ref={content} tabIndex={-1} className="content">
          {children}
          <Suspense fallback={null}><RouteTransition play={playRouteTransition} /></Suspense>
        </main>
      </div>
    </div>
    <dialog id="navigation-drawer" className="drawer sidebar" ref={drawer} aria-label="Navigation">
      {renderSidebar(true)}
    </dialog>
    <motion.dialog ref={about} className="about-dialog project-about" aria-labelledby="about-title" aria-describedby="about-description"
      style={{ y: aboutY, opacity: aboutProgress, ...{ "--about-shade": aboutShade } }}
      onCancel={(event) => { event.preventDefault(); void closeAbout(); }}>
      <div className="text-center">
        <BookOpen aria-hidden="true" className="mx-auto mb-4 size-6 text-accent" />
        <h2 id="about-title" tabIndex={-1}>Smart Syllabus &amp; Revision Tracker</h2>
        <p className="text-sm text-muted-copy">Version {version}</p>
        <p id="about-description">Organize study materials, practise concepts and plan revisions at your own pace.</p>
      </div>
      <div className="mt-5 border-t border-line text-left">
        <p className="font-medium">Designed and Developed by H Nilsankar Singha</p>
        <p className="lab text-xl">Nilsankar’s Lab</p>
        <p className="text-muted-copy">Explore. Experiment. Discover.</p>
        <a className="lab wrap-anywhere" href="https://nilsankar.vercel.app/" target="_blank" rel="noopener noreferrer">https://nilsankar.vercel.app/</a>
      </div>
      <p className="text-sm text-muted-copy">Local-first and privacy-focused. © 2026</p>
      <form method="dialog" className="flex justify-end" onSubmit={(event) => { event.preventDefault(); void closeAbout(); }}>
        <button className="action">Close</button>
      </form>
    </motion.dialog>
  </>;
}
