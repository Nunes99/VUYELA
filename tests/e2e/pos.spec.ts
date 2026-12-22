import { expect, test } from "@playwright/test";
import { expectUnavailablePortal } from "./support/protected-state";

test.setTimeout(180_000);

const protectedPosRoutes = [
  "/pos",
  "/pos/definicoes?vista=geral",
  "/pos/definicoes?vista=dispositivos",
  "/pos/definicoes?vista=impressora",
  "/pos/definicoes?vista=rede",
  "/pos/definicoes?vista=utilizadores",
  "/pos/definicoes?vista=seguranca"
];

const protectedBusinessPaymentRoutes = [
  "/negocio/definicoes/pagamentos?metodo=mpesa",
  "/negocio/definicoes/pagamentos?metodo=emola",
  "/negocio/definicoes/pagamentos?metodo=mkesh",
  "/negocio/definicoes/pagamentos?metodo=dinheiro",
  "/negocio/definicoes/pagamentos?metodo=cartao"
];

test("protects the POS transaction and settings routes", async ({ page }) => {
  for (const route of protectedPosRoutes) {
    await page.goto(route);

    await expectUnavailablePortal(page);
  }
});

test("protects payment configuration in the business application", async ({ page }) => {
  for (const route of protectedBusinessPaymentRoutes) {
    await page.goto(route);

    await expectUnavailablePortal(page);
  }
});

test("redirects the legacy POS payment address to business settings", async ({ page }) => {
  const destination = /\/negocio\/definicoes\/pagamentos\?metodo=mpesa$/;
  await page.goto("/pos/definicoes/pagamentos?metodo=mpesa", { waitUntil: "commit" });
  // The streamed redirect can supersede an in-flight navigation to the same destination.
  await page.waitForFunction((pattern) => new RegExp(pattern).test(location.href), destination.source);

  await page.locator(".auth-shell:visible").waitFor();
  await expectUnavailablePortal(page);
  await expect(page).toHaveURL(destination);
});
