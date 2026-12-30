/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from "vitest";
import {
  applyContactText,
  detectCountry,
  extractPageSignals,
  textWithoutForms,
} from "../src/shared/detect";

function page(html: string, _url?: string): Document {
  document.documentElement.innerHTML = html;
  return document;
}

describe("country detection from page content", () => {
  it("reads a Brazilian footer address and marks it certain", () => {
    const doc = page(
      `<html lang="pt-BR"><body>
        <main>Catálogo de peças</main>
        <footer>
          <p>Endereço: Av. Paulista, 1000, São Paulo, SP, CEP 01310-100, Brasil</p>
          <p>Telefone +55 11 3000-0000</p>
        </footer>
      </body></html>`,
      "https://fornecedor.com.br/produtos",
    );
    const result = detectCountry(extractPageSignals(doc, "https://fornecedor.com.br/produtos"));
    expect(result.countryCode).toBe("BR");
    expect(result.confidence).toBe("certain");
    expect(result.basis).toMatch(/footer address/);
  });

  it("reads a Portuguese footer without relying on the domain", () => {
    const doc = page(
      `<html lang="pt"><body>
        <div class="footer">
          Rua Augusta 10, Lisboa, Portugal. Contacto: +351 21 000 0000
        </div>
      </body></html>`,
      "https://example.com/loja",
    );
    const result = detectCountry(extractPageSignals(doc, "https://example.com/loja"));
    expect(result.countryCode).toBe("PT");
    expect(result.basis).toMatch(/footer/);
  });

  it("marks multi-office footers as uncertain", () => {
    const doc = page(
      `<html lang="en"><body>
        <footer>
          Offices: 1 Main Street, New York, USA · Sheikh Zayed Road, Dubai, UAE
        </footer>
      </body></html>`,
      "https://global-trade.example/contact",
    );
    const result = detectCountry(extractPageSignals(doc, "https://global-trade.example/"));
    expect(result.confidence).toBe("uncertain");
    expect(result.uncertainReason).toMatch(/more than one country/);
    const codes = result.alternatives.map((a) => a.countryCode);
    expect(codes).toEqual(expect.arrayContaining(["US", "AE"]));
  });

  it("does not invent a country for a generic .com page with no address", () => {
    const doc = page(
      `<html lang="en"><body>
        <h1>Welcome</h1>
        <p>We ship worldwide.</p>
        <footer>© 2026 Example Ltd. All rights reserved.</footer>
      </body></html>`,
      "https://example.com/",
    );
    const result = detectCountry(extractPageSignals(doc, "https://example.com/"));
    expect(result.confidence).toBe("none");
    expect(result.countryCode).toBeNull();
  });

  it("treats a country-code domain alone as uncertain", () => {
    const doc = page(
      `<html lang="en"><body><p>Hello</p></body></html>`,
      "https://shop.example.lk/",
    );
    const result = detectCountry(extractPageSignals(doc, "https://shop.example.lk/"));
    expect(result.countryCode).toBe("LK");
    expect(result.confidence).toBe("uncertain");
  });

  it("uses a contact-page address when the current page has none", () => {
    const doc = page(
      `<html lang="en"><body><h1>Home</h1><footer>© Acme</footer></body></html>`,
      "https://acme.example/",
    );
    const signals = applyContactText(
      extractPageSignals(doc, "https://acme.example/"),
      "Registered address: 14 Galle Road, Colombo, Sri Lanka. Tel +94 11 200 0000",
    );
    const result = detectCountry(signals);
    expect(result.countryCode).toBe("LK");
    expect(result.basis).toMatch(/contact page/);
  });

  it("reads JSON-LD organization address", () => {
    const doc = page(
      `<html lang="en"><body>
        <script type="application/ld+json">
          {"@type":"Organization","address":{"@type":"PostalAddress","addressCountry":"ZA","addressLocality":"Johannesburg"}}
        </script>
        <p>Industrial supply</p>
      </body></html>`,
      "https://supply.example/",
    );
    const result = detectCountry(extractPageSignals(doc, "https://supply.example/"));
    expect(result.countryCode).toBe("ZA");
    expect(result.basis).toMatch(/structured data/);
  });

  it("does not read form fields", () => {
    const doc = page(
      `<html><body>
        <footer>Contact us</footer>
        <form>
          <input value="221B Baker Street, London, United Kingdom" />
          <textarea>Office in Riyadh, Saudi Arabia</textarea>
        </form>
      </body></html>`,
      "https://forms.example/",
    );
    const text = textWithoutForms(doc.body);
    expect(text).not.toMatch(/London/);
    expect(text).not.toMatch(/Riyadh/);
    const result = detectCountry(extractPageSignals(doc, "https://forms.example/"));
    expect(result.countryCode).not.toBe("GB");
    expect(result.countryCode).not.toBe("SA");
  });

  it("can identify Saudi Arabia from an Arabic footer address", () => {
    const doc = page(
      `<html lang="ar"><body>
        <footer>العنوان: طريق الملك فهد، الرياض، المملكة العربية السعودية</footer>
      </body></html>`,
      "https://example.sa/",
    );
    const result = detectCountry(extractPageSignals(doc, "https://example.sa/"));
    expect(result.countryCode).toBe("SA");
  });
});
