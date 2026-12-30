import {
  CITY_INDEX,
  COUNTRIES,
  GENERIC_TLDS,
  NAME_INDEX,
  PHONE_INDEX,
  countryByCode,
  tldOf,
} from "./countries";
import type { CountryHit, DetectionResult } from "./types";

export interface PageSignals {
  url: string;
  htmlLang: string;
  footerText: string;
  contactText: string;
  jsonLdCountries: string[];
  phones: string[];
  currencies: string[];
  addressLikeFooter: boolean;
  addressLikeContact: boolean;
}

const FORM_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT", "OPTION", "BUTTON"]);

function isHiddenFromDetection(el: Element): boolean {
  if (FORM_TAGS.has(el.tagName)) return true;
  if (el instanceof HTMLElement && el.isContentEditable) return true;
  const tag = el.tagName;
  if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT" || tag === "SVG") return true;
  return false;
}

/** Visible text, skipping form fields so typed private data is never read. */
export function textWithoutForms(root: ParentNode): string {
  const chunks: string[] = [];
  const walk = (node: Node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as Element;
      if (isHiddenFromDetection(el)) return;
      if (el.tagName === "BR") chunks.push("\n");
    }
    if (node.nodeType === Node.TEXT_NODE) {
      const value = node.textContent?.replace(/\s+/g, " ").trim();
      if (value) chunks.push(value);
      return;
    }
    for (const child of Array.from(node.childNodes)) walk(child);
  };
  walk(root as Node);
  return chunks.join(" ").replace(/\s+/g, " ").trim();
}

function footerRoots(doc: Document): Element[] {
  const found: Element[] = [];
  const selectors = [
    "footer",
    "[role='contentinfo']",
    "#footer",
    "#Footer",
    ".footer",
    ".site-footer",
    ".page-footer",
    "#colophon",
    ".rodape",
    "#rodape",
    ".rodapé",
  ];
  for (const sel of selectors) {
    try {
      doc.querySelectorAll(sel).forEach((el) => found.push(el));
    } catch {
      /* invalid selector in older engines */
    }
  }
  return found;
}

function looksLikeAddress(text: string): boolean {
  const t = text.toLowerCase();
  return (
    /\b(address|endereço|endereco|street|st\.|avenue|av\.|avenida|rua|road|rd\.|cep|zip|postal|p\.?o\.?\s*box|suite|floor|andar)\b/i.test(
      t,
    ) ||
    /\b\d{4,6}(-\d{3,4})?\b/.test(t) ||
    CITY_INDEX.some((c) => t.includes(c.needle))
  );
}

function extractPhones(text: string): string[] {
  const out: string[] = [];
  const re = /(?:\+|00)\s*(\d{1,3})(?:[\s().-]*\d){6,12}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) out.push(m[1]);
  return out;
}

function extractCurrencies(text: string): string[] {
  const found = new Set<string>();
  const upper = text.toUpperCase();
  for (const c of COUNTRIES) {
    for (const code of c.currencies) {
      if (new RegExp(`\\b${code}\\b`).test(upper)) found.add(code);
    }
    for (const sym of c.currencySymbols) {
      if (sym && text.includes(sym)) found.add(sym);
    }
  }
  if (/\bR\$\s*\d/.test(text)) found.add("R$");
  return [...found];
}

function jsonLdCountries(doc: Document): string[] {
  const codes: string[] = [];
  const scripts = doc.querySelectorAll('script[type="application/ld+json"]');
  scripts.forEach((script) => {
    const raw = script.textContent?.trim();
    if (!raw) return;
    try {
      collectJsonLd(JSON.parse(raw), codes);
    } catch {
      /* ignore broken JSON-LD */
    }
  });
  return codes;
}

function collectJsonLd(node: unknown, codes: string[]): void {
  if (!node) return;
  if (Array.isArray(node)) {
    node.forEach((item) => collectJsonLd(item, codes));
    return;
  }
  if (typeof node !== "object") return;
  const obj = node as Record<string, unknown>;
  const country = obj.addressCountry ?? obj.addresscountry;
  if (typeof country === "string") {
    const resolved = resolveCountryToken(country);
    if (resolved) codes.push(resolved);
  } else if (country && typeof country === "object") {
    const name = (country as Record<string, unknown>).name;
    if (typeof name === "string") {
      const resolved = resolveCountryToken(name);
      if (resolved) codes.push(resolved);
    }
  }
  if (typeof obj.address === "string") {
    for (const hit of countriesInText(obj.address)) codes.push(hit);
  } else if (obj.address) {
    collectJsonLd(obj.address, codes);
  }
  for (const value of Object.values(obj)) {
    if (value && typeof value === "object") collectJsonLd(value, codes);
  }
}

