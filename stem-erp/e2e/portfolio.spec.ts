import { expect, test } from "@playwright/test";

test.describe("Módulo Portfólio — Desktop & Mobile E2E", () => {
  test("redireciona usuário não autenticado para /login em /portfolio (desktop 1280x720)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/portfolio");
    await expect(page).toHaveURL(/\/login/);
  });

  test("redireciona usuário não autenticado para /login em /portfolio/contexto (mobile 375x667)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/portfolio/contexto");
    await expect(page).toHaveURL(/\/login/);
  });
});
