"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, use, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Bell, BellOff, ShoppingBag, X } from "lucide-react";
import type { PulseOrder } from "@/lib/data/admin";
import { formatEGP } from "@/lib/format";
import { buttonClasses } from "@/components/ui/button";

// New-order alerts for admins: while any admin page is open it checks for orders every
// 30 seconds, shows each new one as a pop-up, plays a short sound and, when the admin isn't
// looking at the page, shows a computer notification. The Orders link shows how many
// orders wait for confirmation. (Phones get the WhatsApp alert instead: a phone browser
// can't notify from a page in the background.)

const POLL_MS = 30_000;
const POLL_HIDDEN_MS = 60_000;
/** A forgotten background tab stops checking after this long, so the database can sleep; it catches up when shown. */
const HIDDEN_LIMIT_MS = 2 * 60 * 60_000;
const MAX_POPUPS = 3;
const SETTINGS_KEY = "arzu-admin:order-alerts";
const LAST_ALERT_KEY = "arzu-admin:last-order-alert";
const PROMPT_DISMISSED_KEY = "arzu-admin:notify-prompt-dismissed";

type Settings = { sound: boolean; notify: boolean };
type Permission = NotificationPermission | "unsupported";
type Pulse = { pending: number; restockReady: number; latest: PulseOrder[] };

// ─── Small browser stores (localStorage, notification permission) ──────────────

const storeListeners = new Set<() => void>();
function subscribeStore(listener: () => void) {
  storeListeners.add(listener);
  window.addEventListener("storage", listener);
  window.addEventListener("focus", listener);
  return () => {
    storeListeners.delete(listener);
    window.removeEventListener("storage", listener);
    window.removeEventListener("focus", listener);
  };
}
const emitStore = () => storeListeners.forEach((listener) => listener());

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // private mode: settings last for this page only
  }
  emitStore();
}

function parseSettings(raw: string | null): Settings {
  try {
    return { sound: true, notify: true, ...(raw ? (JSON.parse(raw) as Partial<Settings>) : {}) };
  } catch {
    return { sound: true, notify: true };
  }
}

function getPermission(): Permission {
  if (typeof Notification === "undefined") return "unsupported";
  // Touch-only devices (phones) can't show these from a background page; that would need push.
  if (window.matchMedia("(pointer: coarse)").matches && !window.matchMedia("(any-pointer: fine)").matches) return "unsupported";
  return Notification.permission;
}

/** Several admin tabs: each shows the pop-up, but only the first to see an order plays the sound. */
function claimAlert(createdAt: string): boolean {
  const last = readStorage(LAST_ALERT_KEY);
  if (last && last >= createdAt) return false;
  writeStorage(LAST_ALERT_KEY, createdAt);
  return true;
}

// ─── Sound ─────────────────────────────────────────────────────────────────────

let audio: AudioContext | null = null;
/** Browsers allow sound only after the admin has clicked or typed on the page. */
function unlockAudio() {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
  } catch {
    audio = null;
  }
}
function playChime() {
  if (!audio || audio.state !== "running") return;
  const now = audio.currentTime;
  for (const [frequency, start] of [
    [880, 0],
    [1318.5, 0.16],
  ]) {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, now + start);
    gain.gain.exponentialRampToValueAtTime(0.25, now + start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + start + 0.6);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(now + start);
    oscillator.stop(now + start + 0.65);
  }
}

// ─── Messages ──────────────────────────────────────────────────────────────────

const pieces = (n: number) => `${n} ${n === 1 ? "piece" : "pieces"}`;
const orderLine = (order: PulseOrder) => `${order.customerName} · ${pieces(order.pieces)} · ${order.governorate}`;

function showNotification(fresh: PulseOrder[], open: (href: string) => void) {
  if (getPermission() !== "granted") return;
  const [first] = fresh;
  try {
    const notification = new Notification(fresh.length === 1 ? `New order ${first.orderNumber}` : `${fresh.length} new orders`, {
      body:
        fresh.length === 1
          ? `${orderLine(first)}\n${formatEGP(first.total)}`
          : fresh.map((order) => `${order.orderNumber} · ${formatEGP(order.total)}`).join("\n"),
      tag: "arzu-new-order",
      icon: "/apple-icon.png",
    });
    notification.onclick = () => {
      window.focus();
      open(fresh.length === 1 ? `/admin/orders/${first.id}` : "/admin/orders?status=PENDING");
      notification.close();
    };
  } catch {
    // Not available here; the pop-up and sound still work.
  }
}

