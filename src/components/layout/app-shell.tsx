"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Info, Menu, X } from "lucide-react";
import { useAnimate } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { moduleRoutes, navigation } from "./routes";

const preferenceKey = "ssrt.sidebar.collapsed";

export function AppShell({ children }: { children: ReactNode }) {
  const [override, setOverride] = useState<boolean>();
  const [saved, setSaved] = useState(false);
  const collapsed = override ?? saved;
  const drawer = useRef<HTMLDialogElement>(null);
  const about = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const [content, animate] = useAnimate<HTMLElement>();
  const title = moduleRoutes.find(({ path }) => path === pathname)?.label ?? "Home";

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const transition = animate(content.current, { opacity: [0.9, 1] }, { duration: 0.18 });
    return () => { transition.complete(); };
  }, [pathname, animate, content]);

  useEffect(() => {
    try {
      if (localStorage.getItem(preferenceKey) === "true") {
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
    return () => desktop.removeEventListener("change", closeDrawer);
  }, []);

  function toggleSidebar() {
    setOverride(!collapsed);
    try {
      localStorage.setItem(preferenceKey, String(!collapsed));
    } catch {
      // The toggle still works for the current visit.
    }
  }

  function renderSidebar(mobile: boolean) {
    const toggleLabel = mobile ? "Close navigation" : collapsed ? "Expand sidebar" : "Collapse sidebar";
    return <>
      <div className="identity">
        <BookOpen aria-hidden="true" />
        <span className="sidebar-label">Smart Syllabus &amp;<br />Revision Tracker</span>
        <button type="button" className="icon-button sidebar-toggle" aria-label={toggleLabel} title={toggleLabel}
          aria-expanded={mobile ? undefined : !collapsed}
          onClick={mobile ? () => drawer.current?.close() : toggleSidebar}>
          {mobile ? <X /> : <Menu />}
        </button>
      </div>
      <nav aria-label="Main navigation">
        {navigation.map(({ path, label, icon: Icon }) => (
          <Link className="nav-item" href={path} key={path} aria-label={label} title={label}
            aria-current={pathname === path ? "page" : undefined}
            onClick={() => drawer.current?.close()}>
            <Icon aria-hidden="true" /><span className="sidebar-label">{label}</span>
          </Link>
        ))}
      </nav>
      <div className="sidebar-footer">
        <button className="nav-item" type="button" aria-label="About" title="About"
          onClick={() => about.current?.showModal()}>
          <Info aria-hidden="true" /><span className="sidebar-label">About</span>
        </button>
        <span className="sidebar-label lab">Nilsankar’s Lab</span>
      </div>
    </>;
  }

  return <>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <div className="app-shell" data-collapsed={collapsed}>
      <aside className="sidebar desktop-sidebar">{renderSidebar(false)}</aside>
      <div className="workspace">
        <header className="topbar">
          <button type="button" className="icon-button mobile-toggle" aria-label="Open navigation"
            aria-haspopup="dialog" aria-controls="navigation-drawer" onClick={() => drawer.current?.showModal()}>
            <Menu />
          </button>
          <span>{title}</span>
        </header>
        <main id="main-content" ref={content} tabIndex={-1} className="content">
          {children}
        </main>
      </div>
    </div>
    <dialog id="navigation-drawer" className="drawer sidebar" ref={drawer} aria-label="Navigation">
      {renderSidebar(true)}
    </dialog>
    <dialog ref={about} className="about-dialog" aria-labelledby="about-title">
      <h2 id="about-title">Smart Syllabus &amp; Revision Tracker</h2>
      <p>A local-first, privacy-focused study workspace.</p>
      <p>Designed and developed by H Nilsankar Singha</p>
      <a className="lab" href="https://nilsankar.vercel.app/">Nilsankar’s Lab</a>
      <form method="dialog"><button className="action">Close</button></form>
    </dialog>
  </>;
}
