import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { ProductContext, Verdict, UserState } from '../shared/types';
import InlinePanel from '../InlinePanel';
import inlinePanelCss from '../shared/css/inlinePanel.css?inline';

const PANEL_ID = 'worthit-inline-panel-root';
const MOUNT_ID = 'worthit-inline-panel-mount';
const STYLE_ID = 'worthit-inline-panel-styles';

let reactRoot: Root | null = null;
let dismissedThisSession = false;

function getPlan(): Promise<UserState['plan']> {
  return new Promise((resolve) => {
    try {
      chrome.storage.sync.get('worthit:user', (res) => {
        const st = res?.['worthit:user'] as UserState | undefined;
        resolve(st?.plan ?? 'free');
      });
    } catch {
      resolve('free');
    }
  });
}

function isDismissedThisSession() {
  return dismissedThisSession;
}

function dismissThisSession() {
  dismissedThisSession = true;
}

function ensureMount(): HTMLElement {
  let host = document.getElementById(PANEL_ID);
  if (!host) {
    host = document.createElement('div');
    host.id = PANEL_ID;
    document.documentElement.appendChild(host);
  }

  const shadow = host.shadowRoot ?? host.attachShadow({ mode: 'open' });

  if (!shadow.getElementById(STYLE_ID)) {
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = inlinePanelCss;
    shadow.appendChild(style);
  }

  let mount = shadow.getElementById(MOUNT_ID) as HTMLElement | null;
  if (!mount) {
    mount = document.createElement('div');
    mount.id = MOUNT_ID;
    shadow.appendChild(mount);
  }

  return mount;
}

function removePanel() {
  reactRoot?.unmount();
  reactRoot = null;
  document.getElementById(PANEL_ID)?.remove();
}

function renderPanel(ctx: ProductContext, verdict: Verdict, isPro: boolean) {
  const mount = ensureMount();
  if (!reactRoot) reactRoot = createRoot(mount);

  reactRoot.render(
    React.createElement(InlinePanel, {
      ctx,
      verdict,
      isPro,
      onDismiss: () => {
        dismissThisSession();
        removePanel();
      },
      onRefresh: () => location.reload(),
    })
  );
}

export async function renderInlinePanel(ctx: ProductContext, verdict: Verdict) {
  if (isDismissedThisSession()) return;

  const plan = await getPlan();
  renderPanel(ctx, verdict, plan === 'pro');
}
