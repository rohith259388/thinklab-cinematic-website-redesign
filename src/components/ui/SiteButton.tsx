import type { MouseEventHandler, ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

export const SECONDARY_BUTTON_CLASS =
  'btn-drop sheen px-7 py-3.5 text-sm font-medium disabled:opacity-70';

export function primaryButtonClass(className?: string) {
  return ['hero-cta', className ?? ''].filter(Boolean).join(' ');
}

export function secondaryButtonClass(className?: string) {
  return [SECONDARY_BUTTON_CLASS, className ?? ''].filter(Boolean).join(' ');
}

/**
 * Inner DOM shared by every Primary (.hero-cta) button so callers like CmsLink
 * can render inside their own wrapper without duplicating spark/label/icon markup.
 */
export function PrimaryButtonContent({
  children,
  icon,
}: {
  children: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <>
      <span className="hero-cta-spark" aria-hidden="true" />
      <span className="hero-cta-label">{children}</span>
      <span className="hero-cta-icon" aria-hidden="true">
        {icon ?? <ArrowUpRight size={18} aria-hidden="true" />}
      </span>
    </>
  );
}

interface SiteButtonProps {
  children: ReactNode;
  href?: string;
  className?: string;
  external?: boolean;
  target?: string;
  rel?: string;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  onClick?: MouseEventHandler<HTMLAnchorElement | HTMLButtonElement>;
  icon?: ReactNode;
  'aria-label'?: string;
  'aria-expanded'?: boolean;
  'data-cms-edit'?: string;
  'data-cms-global'?: string;
  'data-cms-toggle'?: string;
}

function renderInteractiveElement(
  props: Omit<SiteButtonProps, 'children'>,
  classes: string,
  content: ReactNode,
) {
  const {
    href,
    external,
    target,
    rel,
    type = 'button',
    disabled,
    onClick,
    'aria-label': ariaLabel,
    'aria-expanded': ariaExpanded,
    'data-cms-edit': dataCmsEdit,
    'data-cms-global': dataCmsGlobal,
    'data-cms-toggle': dataCmsToggle,
  } = props;

  const cmsAttrs = {
    ...(dataCmsEdit !== undefined ? { 'data-cms-edit': dataCmsEdit } : {}),
    ...(dataCmsGlobal !== undefined ? { 'data-cms-global': dataCmsGlobal } : {}),
    ...(dataCmsToggle !== undefined ? { 'data-cms-toggle': dataCmsToggle } : {}),
  };

  if (href) {
    const isExternal = external ?? /^https?:/.test(href);
    const isNativeAnchor =
      isExternal ||
      href.startsWith('#') ||
      href.startsWith('mailto:') ||
      href.startsWith('tel:');

    if (isNativeAnchor) {
      return (
        <a
          href={href}
          className={classes}
          target={target ?? (isExternal ? '_blank' : undefined)}
          rel={rel ?? (isExternal ? 'noreferrer' : undefined)}
          onClick={onClick}
          aria-label={ariaLabel}
          {...cmsAttrs}
        >
          {content}
        </a>
      );
    }

    return (
      <Link
        href={href}
        className={classes}
        onClick={onClick}
        aria-label={ariaLabel}
        {...cmsAttrs}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={classes}
      aria-label={ariaLabel}
      aria-expanded={ariaExpanded}
      {...cmsAttrs}
    >
      {content}
    </button>
  );
}

/** Primary site button (.hero-cta pill with spark, label, and icon disc). */
export function PrimaryButton({
  children,
  className,
  icon,
  ...rest
}: SiteButtonProps) {
  return renderInteractiveElement(
    rest,
    primaryButtonClass(className),
    <PrimaryButtonContent icon={icon}>
      {children}
    </PrimaryButtonContent>,
  );
}

/** Secondary site button (.btn-drop sheen droplet pill with trailing ArrowUpRight). */
export function SecondaryButton({
  children,
  className,
  icon,
  ...rest
}: SiteButtonProps) {
  return renderInteractiveElement(
    rest,
    secondaryButtonClass(className),
    <>
      {children}
      {icon !== undefined ? icon : <ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
    </>,
  );
}
