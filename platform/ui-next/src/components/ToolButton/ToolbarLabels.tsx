import React, { createContext, useContext, useMemo } from 'react';

/**
 * RadSync: text labels under toolbar icons.
 *
 * `appConfig.toolbarLabels` turns them on for the main header toolbar:
 *   - `true` shows each button's own label;
 *   - an object maps button ids to shorter names, e.g. `{ WindowLevel: 'W/L' }`.
 * Buttons outside the provider (viewport corners, side panels) are unaffected.
 */
export type ToolbarLabelsConfig = boolean | Record<string, string> | undefined;

type ToolbarLabelsValue = { enabled: boolean; names: Record<string, string> };

const ToolbarLabelsContext = createContext<ToolbarLabelsValue>({ enabled: false, names: {} });

export function ToolbarLabelsProvider({
  labels,
  children,
}: {
  labels: ToolbarLabelsConfig;
  children: React.ReactNode;
}) {
  const value = useMemo(
    () => ({
      enabled: !!labels,
      names: labels && typeof labels === 'object' ? labels : {},
    }),
    [labels]
  );
  return <ToolbarLabelsContext.Provider value={value}>{children}</ToolbarLabelsContext.Provider>;
}

/** Whether labels are on where this component renders. */
export function useToolbarLabelsEnabled(): boolean {
  return useContext(ToolbarLabelsContext).enabled;
}

/** The label to show under a button, or null when labels are off. */
export function useToolbarLabel(id: string | undefined, fallback?: string): string | null {
  const { enabled, names } = useContext(ToolbarLabelsContext);
  if (!enabled) {
    return null;
  }
  return (id && names[id]) || fallback || id || null;
}

/**
 * Classes that turn a square icon button into an icon-over-label tile. Icons
 * passed in as children come at their own sizes (28px, or 12px for MPR), so
 * every direct svg is set to 24px to keep the labels on one line.
 */
export const labelledButtonClasses =
  '!h-auto w-[50px] flex-col gap-1 px-0 pt-1.5 pb-1 [&>svg]:h-6 [&>svg]:w-6 [&>svg]:shrink-0';
export const labelledIconClasses = 'h-6 w-6 shrink-0';

export function ToolbarLabel({ text }: { text: string }) {
  return (
    <span className="block w-full truncate text-center text-[11px] font-normal leading-tight tracking-tight">
      {text}
    </span>
  );
}