const stripCount = (title: string) => title.replace(/^\(\d+\) /, "");

// ─── Provider ──────────────────────────────────────────────────────────────────

type ContextValue = {
  pending: number | null;
  /** Customers waiting for a size that is back in stock (Restock requests). */
  restockReady: number | null;
  /** Check again now, e.g. after the admin dealt with some requests. */
  recheck: () => void;
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  permission: Permission;
  requestPermission: () => Promise<void>;
};
const OrderAlertsContext = createContext<ContextValue | null>(null);

/** Alert state for the admin nav and the bell; null outside the admin layout. */
export function useOrderAlerts() {
  return use(OrderAlertsContext);
}

export function OrderAlertsProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [pending, setPending] = useState<number | null>(null);
  const [restockReady, setRestockReady] = useState<number | null>(null);
  const checkRef = useRef<(() => Promise<void>) | null>(null);
  const [popups, setPopups] = useState<PulseOrder[]>([]);
  const baseline = useRef<string | null>(null);
  const unseen = useRef(0);

  const settings = parseSettings(useSyncExternalStore(subscribeStore, () => readStorage(SETTINGS_KEY), () => null));
  const permission = useSyncExternalStore(subscribeStore, getPermission, () => "unsupported" as Permission);
  const promptDismissed = useSyncExternalStore(subscribeStore, () => readStorage(PROMPT_DISMISSED_KEY) === "1", () => true);

  const updateSettings = (patch: Partial<Settings>) =>
    writeStorage(SETTINGS_KEY, JSON.stringify({ ...parseSettings(readStorage(SETTINGS_KEY)), ...patch }));
  const requestPermission = async () => {
    if (typeof Notification === "undefined") return;
    await Notification.requestPermission();
    emitStore();
  };

  useEffect(() => {
    window.addEventListener("pointerdown", unlockAudio);
    window.addEventListener("keydown", unlockAudio);
    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
    };
  }, []);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let hiddenSince = document.visibilityState === "hidden" ? Date.now() : null;

    const announce = (fresh: PulseOrder[]) => {
      setPopups((current) => [...fresh, ...current.filter((p) => !fresh.some((f) => f.id === p.id))].slice(0, MAX_POPUPS));
      const away = document.visibilityState === "hidden" || !document.hasFocus();
      if (away) {
        unseen.current += fresh.length;
        document.title = `(${unseen.current}) ${stripCount(document.title)}`;
      }
      if (claimAlert(fresh[0].createdAt)) {
        const current = parseSettings(readStorage(SETTINGS_KEY));
        if (current.sound) playChime();
        if (current.notify && away) showNotification(fresh, (href) => router.push(href));
      }
      // Lists that show orders get the new one straight away.
      if (["/admin", "/admin/orders"].includes(window.location.pathname)) router.refresh();
    };

    const check = async () => {
      if (stopped) return;
      try {
        const response = await fetch("/api/admin/new-orders", { cache: "no-store" });
        if (response.status === 401) {
          stopped = true; // signed out, or not an admin
          return;
        }
        if (!response.ok) return;
        const pulse = (await response.json()) as Pulse;
        if (stopped) return;
        setPending(pulse.pending);
        setRestockReady(pulse.restockReady);
        // First check on this page: remember the newest order, don't alert for old ones.
        if (baseline.current === null) {
          baseline.current = pulse.latest[0]?.createdAt ?? "";
          return;
        }
        const fresh = pulse.latest.filter((order) => order.createdAt > baseline.current!);
        if (fresh.length) {
          baseline.current = fresh[0].createdAt;
          announce(fresh);
        }
      } catch {
        // Offline or a deploy in progress: try again next time.
      }
    };

    const schedule = () => {
      clearTimeout(timer);
      if (stopped) return;
      const hidden = document.visibilityState === "hidden";
      if (hidden && hiddenSince !== null && Date.now() - hiddenSince > HIDDEN_LIMIT_MS) return; // resumes when shown
      timer = setTimeout(() => void check().then(schedule), hidden ? POLL_HIDDEN_MS : POLL_MS);
    };

    const onBack = () => {
      unseen.current = 0;
      document.title = stripCount(document.title);
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenSince = Date.now();
        return;
      }
      hiddenSince = null;
      onBack();
      void check().then(schedule);
    };

    checkRef.current = check;
    void check().then(schedule);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onBack);
    return () => {
      stopped = true;
      checkRef.current = null;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onBack);
    };
  }, [router]);

  const dismiss = (id: string) => setPopups((current) => current.filter((p) => p.id !== id));
  const showPrompt = permission === "default" && settings.notify && !promptDismissed && pending !== null;

  return (
    <OrderAlertsContext
      value={{ pending, restockReady, recheck: () => void checkRef.current?.(), settings, updateSettings, permission, requestPermission }}
    >
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2 sm:inset-x-auto sm:end-6 sm:bottom-6" aria-live="polite">
        {popups.map((order) => (
          <div key={order.id} className="pointer-events-auto w-full rounded-2xl border border-line bg-surface p-4 shadow-xl sm:w-88" role="status">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
                <ShoppingBag className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">New order {order.orderNumber}</p>
                <p className="truncate text-sm text-muted">{orderLine(order)}</p>
                <p className="text-sm font-medium">{formatEGP(order.total)}</p>
              </div>
              <button
                type="button"
                onClick={() => dismiss(order.id)}
                aria-label={`Dismiss ${order.orderNumber}`}
                className="rounded-md p-1 text-muted hover:bg-sand hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <Link href={`/admin/orders/${order.id}`} onClick={() => dismiss(order.id)} className={buttonClasses("primary", "sm", "mt-3 w-full")}>
              Open order
            </Link>
          </div>
        ))}
        {showPrompt && (
          <div className="pointer-events-auto w-full rounded-2xl border border-line bg-surface p-4 shadow-xl sm:w-88" role="dialog" aria-label="Order notifications">
            <p className="text-sm font-semibold">Get notified about new orders?</p>
            <p className="mt-1 text-sm text-muted">A notification appears on this computer when an order comes in while you&apos;re in another tab or app.</p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => void requestPermission()} className={buttonClasses("primary", "sm")}>
                Turn on
              </button>
              <button type="button" onClick={() => writeStorage(PROMPT_DISMISSED_KEY, "1")} className={buttonClasses("ghost", "sm")}>
                Not now
              </button>
            </div>
          </div>
        )}
      </div>
    </OrderAlertsContext>
  );
}