export function resolveCountryToken(token: string): string | null {
  const t = token.trim().toLowerCase();
  if (!t) return null;
  if (/^[a-z]{2}$/.test(t)) {
    const byCode = countryByCode(t);
    if (byCode) return byCode.code;
  }
  for (const entry of NAME_INDEX) {
    if (t === entry.needle) return entry.code;
  }
  return null;
}

export function countriesInText(text: string): string[] {
  const lower = ` ${text.toLowerCase()} `;
  const found: string[] = [];
  for (const entry of NAME_INDEX) {
    const needle = entry.needle;
    const pattern = needle.length <= 3
      ? new RegExp(`(?:^|[^a-z])${escapeReg(needle)}(?:[^a-z]|$)`, "i")
      : null;
    const hit = pattern ? pattern.test(lower) : lower.includes(needle);
    if (hit && !found.includes(entry.code)) found.push(entry.code);
  }
  return found;
}

function escapeReg(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function citiesInText(text: string): string[] {
  const lower = text.toLowerCase();
  const found: string[] = [];
  for (const entry of CITY_INDEX) {
    if (lower.includes(entry.needle) && !found.includes(entry.code)) found.push(entry.code);
  }
  return found;
}

export function extractPageSignals(doc: Document, url: string): PageSignals {
  const footers = footerRoots(doc);
  const footerText = footers.map((el) => textWithoutForms(el)).join(" \n ").slice(0, 8000);
  const bodyText = textWithoutForms(doc.body ?? doc.documentElement).slice(0, 12000);
  const phones = extractPhones(`${footerText} ${bodyText}`);
  const currencies = extractCurrencies(`${footerText} ${bodyText}`);
  return {
    url,
    htmlLang: doc.documentElement.getAttribute("lang") ?? "",
    footerText,
    contactText: "",
    jsonLdCountries: jsonLdCountries(doc),
    phones,
    currencies,
    addressLikeFooter: looksLikeAddress(footerText),
    addressLikeContact: false,
  };
}

export function applyContactText(signals: PageSignals, contactText: string): PageSignals {
  const text = contactText.slice(0, 8000);
  return {
    ...signals,
    contactText: text,
    phones: [...new Set([...signals.phones, ...extractPhones(text)])],
    currencies: [...new Set([...signals.currencies, ...extractCurrencies(text)])],
    addressLikeContact: looksLikeAddress(text),
  };
}

function addScore(
  scores: Map<string, CountryHit>,
  code: string,
  score: number,
  reason: string,
): void {
  const def = countryByCode(code);
  if (!def) return;
  const hit = scores.get(code) ?? {
    countryCode: code,
    country: def.name,
    score: 0,
    reasons: [],
  };
  hit.score += score;
  if (!hit.reasons.includes(reason)) hit.reasons.push(reason);
  scores.set(code, hit);
}

function scoreAddressBlock(
  scores: Map<string, CountryHit>,
  text: string,
  addressLike: boolean,
  strongReason: string,
  weakReason: string,
  strong: number,
  weak: number,
): string[] {
  if (!text) return [];
  const named = countriesInText(text);
  const cities = citiesInText(text);
  const codes = [...new Set([...named, ...cities])];
  for (const code of named) {
    addScore(scores, code, addressLike ? strong : weak, addressLike ? strongReason : weakReason);
  }
  for (const code of cities) {
    if (!named.includes(code)) {
      addScore(scores, code, addressLike ? Math.round(strong * 0.7) : Math.round(weak * 0.6), addressLike ? strongReason : "city name");
    }
  }
  return codes;
}

export function detectCountry(signals: PageSignals): DetectionResult {
  const scores = new Map<string, CountryHit>();

  const footerCodes = scoreAddressBlock(
    scores,
    signals.footerText,
    signals.addressLikeFooter,
    "footer address",
    "footer text",
    100,
    42,
  );
  const contactCodes = scoreAddressBlock(
    scores,
    signals.contactText,
    signals.addressLikeContact,
    "contact page address",
    "contact page",
    80,
    36,
  );

  const jsonUnique = [...new Set(signals.jsonLdCountries)];
  for (const code of jsonUnique) {
    addScore(scores, code, jsonUnique.length > 1 ? 55 : 90, "structured data");
  }

  for (const phone of signals.phones) {
    const entry = PHONE_INDEX.find((p) => phone === p.code || phone.startsWith(p.code));
    if (!entry) continue;
    if (entry.countries.length === 1) {
      addScore(scores, entry.countries[0], 48, "phone country code");
    } else {
      for (const code of entry.countries) {
        addScore(scores, code, 12, "shared phone code");
      }
    }
  }

  for (const token of signals.currencies) {
    const owners = COUNTRIES.filter(
      (c) => c.currencies.includes(token) || c.currencySymbols.includes(token),
    );
    if (owners.length === 1) addScore(scores, owners[0].code, 22, "currency");
    else if (owners.length > 1 && owners.length <= 3) {
      // Shared symbols such as € are weak.
      for (const c of owners) addScore(scores, c.code, 4, "shared currency");
    }
  }

  let host = "";
  try {
    host = new URL(signals.url).hostname;
  } catch {
    host = "";
  }
  const tld = tldOf(host);
  if (tld && !GENERIC_TLDS.has(tld)) {
    const owner = COUNTRIES.find((c) => c.tlds.includes(tld));
    if (owner) addScore(scores, owner.code, 38, `domain .${tld}`);
  }

  const lang = signals.htmlLang.toLowerCase();
  const region = lang.split("-")[1];
  if (region && countryByCode(region)) {
    addScore(scores, region.toUpperCase(), 16, "page language");
  } else if (lang.startsWith("pt")) {
    addScore(scores, "BR", 6, "language hint");
    addScore(scores, "PT", 5, "language hint");
  }

  const ranked = [...scores.values()].sort((a, b) => b.score - a.score);
  if (ranked.length === 0 || ranked[0].score < 30) {
    return {
      countryCode: null,
      country: null,
      confidence: "none",
      basis: "No reliable country signal on this page",
      alternatives: ranked.slice(0, 4),
      uncertainReason: "Nothing on the page identified a country with enough confidence.",
    };
  }

  const top = ranked[0];
  const second = ranked[1];
  const addressCountries = [...new Set([...footerCodes, ...contactCodes, ...jsonUnique])];
  const multiOffice = addressCountries.length > 1;
  const closeRace = !!second && top.score - second.score < 25 && second.score >= 30;
  const weakOnly = top.score < 70;
  const domainOnly = top.reasons.length === 1 && top.reasons[0].startsWith("domain");

  let confidence: DetectionResult["confidence"] = "certain";
  let uncertainReason: string | undefined;
  if (multiOffice) {
    confidence = "uncertain";
    uncertainReason = "This page mentions more than one country, which is common when a company has several offices.";
  } else if (closeRace) {
    confidence = "uncertain";
    uncertainReason = "Signals point to more than one country.";
  } else if (weakOnly || domainOnly) {
    confidence = "uncertain";
    uncertainReason = "The evidence is weak, so this is a hint rather than a confirmed country.";
  }

  const basis = top.reasons[0] ? `from ${top.reasons[0]}` : "from page signals";
  return {
    countryCode: top.countryCode,
    country: top.country,
    confidence,
    basis: confidence === "uncertain" ? `${basis}, uncertain` : basis,
    alternatives: ranked.slice(0, 4),
    uncertainReason,
  };
}

export const CONTACT_PATHS = [
  "/contact",
  "/contact-us",
  "/contactus",
  "/about",
  "/about-us",
  "/contato",
  "/fale-conosco",
  "/sobre",
  "/empresa",
  "/impressum",
];

export function sameSiteContactUrls(pageUrl: string, doc: Document): string[] {
  let origin = "";
  try {
    origin = new URL(pageUrl).origin;
  } catch {
    return [];
  }
  const urls: string[] = [];
  doc.querySelectorAll("a[href]").forEach((a) => {
    const href = a.getAttribute("href") ?? "";
    const label = `${a.textContent ?? ""} ${href}`.toLowerCase();
    if (!/(contact|contato|contacto|about|sobre|fale-conosco|impressum)/.test(label)) return;
    try {
      const resolved = new URL(href, pageUrl);
      if (resolved.origin === origin && !urls.includes(resolved.href)) urls.push(resolved.href);
    } catch {
      /* ignore */
    }
  });
  for (const path of CONTACT_PATHS) {
    const href = origin + path;
    if (!urls.includes(href)) urls.push(href);
  }
  return urls.slice(0, 4);
}
