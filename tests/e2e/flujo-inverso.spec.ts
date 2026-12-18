import { expect, test, type Page } from "@playwright/test";

test.describe.configure({ mode: "serial" });
test.use({ viewport: { width: 1280, height: 900 } });

async function ingresar(page: Page, correo: string, siguiente: string) {
  await page.goto(`/ingresar?siguiente=${encodeURIComponent(siguiente)}`);
  await page.getByLabel("Correo electrónico").fill(correo);
  await page.getByLabel("Contraseña", { exact: true }).fill("cercapuno123");
  await page.getByRole("button", { name: "Ingresar" }).click();
}

const nombre = `Repuesto de prueba ${Date.now()}`;
let urlSolicitud = "";

test("HU-05 · el comprador publica una solicitud", async ({ page }) => {
  await ingresar(page, "sofia@cercapuno.pe", `/solicitudes/nueva?nombre=${nombre}`);
  await expect(page.getByLabel("Producto que necesitas")).toHaveValue(nombre);
  await page.getByLabel(/Características/).fill("Para lavadora de 8 kg");
  await page.getByRole("button", { name: "Publicar solicitud" }).click();
  await expect(page.getByText("¡Solicitud publicada!")).toBeVisible();
  urlSolicitud = page.url().split("?")[0];
});

test("HU-07/08/09 · la tienda publica un producto, cambia su stock y responde", async ({ page }) => {
  await ingresar(page, "altiplano@cercapuno.pe", "/negocios/productos/nuevo");
  await page.getByLabel("Nombre del producto").fill("Producto E2E manguera");
  await page.getByLabel("Precio (S/)").fill("12.5");
  await page.getByLabel(/Palabras clave/).fill("manguera, jardín");
  await page.getByRole("button", { name: "Publicar producto" }).click();
  await expect(page.getByText("Producto publicado")).toBeVisible();
  await page.getByRole("radiogroup", { name: /Producto E2E manguera/ }).getByRole("radio", { name: "Agotado" }).click();
  await expect(page.getByText("Producto E2E manguera: Agotado")).toBeVisible();

  await page.goto(urlSolicitud);
  await page.getByLabel("Mensaje para el comprador").fill("Lo tenemos, pase a verlo");
  await page.getByLabel("Precio (S/)").fill("30");
  await page.getByRole("button", { name: "Enviar respuesta" }).click();
  await expect(page.getByText("Respuesta enviada al comprador")).toBeVisible();

  await page.goto("/negocios/respuestas");
  await expect(page.getByRole("link", { name: nombre })).toBeVisible();
});

test("HU-06 · el comprador ve la respuesta y cierra la solicitud", async ({ page }) => {
  await ingresar(page, "sofia@cercapuno.pe", urlSolicitud.replace(/^https?:\/\/[^/]+/, ""));
  await expect(page.getByText("Lo tenemos, pase a verlo")).toBeVisible();
  await page.getByRole("button", { name: /Ya lo encontré/ }).click();
  await expect(page.getByRole("button", { name: "Volver a abrir" })).toBeVisible();
});
