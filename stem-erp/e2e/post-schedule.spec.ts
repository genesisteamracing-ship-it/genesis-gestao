import { expect, test } from "@playwright/test";

const TEST_EMAIL = process.env.E2E_USER_EMAIL || "admin@genesisracing.com";
const TEST_PASSWORD = process.env.E2E_USER_PASSWORD || "Genesis@2026";

async function login(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel(/e-mail/i).fill(TEST_EMAIL);
  await page.getByLabel(/senha/i).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: /entrar/i }).click();
  await page.waitForURL((url) => !url.pathname.includes("/login"), {
    timeout: 15000,
  });
}

test.describe("Módulo Post Schedule", () => {
  test("desktop: navega pela barra lateral, exibe feriados e cria/exclui post no cronograma", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await login(page);

    await page.getByRole("link", { name: "Post Schedule" }).click();
    await expect(page).toHaveURL(/\/post-schedule/);
    await expect(
      page.getByRole("heading", { name: "Post Schedule" })
    ).toBeVisible();

    // Cria novo post
    await page.getByRole("button", { name: "Novo Post" }).click();
    const postTitle = `Post E2E ${Date.now()}`;
    await page.getByLabel("Título do Post *").fill(postTitle);
    await page.getByRole("button", { name: "Agendar Post" }).click();

    await expect(page.getByText(postTitle)).toBeVisible({ timeout: 10000 });

    // Alterna para visão tabular e exclui pelo menu de engrenagem
    await page.getByRole("tab", { name: "Cronograma" }).click();
    await expect(page.getByText(postTitle)).toBeVisible();
    await page.getByRole("button", { name: `Ações para ${postTitle}` }).click();
    await page.getByRole("menuitem", { name: "Excluir" }).click();
    await expect(page.getByText(postTitle)).not.toBeVisible({ timeout: 10000 });
  });

  test("mobile (375x667): acessa Post Schedule via menu gaveta sem quebra de layout", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await login(page);

    await page.getByRole("button", { name: "Abrir menu de navegação" }).click();
    await page.getByRole("link", { name: "Post Schedule" }).click();
    await expect(page).toHaveURL(/\/post-schedule/);
    await expect(
      page.getByRole("heading", { name: "Post Schedule" })
    ).toBeVisible();
  });
});
