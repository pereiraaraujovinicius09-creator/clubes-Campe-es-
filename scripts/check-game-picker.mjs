import assert from "node:assert/strict";

// Run in the touch-enabled Android build fixture, not through selectOption():
// a real tap must reach the in-game list instead of the platform popup.
export async function checkGamePicker(page) {
  const nav = page.locator(".cc-fc-nav");
  const panel = page.locator("dialog.be-picker[open]");
  const field = (name) => page.locator('select[aria-label="' + name + '"]');
  const open = async (name) => {
    await field(name).tap();
    await panel.getByRole("heading", { name, exact: true }).waitFor({ timeout: 3000 });
    assert.equal(
      await field(name).evaluate((el) => CSS.supports("selector(:open)") && el.matches(":open")),
      false,
    );
    const rect = await panel.locator(".be-picker-card").boundingBox();
    const { width, height } = page.viewportSize();
    assert.ok(
      rect &&
        rect.y >= 0 &&
        rect.x >= 0 &&
        rect.y + rect.height <= height + 1 &&
        rect.x + rect.width <= width + 1,
    );
  };
  const closed = () => panel.waitFor({ state: "hidden", timeout: 2000 });
  const back = async () => {
    assert.equal(
      await page.evaluate(() =>
        window.dispatchEvent(new Event("ccw-android-back", { cancelable: true })),
      ),
      false,
    );
    await closed();
  };
  await nav.getByRole("button", { name: "Elenco", exact: true }).tap();
  const filter = field("Filtrar posição");
  await filter.evaluate((el) => {
    el.dataset.changes = "0";
    el.addEventListener("change", () => {
      el.dataset.changes = String(Number(el.dataset.changes) + 1);
    });
  });
  await open("Filtrar posição");
  await panel.getByRole("option", { name: "Meias", exact: true }).tap();
  await closed();
  assert.equal(await filter.inputValue(), "MEI");
  await open("Filtrar posição");
  assert.equal(await panel.getByRole("option", { selected: true }).innerText(), "Meias");
  await back();
  assert.equal(await filter.inputValue(), "MEI");
  assert.equal(await filter.getAttribute("data-changes"), "1");
  await filter.press("Enter");
  await panel.waitFor();
  await page.keyboard.press("Escape");
  await closed();
  assert.ok(await filter.evaluate((el) => document.activeElement === el));

  await page
    .locator(".fo-department-nav")
    .getByRole("tab", { name: "Escalação", exact: true })
    .tap();
  const formation = field("Formação do elenco");
  const before = await formation.inputValue();
  await open("Formação do elenco");
  assert.equal(
    await panel.locator(".be-picker-pitch").count(),
    await formation.locator("option").count(),
  );
  assert.equal(await panel.locator(".be-picker-pitch").first().locator("circle[fill]").count(), 11);
  await page.touchscreen.tap(3, 5);
  await closed();
  assert.equal(await formation.inputValue(), before);

  await nav.getByRole("button", { name: "Transferências", exact: true }).tap();
  await page
    .locator(".sg-market-command")
    .getByRole("button", { name: /Encontrar reforços/ })
    .tap();
  await page.getByRole("button", { name: "Filtros de mercado", exact: true }).tap();
  const club = field("Filtrar clube");
  await open("Filtrar clube");
  const search = panel.getByRole("textbox", { name: "Buscar nas opções" });
  await search.fill("zz-nenhum-zz");
  await panel.getByRole("status").waitFor();
  await panel.getByRole("button", { name: "Limpar busca" }).tap();
  await search.fill("sao pau");
  const result = panel.getByRole("option").filter({ hasText: "São Paulo" }).last();
  await result.waitFor();
  const original = await club.evaluate(
    (el) =>
      Array.from(el.options)
        .filter((o) => o.text.includes("São Paulo"))
        .at(-1)?.value,
  );
  assert.ok(original);
  await result.tap();
  await closed();
  assert.equal(await club.inputValue(), original);
  await open("Filtrar clube");
  await panel.getByRole("option", { selected: true }).filter({ hasText: "São Paulo" }).waitFor();
  await back();
  assert.ok(await club.isVisible(), "Voltar fechou também os filtros de mercado");
  assert.equal(await page.evaluate(() => window.scrollY), 0);
  console.log(
    "PICKER",
    page.viewportSize().width,
    "touch, back, keyboard, formation and team lookup passed",
  );
}
