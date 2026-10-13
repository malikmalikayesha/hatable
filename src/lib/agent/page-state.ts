import "server-only";
import type { Page } from "playwright-core";

export type PageElement = {
  id: number;
  tag: string;
  type: string;
  role: string;
  text: string;
  href: string;
  inForm: boolean;
  autocomplete: string;
  name: string;
  disabled: boolean;
};

export type PageState = {
  url: string;
  title: string;
  shot: Buffer;
  elements: PageElement[];
  captcha: boolean;
  scroll: { y: number; max: number };
};

/**
 * Tags every visible interactive element in the viewport with data-hatable-id and
 * returns them. The model acts by id, which is far more reliable than pixel clicks.
 */
function collectInPage() {
  const visible = (el: Element) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return (
      r.width > 2 && r.height > 2 && s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0.05 &&
      r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth
    );
  };
  document.querySelectorAll("[data-hatable-id]").forEach((e) => e.removeAttribute("data-hatable-id"));
  const selector =
    "a[href], button, input:not([type=hidden]), textarea, select, summary, [role=button], [role=link], [role=tab], [role=menuitem], [role=checkbox], [role=switch], [contenteditable=true]";
  const els = Array.from(document.querySelectorAll(selector)).filter(visible).slice(0, 90);
  const elements = els.map((el, i) => {
    el.setAttribute("data-hatable-id", String(i + 1));
    const h = el as HTMLElement & { disabled?: boolean; value?: string };
    const firstLine = (h.innerText || "").split("\n").map((l) => l.trim()).find(Boolean) ?? "";
    const text = (
      el.getAttribute("aria-label") ||
      firstLine ||
      el.getAttribute("placeholder") ||
      (el.tagName === "INPUT" ? "" : h.value) ||
      el.getAttribute("title") ||
      el.getAttribute("name") ||
      ""
    )
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 80);
    return {
      id: i + 1,
      tag: el.tagName.toLowerCase(),
      type: el.getAttribute("type") ?? "",
      role: el.getAttribute("role") ?? "",
      text,
      href: el.tagName === "A" ? (el.getAttribute("href") ?? "") : "",
      inForm: Boolean(el.closest("form")),
      autocomplete: el.getAttribute("autocomplete") ?? "",
      name: `${el.getAttribute("name") ?? ""} ${el.id}`.trim(),
      disabled: Boolean(h.disabled),
    };
  });
  const captcha = Boolean(
    document.querySelector(
      'iframe[src*="recaptcha"], iframe[src*="hcaptcha"], iframe[src*="challenges.cloudflare.com"], .g-recaptcha, .h-captcha, .cf-turnstile',
    ),
  );
  return {
    elements,
    captcha,
    scroll: { y: Math.round(scrollY), max: Math.max(0, document.documentElement.scrollHeight - innerHeight) },
  };
}

export async function readPage(page: Page): Promise<PageState> {
  await page.waitForLoadState("domcontentloaded", { timeout: 10_000 }).catch(() => {});
  const { elements, captcha, scroll } = await page.evaluate(collectInPage).catch(() => ({
    elements: [] as PageElement[],
    captcha: false,
    scroll: { y: 0, max: 0 },
  }));
  const shot = await page.screenshot({ type: "jpeg", quality: 70, fullPage: false });
  return { url: page.url(), title: await page.title().catch(() => ""), shot, elements, captcha, scroll };
}

/** What the model sees after each action, alongside the screenshot. */
export function describeState(state: PageState): string {
  const lines = state.elements.map((e) => {
    const kind = e.tag === "a" ? "link" : e.tag === "input" ? `input[${e.type || "text"}]` : e.role || e.tag;
    const extra = [e.href && `→ ${e.href.slice(0, 60)}`, e.disabled && "(disabled)"].filter(Boolean).join(" ");
    return `[${e.id}] ${kind} “${e.text}”${extra ? ` ${extra}` : ""}`;
  });
  const below = state.scroll.max - state.scroll.y;
  return [
    `URL: ${state.url}`,
    `Title: ${state.title || "(none)"}`,
    `Scroll: ${state.scroll.y}px of ${state.scroll.max}px${below > 40 ? " (more below)" : " (bottom)"}`,
    state.captcha ? "⚠ A CAPTCHA is on this page. Do not attempt it." : "",
    `Interactive elements in view:\n${lines.join("\n") || "(none)"}`,
  ]
    .filter(Boolean)
    .join("\n");
}
