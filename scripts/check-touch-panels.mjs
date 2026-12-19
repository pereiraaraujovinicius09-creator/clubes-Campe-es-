// Used by check-career-interactions.mjs on its local, touch-enabled Chromium fixture.
import assert from "node:assert/strict";

export async function checkSelectText(page, label) {
  const unreadable = await page.locator("select:not([multiple])").evaluateAll((fields) =>
    fields
      .filter((field) => {
        if (!field.getClientRects().length || field.closest("details:not([open])")) return false;
        const css = getComputedStyle(field);
        const height =
          field.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom);
        return css.visibility !== "hidden" && height < Math.ceil(parseFloat(css.fontSize) * 1.15);
      })
      .map((field) => field.getAttribute("aria-label") || field.selectedOptions[0]?.textContent),
  );
  assert.deepEqual(unreadable, [], label + ": texto cortado no seletor");
}

export async function checkTouchPanels(page) {
  const cdp = await page.context().newCDPSession(page);
  const main = page.locator(".cc-fc-nav");
  async function jump(label) {
    await main.getByRole("button", { name: "Central", exact: true }).click();
    await page.getByRole("textbox", { name: "Buscar função na central" }).fill(label);
    await page.locator(".sg-directory-grid b").getByText(label, { exact: true }).click();
    await page.locator(".sg-directory").waitFor({ state: "hidden" });
    await checkSelectText(page, label);
  }
  const pinned = () =>
    page.evaluate(() => {
      const nav = document.querySelector(".cc86-main-nav").getBoundingClientRect();
      return [
        window.scrollY,
        document.documentElement.scrollTop,
        document.body.scrollTop,
        document.querySelector(".cc86-frame").scrollTop,
        Math.round(nav.top),
        Math.round(nav.bottom),
      ];
    });
  // Native swipes only. A locator.click() would move even overflow:hidden parents.
  async function reachBottom(selector, last) {
    const pane = page.locator(selector);
    await pane.waitFor();
    await page.evaluate(() => document.fonts.ready);
    const anchors = await pinned();
    const box = await pane.boundingBox();
    assert.ok(box && box.height >= 40, selector + " sem área de toque");
    const scroll = () => pane.evaluate((el) => [el.scrollTop, el.scrollHeight - el.clientHeight]);
    // Some panes have several paragraphs below the last action. Check its
    // actual hit target all the way down, including inertial scrolling.
    const target = pane.locator(last).last();
    await target.evaluate(
      (el, container) => {
        const check = () => {
          const r = el.getBoundingClientRect();
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          if (hit && el.contains(hit)) {
            el.dataset.touchReached = "yes";
            container.removeEventListener("scroll", check);
          }
        };
        container.addEventListener("scroll", check, { passive: true });
        check();
      },
      await pane.elementHandle(),
    );
    const [initial, max] = await scroll();
    for (let attempt = 0; attempt < 14; attempt++) {
      const [top, limit] = await scroll();
      if (top >= limit - 2) break;
      const point = (t) => ({
        x: box.x + box.width * 0.52,
        y: box.y + box.height * (0.88 - 0.76 * t),
      });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point(0)] });
      for (let step = 1; step <= 6; step++) {
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [point(step / 6)],
        });
        await page.waitForTimeout(12);
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await page.waitForTimeout(165);
      assert.deepEqual(await pinned(), anchors, "A página se moveu em " + selector);
    }
    const [offset, limit] = await scroll();
    assert.ok(limit - offset <= 2, selector + " parou em " + offset + " de " + limit);
    if (max - initial > 2) assert.ok(offset > initial, selector + " ignorou o arrasto");
    const reached = await target.evaluate((el) => {
      const result = el.dataset.touchReached === "yes";
      delete el.dataset.touchReached;
      return result;
    });
    assert.ok(reached, selector + " alvo fora do alcance: " + last);
    console.log("TOUCH", selector, Math.round(offset), Math.round(limit));
  }
  try {
    await main.getByRole("button", { name: "Elenco", exact: true }).click();
    await page
      .locator(".fo-department-nav")
      .getByRole("tab", { name: "Treino", exact: true })
      .click();
    await reachBottom(".sg-training-roster .ft-roster-scroll", ".ft-focus-toggle");
    await jump("Departamento médico");
    await reachBottom(".cm-stack:last-child", "select");
    await jump("Patrimônio e obras");
    await reachBottom(".cm-stack:first-child", "a");
    await reachBottom(".cm-stack:last-child", "button:last-of-type");
    await jump("Arena e eventos");
    await reachBottom(".cm-stack:last-child", "button:last-of-type");
    await jump("Patrocínios");
    await reachBottom(".cm-sponsor-list", "button");
    await reachBottom(".cm-sponsor-detail", "button");
    await page.locator(".cm-nav").getByRole("button", { name: "Referências", exact: true }).click();
    await reachBottom(".cm-source-view", "a");
    await main.getByRole("button", { name: "Transferências", exact: true }).click();
    await page
      .locator('[data-sharingan-screen="market"] .sg-market-command')
      .getByRole("button", { name: /Encontrar reforços/ })
      .click();
    await page.getByRole("button", { name: "Fazer proposta", exact: true }).click();
    await page.locator(".sg-contract-desk").waitFor();
    await checkSelectText(page, "negociação");
    await reachBottom(".sg-contract-desk .mc-pane:first-child .mc-pane-scroll", "select");
  } finally {
    await cdp.detach();
  }
}
