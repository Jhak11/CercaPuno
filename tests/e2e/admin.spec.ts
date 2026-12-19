import { expect, test, type Browser, type Page } from "@playwright/test";

/**
 * Flujo de CercaPuno Admin (HU-10 a HU-13). Requiere `npm run db:reset` y la app en marcha.
 * Deja la base como estaba: lo que oculta o suspende, lo restaura al final.
 */

async function ingresar(page: Page, correo: string, siguiente?: string) {
  await page.goto(siguiente ? `/ingresar?siguiente=${encodeURIComponent(siguiente)}` : "/ingresar");
  await page.getByLabel("Correo electrónico").fill(correo);
  await page.getByLabel("Contraseña", { exact: true }).fill("cercapuno123");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/ingresar"));
}

async function nuevaSesion(browser: Browser, correo: string, siguiente?: string) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await ingresar(page, correo, siguiente);
  return { ctx, page };
}

/** Confirma un diálogo de motivo obligatorio. */
async function confirmarConMotivo(page: Page, boton: string, motivo: string) {
  const dialogo = page.getByRole("dialog");
  await dialogo.getByLabel("Motivo").fill(motivo);
  await dialogo.getByRole("button", { name: boton, exact: true }).click();
  await expect(dialogo).toBeHidden();
}

test("un comprador o comerciante no entra a CercaPuno Admin", async ({ page }) => {
  await ingresar(page, "lucia@cercapuno.pe");
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/cuenta\/perfil\?aviso=solo-administradores/);
  await expect(page.getByText("CercaPuno Admin es solo para el equipo")).toBeVisible();
});

test("el administrador ingresa directo a su panel", async ({ page }) => {
  await ingresar(page, "admin@cercapuno.pe");
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("navigation", { name: "CercaPuno Admin" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Requiere atención" })).toBeVisible();
});

test("reportar → ocultar → el dueño ve el aviso → restaurar", async ({ browser }) => {
  const producto = "Wincha métrica 5 m";

  // 1. Un comprador reporta el producto desde su ficha
  const comprador = await nuevaSesion(browser, "kevin@cercapuno.pe");
  await comprador.page.goto(`/buscar?q=${encodeURIComponent(producto)}`);
  await comprador.page.getByRole("link", { name: producto }).first().click();
  await comprador.page.getByRole("button", { name: "Reportar producto" }).click();
  await comprador.page.getByRole("dialog").getByText("Precio engañoso").click();
  await comprador.page.getByRole("button", { name: "Enviar reporte" }).click();
  // Si una corrida anterior dejó el reporte pendiente, el diálogo lo dice en vez de duplicarlo.
  await expect(
    comprador.page.getByText("Gracias, revisaremos tu reporte").or(comprador.page.getByText("Ya reportaste esto")),
  ).toBeVisible();
  await comprador.page.keyboard.press("Escape");
  const urlFicha = comprador.page.url();

  // 2. El admin lo encuentra en la bandeja y lo oculta
  const admin = await nuevaSesion(browser, "admin@cercapuno.pe", "/admin/reportes");
  await admin.page.getByRole("link", { name: new RegExp(producto) }).click();
  await admin.page.getByRole("button", { name: "Ocultar" }).click();
  await confirmarConMotivo(admin.page, "Ocultar", "Precio engañoso confirmado");
  await expect(admin.page.getByText("Contenido oculto. Avisamos a su autor.")).toBeVisible();

  // 3. Ya no aparece en la búsqueda ni en su ficha
  await comprador.page.goto(`/buscar?q=${encodeURIComponent(producto)}`);
  await expect(comprador.page.getByRole("link", { name: producto })).toHaveCount(0);
  await comprador.page.goto(urlFicha);
  await expect(comprador.page.getByRole("heading", { name: producto })).toHaveCount(0);

  // 4. La dueña ve el aviso en su panel
  const duena = await nuevaSesion(browser, "altiplano@cercapuno.pe", "/negocios/productos");
  await expect(duena.page.getByText("Oculto por moderación").first()).toBeVisible();

  // 5. El admin lo restaura
  await admin.page.getByRole("button", { name: "Restaurar" }).click();
  await confirmarConMotivo(admin.page, "Restaurar", "Revisado con la tienda");
  await comprador.page.goto(`/buscar?q=${encodeURIComponent(producto)}`);
  await expect(comprador.page.getByRole("link", { name: producto }).first()).toBeVisible();

  await Promise.all([comprador.ctx.close(), admin.ctx.close(), duena.ctx.close()]);
});

test("suspender una cuenta cierra su sesión en la siguiente petición", async ({ browser }) => {
  const usuaria = await nuevaSesion(browser, "sofia@cercapuno.pe", "/cuenta/perfil");
  await expect(usuaria.page).toHaveURL(/\/cuenta\/perfil/);

  const admin = await nuevaSesion(browser, "admin@cercapuno.pe", "/admin/usuarios?q=sofia");
  await admin.page.getByRole("link", { name: /Sofía Ccama/ }).click();
  await admin.page.getByRole("button", { name: "Suspender cuenta" }).click();
  await confirmarConMotivo(admin.page, "Suspender cuenta", "Publicaciones de spam");

  await usuaria.page.goto("/cuenta/solicitudes");
  await expect(usuaria.page).toHaveURL(/\/ingresar\?aviso=cuenta-suspendida/);
  await expect(usuaria.page.getByText("Tu cuenta está suspendida")).toBeVisible();

  // Restaurar
  await admin.page.getByRole("button", { name: "Reactivar cuenta" }).click();
  await confirmarConMotivo(admin.page, "Reactivar", "Suspensión de prueba");
  await expect(admin.page.getByText("Cuenta reactivada.")).toBeVisible();
  await Promise.all([usuaria.ctx.close(), admin.ctx.close()]);
});

test("una categoría creada en Taxonomía aparece en los filtros de búsqueda", async ({ page }, info) => {
  // Los proyectos escritorio y móvil corren en paralelo sobre la misma base: el nombre debe ser único.
  const nombre = `Instrumentos ${info.project.name} ${Date.now() % 100000}`;
  await ingresar(page, "admin@cercapuno.pe", "/admin/taxonomia/categorias");
  await page.getByRole("button", { name: "Nueva categoría" }).click();
  const dialogo = page.getByRole("dialog");
  await dialogo.getByLabel("Nombre").fill(nombre);
  await dialogo.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Categoría creada")).toBeVisible();
  await expect(page.getByText(nombre, { exact: true })).toBeVisible();

  await page.goto("/buscar");
  await expect(page.getByText(nombre).first()).toBeAttached();

  // Limpieza: eliminarla (no tiene contenido)
  await page.goto("/admin/taxonomia/categorias");
  await page.getByRole("button", { name: `Eliminar ${nombre}` }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click();
  await expect(page.getByText("Categoría eliminada.")).toBeVisible();
});
