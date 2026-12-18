import { expect, test } from "@playwright/test";
import { SignJWT } from "jose";

test.use({ viewport: { width: 1280, height: 900 } });

test("comerciante crea un producto y cierra sesión desde el menú", async ({ page }) => {
  await page.goto("/ingresar?siguiente=/negocios/productos/nuevo");
  await page.getByLabel("Correo electrónico").fill("altiplano@cercapuno.pe");
  await page.getByLabel("Contraseña", { exact: true }).fill("cercapuno123");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await page.getByLabel("Nombre del producto").fill(`Prueba sesión ${Date.now()}`);
  await page.getByRole("button", { name: "Publicar producto" }).click();
  await expect(page.getByText("Producto publicado")).toBeVisible();

  await page.getByRole("button", { name: /Menú de/ }).click();
  await page.getByRole("menuitem", { name: "Cerrar sesión" }).click();
  await expect(page.getByRole("link", { name: "Crear cuenta" })).toBeVisible();
});

test("una sesión de una cuenta que ya no existe se limpia sola", async ({ page, context, baseURL }) => {
  const token = await new SignJWT({ nombre: "Fantasma", rol: "comerciante" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("00000000-0000-4000-a000-999999999999")
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode(process.env.SESSION_SECRET));
  await context.addCookies([{ name: "cp_sesion", value: token, url: baseURL! }]);
  await page.goto("/negocios");
  await expect(page).toHaveURL(/\/ingresar\?aviso=sesion-expirada/);
  await expect(page.getByText("Tu sesión ya no es válida")).toBeVisible();
});
