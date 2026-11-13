'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { COMPANY, whatsappLink } from '@/components/cinematic/data';
import {
  CallbackIcon,
  CloseIcon,
  MailIcon,
  PhoneIcon,
  WhatsAppIcon,
} from '@/components/cinematic/icons';
import { DOCK_EVENT, DOCK_MENU_EVENT, type DockPanel } from './dock-events';
import GreenBot from './GreenBot';
import { botReact } from './bot-events';

const ChatPanel = dynamic(() => import('./ChatPanel'), { ssr: false });
const CallbackDialog = dynamic(() => import('./CallbackDialog'), { ssr: false });
const preload = () => {
  void import('./ChatPanel');
  void import('./CallbackDialog');
};

export default function ContactDock() {
  const [menu, setMenu] = useState(false);
  const [panel, setPanel] = useState<DockPanel>(null);
  const [mounted, setMounted] = useState<{ chat: boolean; callback: boolean }>({
    chat: false,
    callback: false,
  });
  const rootRef = useRef<HTMLDivElement>(null);
  const [hint, setHint] = useState(false);
  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem('mx-bot-hint') === '1';
    } catch {}
    if (seen) return;
    const t = window.setTimeout(() => setHint(true), 6000);
    const off = window.setTimeout(() => setHint(false), 14000);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(off);
    };
  }, []);
  const dismissHint = () => {
    setHint(false);
    try {
      sessionStorage.setItem('mx-bot-hint', '1');
    } catch {}
  };

  useEffect(() => {
    const onMenu = () => {
      setHint(false);
      setMenu((v) => !v);
    };
    window.addEventListener(DOCK_MENU_EVENT, onMenu);
    return () => window.removeEventListener(DOCK_MENU_EVENT, onMenu);
  }, []);

  const open = useCallback((p: DockPanel) => {
    setMenu(false);
    setHint(false);
    setPanel(p);
    if (p) setMounted((m) => ({ ...m, [p]: true }));
  }, []);

  useEffect(() => {
    const onOpen = (e: Event) => open((e as CustomEvent<DockPanel>).detail);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setMenu(false);
    };
    window.addEventListener(DOCK_EVENT, onOpen);
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener(DOCK_EVENT, onOpen);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  const items = [
    {
      key: 'callback',
      label: 'Request a call back',
      icon: CallbackIcon,
      onClick: () => open('callback'),
    },
    {
      key: 'whatsapp',
      label: 'WhatsApp us',
      icon: WhatsAppIcon,
      href: whatsappLink(),
      external: true,
    },
    {
      key: 'call',
      label: 'All contact options',
      icon: PhoneIcon,
      href: '/contact',
    },
    { key: 'email', label: 'Email sales', icon: MailIcon, href: `mailto:${COMPANY.email}` },
  ];

  return (
    <>
      <div ref={rootRef} className="mx-dock font-barlow" data-open={menu || undefined}>
        <ul id="mx-dock-menu" className="mx-dock-menu" aria-hidden={!menu}>
          {items.map(({ key, label, icon: Icon, onClick, href, external }, i) => (
            <li key={key} style={{ transitionDelay: menu ? `${i * 35}ms` : '0ms' }}>
              {href ? (
                <a
                  href={href}
                  tabIndex={menu ? 0 : -1}
                  onClick={() => setMenu(false)}
                  {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  className={`mx-dock-item ${key === 'whatsapp' ? 'is-wa' : ''}`}
                >
                  <span>{label}</span>
                  <Icon className="h-5 w-5" />
                </a>
              ) : (
                <button
                  type="button"
                  tabIndex={menu ? 0 : -1}
                  onClick={onClick}
                  className="mx-dock-item"
                >
                  <span>{label}</span>
                  <Icon className="h-5 w-5" />
                </button>
              )}
            </li>
          ))}
        </ul>

        <div className="mx-dock-row">
          <button
            type="button"
            className="mx-fab mx-fab-glass"
            aria-expanded={menu}
            aria-controls="mx-dock-menu"
            aria-label={menu ? 'Close contact options' : 'Contact options'}
            onClick={() => {
              if (!menu) botReact({ mood: 'happy', gesture: 'point', ms: 1600 });
              setMenu((v) => !v);
            }}
            onPointerEnter={preload}
          >
            {menu ? <CloseIcon className="h-5 w-5" /> : <PhoneIcon className="h-5 w-5" />}
          </button>
          <div className="mx-bot-wrap">
            {hint && panel !== 'chat' && (
              <div className="mx-bot-hint">
                <button type="button" onClick={() => open('chat')}>
                  Hi! Ask me anything
                </button>
                <button
                  type="button"
                  className="mx-bot-hint-x"
                  aria-label="Dismiss"
                  onClick={dismissHint}
                >
                  ×
                </button>
              </div>
            )}
            <button
              type="button"
              className="mx-bot-btn"
              aria-label={
                panel === 'chat'
                  ? 'Close Gus, the automated assistant'
                  : 'Open Gus, the automated assistant'
              }
              aria-expanded={panel === 'chat'}
              onClick={() => {
                dismissHint();
                open(panel === 'chat' ? null : 'chat');
              }}
              onPointerEnter={preload}
              onFocus={preload}
            >
              <span className="mx-bot-bob">
                <GreenBot active={panel === 'chat'} />
              </span>
            </button>
          </div>
        </div>
      </div>
      {mounted.chat && <ChatPanel open={panel === 'chat'} onClose={() => setPanel(null)} />}
      {mounted.callback && (
        <CallbackDialog open={panel === 'callback'} onClose={() => setPanel(null)} />
      )}
    </>
  );
}
