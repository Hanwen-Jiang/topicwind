import type { ResolvedSeoMeta } from "../shared/seo";

function upsertMeta(attrName: "name" | "property", attrValue: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertLink(rel: string, href: string, hreflang?: string): void {
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]`;
  let el = document.head.querySelector<HTMLLinkElement>(selector);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    if (hreflang) el.setAttribute("hreflang", hreflang);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

export function applyDocumentSeoMeta(meta: ResolvedSeoMeta): void {
  if (typeof document === "undefined") return;

  document.documentElement.lang = meta.htmlLang;
  document.title = meta.title;

  upsertMeta("name", "application-name", meta.ogSiteName);
  upsertMeta("name", "description", meta.description);
  upsertMeta("name", "keywords", meta.keywords);
  upsertMeta("name", "robots", meta.robots);
  upsertMeta("name", "googlebot", meta.robots);
  upsertMeta("name", "bingbot", meta.robots);

  upsertLink("canonical", meta.canonicalUrl);
  upsertLink("alternate", meta.zhAlternateUrl, "zh-CN");
  upsertLink("alternate", meta.enAlternateUrl, "en");
  upsertLink("alternate", meta.xDefaultUrl, "x-default");

  upsertMeta("property", "og:type", meta.ogType);
  upsertMeta("property", "og:site_name", meta.ogSiteName);
  upsertMeta("property", "og:title", meta.title);
  upsertMeta("property", "og:description", meta.ogDescription);
  upsertMeta("property", "og:url", meta.canonicalUrl);
  upsertMeta("property", "og:locale", meta.ogLocale);
  upsertMeta("property", "og:locale:alternate", meta.ogLocaleAlternate);
  upsertMeta("property", "og:image", meta.ogImage);
  upsertMeta("property", "og:image:alt", meta.ogImageAlt);

  upsertMeta("name", "twitter:card", "summary_large_image");
  upsertMeta("name", "twitter:title", meta.title);
  upsertMeta("name", "twitter:description", meta.ogDescription);
  upsertMeta("name", "twitter:image", meta.ogImage);
  upsertMeta("name", "twitter:image:alt", meta.ogImageAlt);

  let scriptEl = document.getElementById("topicwind-jsonld") as HTMLScriptElement | null;
  if (!scriptEl) {
    scriptEl = document.createElement("script");
    scriptEl.id = "topicwind-jsonld";
    scriptEl.type = "application/ld+json";
    document.head.appendChild(scriptEl);
  }
  scriptEl.textContent = meta.jsonLdSafe;
}
