import { expect, test } from "@playwright/test";

const SHOTS = process.env.E2E_CAPTURAS; // carpeta opcional para capturas de revisión

test.describe("Flujo 1 · Búsqueda directa", () => {
  test("HU-01 · buscar con error de tipeo y filtrar por disponibilidad", async ({ page }, info) => {
    await page.goto("/");
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${info.project.name}-inicio.png`, fullPage: true });

    const buscador = page.getByRole("combobox").first();
    await buscador.fill("tornilo");
    await buscador.press("Enter");
    await expect(page).toHaveURL(/\/buscar\?q=tornilo/);
    await expect(page.getByRole("heading", { name: /Resultados para “tornilo”/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Tornillo autorroscante/ })).toBeVisible();

    // Filtro por categoría (móvil: hoja inferior · escritorio: panel lateral)
    await page.goto("/buscar");
    if (info.project.name === "movil") {
      await page.getByRole("button", { name: /Filtros/ }).click();
      const hoja = page.getByRole("dialog", { name: "Filtros" });
      await hoja.getByLabel("Disponible", { exact: true }).check();
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/movil-filtros.png` });
      await hoja.getByRole("button", { name: "Ver resultados" }).click();
    } else {
      await page.getByRole("complementary", { name: "Filtros" }).getByLabel("Disponible", { exact: true }).check();
    }
    await expect(page).toHaveURL(/disp=disponible/);
    await expect(page.getByRole("link", { name: "Quitar filtro Disponible" })).toBeVisible();
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${info.project.name}-resultados.png`, fullPage: true });
  });

  test("autocompletado sugiere productos", async ({ page }) => {
    await page.goto("/buscar");
    await page.getByRole("combobox").first().fill("alpa");
    await expect(page.getByRole("option", { name: /Chompa de alpaca/ })).toBeVisible();
  });

  test("sin resultados lleva a pedir el producto (puente al flujo 2)", async ({ page }, info) => {
    await page.goto("/buscar?q=repuesto+de+lavadora+mabe");
    await expect(page.getByRole("heading", { name: /No encontramos/ })).toBeVisible();
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${info.project.name}-vacio.png` });
    await page.getByRole("link", { name: "Pedir este producto a las tiendas" }).click();
    // Requiere cuenta: vuelve a la solicitud después de ingresar
    await expect(page).toHaveURL(/\/ingresar\?siguiente=%2Fsolicitudes%2Fnueva/);
  });

  test("HU-02 · la ficha muestra precio, estado y fecha de actualización", async ({ page }, info) => {
    await page.goto("/buscar?q=taladro");
    await page.getByRole("link", { name: /Taladro percutor/ }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: /Taladro percutor/ })).toBeVisible();
    await expect(page.getByText("Disponible según comercio").first()).toBeVisible();
    await expect(page.getByText(/Actualizado/).first()).toBeVisible();
    await expect(page.getByText("S/ 189.90").first()).toBeVisible();
    const wa = page.getByRole("link", { name: /Consultar/ }).last();
    await expect(wa).toHaveAttribute("href", /^https:\/\/wa\.me\/51951000101\?text=/);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${info.project.name}-ficha.png`, fullPage: true });
  });

  test("HU-04 · directorio filtrable y perfil con catálogo", async ({ page }, info) => {
    await page.goto("/tiendas");
    await page.getByRole("navigation", { name: "Rubros" }).getByRole("link", { name: "Tecnología" }).click();
    await expect(page).toHaveURL(/rubro=/);
    await page.getByRole("link", { name: "TecnoPuno Accesorios" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "TecnoPuno Accesorios" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Catálogo" })).toBeVisible();
    await page.getByRole("navigation", { name: /Filtrar catálogo/ }).getByRole("link", { name: "Agotado" }).click();
    await expect(page.getByRole("link", { name: /Power bank/ })).toBeVisible();
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${info.project.name}-tienda.png`, fullPage: true });
  });
});

test.describe("Cuenta", () => {
  test("HU-03 · ingresar, guardar un producto y verlo en Guardados", async ({ page }, info) => {
    await page.goto("/ingresar?siguiente=/buscar?q=termo");
    // Una cuenta por proyecto: escritorio y móvil corren en paralelo
    const correo = info.project.name === "movil" ? "lucia@cercapuno.pe" : "kevin@cercapuno.pe";
    await page.getByLabel("Correo electrónico").fill(correo);
    await page.getByLabel("Contraseña", { exact: true }).fill("cercapuno123");
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/buscar\?q=termo/);

    await page.getByRole("link", { name: /Termo de acero/ }).click();
    const guardar = page.getByRole("button", { name: /^Guardar|Guardar producto/ }).filter({ visible: true }).first();
    await guardar.click();
    await expect(page.getByText("Guardado en tu cuenta")).toBeVisible();

    await page.goto("/cuenta/guardados");
    await expect(page.getByRole("link", { name: /Termo de acero/ })).toBeVisible();
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${info.project.name}-guardados.png`, fullPage: true });

    // Limpieza: quitar el guardado
    await page.getByRole("button", { name: "Quitar de guardados" }).first().click();
    await expect(page.getByText("Quitado de guardados")).toBeVisible();
  });

  test("errores de ingreso en lenguaje claro", async ({ page }) => {
    await page.goto("/ingresar");
    await page.getByLabel("Correo electrónico").fill("kevin@cercapuno.pe");
    await page.getByLabel("Contraseña", { exact: true }).fill("incorrecta");
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "no coinciden" })).toBeVisible();
  });

  test("registro de comerciante lleva a CercaPuno Negocios", async ({ page }, info) => {
    await page.goto("/registro?rol=comerciante");
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${info.project.name}-registro.png` });
    await page.getByLabel(/Tu nombre/).fill("Prueba E2E");
    await page.getByLabel("Correo electrónico").fill(`e2e-${info.project.name}-${Date.now()}@prueba.pe`);
    await page.getByLabel("Contraseña", { exact: true }).fill("clave-segura-1");
    await page.getByRole("button", { name: "Crear cuenta" }).click();
    await expect(page).toHaveURL(/\/negocios$/);
    await expect(page.getByRole("heading", { name: /Hola, Prueba/ })).toBeVisible();
  });

  test("un comprador no entra al panel de negocios", async ({ page }) => {
    await page.goto("/ingresar?siguiente=/negocios");
    await page.getByLabel("Correo electrónico").fill("sofia@cercapuno.pe");
    await page.getByLabel("Contraseña", { exact: true }).fill("cercapuno123");
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/cuenta\/perfil\?aviso=solo-comerciantes/);
  });
});
