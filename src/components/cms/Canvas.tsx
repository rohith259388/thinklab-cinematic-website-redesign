"use client";
import { createContext, useContext, type ReactNode, type ComponentProps } from "react";
import Link from "next/link";
import { SplitWords } from "@/components/ui/Reveal";
import type { Content } from "@/lib/cms/schema";
import dynamic from "next/dynamic";

// Most pages have no CMS sections, so the section renderer (and the icons and FAQ code
// it brings) is a separate chunk, downloaded only where sections are rendered. It is
// still server-rendered, so the HTML is unchanged.
const SectionView = dynamic(() => import("./Sections").then((m) => m.SectionView));

export type MenuLink = { title: string; href: string };
const Context = createContext<{
  page: Content | null;
  global: Content | null;
  menu?: MenuLink[];
}>({ page: null, global: null, menu: [] });

/** Gives everything inside it the page's and the site's published CMS content. */
export function CanvasProvider({
  children,
  ...content
}: {
  children: ReactNode;
  page: Content | null;
  global: Content | null;
  menu?: MenuLink[];
}) {
  return <Context.Provider value={content}>{children}</Context.Provider>;
}

export function CmsText({
  field,
  children,
  global = false,
  split = false,
}: {
  field: string;
  children: ReactNode;
  global?: boolean;
  split?: boolean;
}) {
  const c = useContext(Context),
    d = global ? c.global : c.page;
  const value = d?.fields[field];
  return (
    <span
      data-cms-field={field}
      style={d?.styles[field]}
    >
      {value === undefined ? (
        children
      ) : split ? (
        <SplitWords text={value} />
      ) : (
        value
      )}
    </span>
  );
}
export function CmsSections({ global = false }: { global?: boolean }) {
  const c = useContext(Context);
  return (
    <>
      {(global ? c.global : c.page)?.sections.map((s) => (
        <SectionView
          key={s.id}
          section={s}
          global={global}
        />
      ))}
    </>
  );
}
export function useCanvasContent() {
  return useContext(Context);
}

export function CmsLink({
  field,
  global = false,
  href,
  ...props
}: ComponentProps<typeof Link> & { field: string; global?: boolean }) {
  const c = useContext(Context);
  const value = (global ? c.global : c.page)?.fields[field + ".href"];
  return (
    <Link
      {...props}
      href={value || href}
    />
  );
}
