// components/ui/app-shell-flat.tsx
"use client";

import { MoreHorizontalIcon, Share08Icon } from "@hugeicons/core-free-icons";
import { AppShell, BarTitle, Icon, type AppShellProps } from "@/components/ui/app-shell";

const defaultHeader = (active?: string): AppShellProps["header"] => ({
  title: <BarTitle>{active ?? "Home"}</BarTitle>,
  actions: (
    <>
      <button className="ui-as-icon-btn" type="button" aria-label="Share">
        <Icon icon={Share08Icon} size={16} />
      </button>
      <button className="ui-as-icon-btn" type="button" aria-label="More">
        <Icon icon={MoreHorizontalIcon} size={16} />
      </button>
    </>
  ),
});

export function AppShellFlat({ header, ...props }: AppShellProps) {
  return <AppShell {...props} layout="flat" header={header ?? defaultHeader(props.active)} />;
}