// ─── Bell (settings) ───────────────────────────────────────────────────────────

export function OrderAlertsControl() {
  const alerts = useOrderAlerts();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  if (!alerts) return null;
  const { settings, updateSettings, permission, requestPermission, pending } = alerts;
  const notifying = settings.notify && permission === "granted";
  const on = settings.sound || notifying;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="New-order alerts"
        title={on ? "New-order alerts are on" : "New-order alerts are off"}
        className="rounded-lg p-2 text-muted hover:bg-sand hover:text-ink"
      >
        {on ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
      </button>
      {open && (
        <div className="absolute end-0 top-full z-50 mt-2 w-72 rounded-2xl border border-line bg-surface p-4 text-sm shadow-xl lg:start-0 lg:end-auto">
          <p className="font-semibold">New-order alerts</p>
          <p className="mt-1 text-xs text-muted">
            While an admin page is open, new orders pop up within 30 seconds.
            {pending !== null && ` ${pending} ${pending === 1 ? "order is" : "orders are"} waiting for confirmation.`}
          </p>
          <label className="mt-3 flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.sound}
              onChange={(e) => updateSettings({ sound: e.target.checked })}
              className="h-4 w-4 accent-ink"
            />
            Play a sound
          </label>
          <label className="mt-2 flex items-center gap-2">
            <input
              type="checkbox"
              checked={notifying}
              disabled={permission === "unsupported" || permission === "denied"}
              onChange={async (e) => {
                const wanted = e.target.checked;
                if (wanted && permission === "default") await requestPermission();
                updateSettings({ notify: wanted });
              }}
              className="h-4 w-4 accent-ink"
            />
            Notify me when I&apos;m in another tab
          </label>
          {permission === "denied" && (
            <p className="mt-1 text-xs text-danger">Notifications are blocked for this site. Allow them in the browser&apos;s site settings.</p>
          )}
          {permission === "unsupported" && (
            <p className="mt-1 text-xs text-muted">Not available on this device. On phones, the WhatsApp alert tells you about new orders.</p>
          )}
        </div>
      )}
    </div>
  );
}

/** Re-checks the counts in the menu whenever `token` changes (render it on pages whose actions change them). */
export function RecheckAlerts({ token }: { token: string }) {
  const recheck = useOrderAlerts()?.recheck;
  useEffect(() => {
    recheck?.();
    // Only when the page's data changed, not when the function identity does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);
  return null;
}
