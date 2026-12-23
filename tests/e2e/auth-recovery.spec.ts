import { expect, test } from "@playwright/test";

test("routes recovery codes arriving at the homepage to password completion", async ({
  request
}) => {
  const response = await request.get("/?code=recovery-code", { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  const target = new URL(response.headers().location);
  expect(target.pathname).toBe("/auth/callback");
  expect(target.searchParams.get("code")).toBe("recovery-code");
  expect(target.searchParams.get("next")).toBe("/definir-senha");
  expect(target.searchParams.get("type")).toBe("recovery");
});

test("hides phone authentication while no SMS provider is configured", async ({ page }) => {
  const auth = page.locator(".auth-shell:visible");
  await page.goto("/entrar");

  await expect(page.getByRole("heading", { name: "Entrar na sua conta" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Telefone com código" })).toHaveCount(0);
  await expect(auth.locator('input[name="next"]')).toHaveValue("/cliente");
});

test("protects the account router before choosing the correct dashboard", async ({ page }) => {
  await page.goto("/conta");

  await expect(page).toHaveURL(/\/entrar\?next=%2Fconta$/, { timeout: 30_000 });
});

test("shows the complete password recovery forms", async ({ page }) => {
  const auth = page.locator(".auth-shell:visible");
  await page.goto("/recuperar-acesso");

  await expect(
    page.getByRole("heading", { name: "Recupere o acesso com segurança." })
  ).toBeVisible();
  await expect(auth.getByLabel("E-mail")).toBeVisible();
  await expect(page.getByRole("button", { name: "Enviar link" })).toBeVisible();

  await page.goto("/definir-senha");

  await expect(
    page.getByRole("heading", { name: "Defina uma nova palavra-passe segura." })
  ).toBeVisible();
  await expect(auth.getByLabel(/^Nova palavra-passe/)).toBeVisible();
  await expect(auth.getByLabel("Confirmar nova palavra-passe")).toBeVisible();
});

test("shows a send failure instead of reporting that an email was sent", async ({ page }) => {
  const auth = page.locator(".auth-shell:visible");
  await page.goto("/recuperar-acesso");
  await auth.getByLabel("E-mail").fill("ana@vuyela.co.mz");
  const [submission] = await Promise.all([
    page.waitForResponse(
      (response) =>
        response.request().method() === "POST" &&
        new URL(response.url()).pathname === "/recuperar-acesso"
    ),
    page.getByRole("button", { name: "Enviar link" }).click()
  ]);
  // The RSC stream can stay open after the form has rendered its result.
  expect(submission.ok()).toBe(true);

  const alert = auth.locator(".auth-form").getByRole("alert");
  await expect(alert).toBeVisible();
  await expect(alert).toContainText("O acesso à conta está temporariamente indisponível");
  await expect(page.getByRole("button", { name: "Enviar link" })).toBeEnabled();
  await expect(auth.getByText("Se existir uma conta com este e-mail")).toHaveCount(0);
});

test("preserves the originating portal throughout password recovery", async ({ page }) => {
  const auth = page.locator(".auth-shell:visible");
  await page.goto("/negocio/entrar?next=%2Fnegocio%3Fvista%3Dequipa");

  const recoveryLink = page.getByRole("link", { name: "Esqueceu a palavra-passe?" });
  await expect(recoveryLink).toHaveAttribute(
    "href",
    "/recuperar-acesso?portal=business&next=%2Fnegocio%3Fvista%3Dequipa"
  );
  await recoveryLink.click();

  await expect(auth.locator('input[name="portal"]')).toHaveValue("business");
  await expect(auth.locator('input[name="next"]')).toHaveValue("/negocio?vista=equipa");

  await page.goto("/definir-senha?portal=pos&next=%2Fpos%3Fetapa%3Dservices");
  await expect(auth.locator('input[name="portal"]')).toHaveValue("pos");
  await expect(auth.locator('input[name="next"]')).toHaveValue("/pos?etapa=services");
});

test("rejects an auth callback without a code", async ({ page }) => {
  await page.goto("/auth/callback");

  await expect(page).toHaveURL(/\/entrar\?erro=link-invalido$/);
  await expect(
    page.getByRole("alert").filter({ hasText: "O link é inválido ou expirou." })
  ).toBeVisible();
});
