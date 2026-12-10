/**
 * The app that is live — the app before WP4, `f42823f` — as far as a
 * suite has to operate it (WP4 block 6).
 *
 * One thing is left of the harness the suites of WP3 were written
 * against, and it is this: the walk through **that** app's introduction.
 * `update-in-place.mjs` needs it — the update is rehearsed from a device
 * the live build itself set up — and nothing else does. It is not this
 * app's introduction (`onboard` in `lib.mjs`) and shares no step with it.
 *
 * It goes when the Gym app is live and the rehearsal starts from a build
 * of the Gym app instead.
 */

/**
 * Passes the opening page — one line and a faint «Screen antippen» — to
 * the first slide. There is no button: the whole screen goes on, so the
 * walk taps its middle.
 */
async function passOpening(page) {
  await page.locator('.onboarding[data-step="opening"]').waitFor({ state: 'visible' });
  const { width, height } = await page.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight }));
  await page.mouse.click(Math.round(width / 2), Math.round(height / 2));
  await page.locator('.onboarding[data-step="momentum"]').waitFor({ state: 'visible' });
}

/** Sets the selection of daily questions to exactly these, each row by its own pressed state. */
async function chooseQuestions(page, wanted) {
  const rows = page.locator('.category-group .question-pick[aria-pressed]');
  const count = await rows.count();
  for (let index = 0; index < count; index += 1) {
    const row = rows.nth(index);
    const text = (await row.textContent()) ?? '';
    const want = wanted.some((pattern) => pattern.test(text));
    if (want !== ((await row.getAttribute('aria-pressed')) === 'true')) await row.click();
  }
}

/**
 * Walks the live app's introduction: three concepts, the choice of Mind
 * and Gym, the questions, the targets, «Starten».
 */
export async function onboardLive(page, { questions = [/Wie gut hast du gesch/, /Wie war deine Stimmung/], gym = 3, running = 2, wellbeing = true } = {}) {
  await passOpening(page);
  await page.getByRole('button', { name: /Los geht/ }).click();
  await page.getByRole('button', { name: 'Weiter' }).click(); // two worlds
  await page.getByRole('button', { name: 'Weiter' }).click(); // one rank
  // Nothing is chosen until the user chooses; Gym carries the Laufen target too.
  if (wellbeing) await page.getByRole('button', { name: /^Mind/ }).click();
  if (gym || running) await page.getByRole('button', { name: /^Gym/ }).click();
  await page.getByRole('button', { name: 'Weiter' }).click();
  if (wellbeing) {
    await chooseQuestions(page, questions);
    await page.getByRole('button', { name: 'Weiter' }).click();
  }
  if (gym || running) {
    const target = (name, count) => page.getByRole('group', { name }).getByRole('button', { name: `${count} pro Woche`, exact: true });
    await target('Gym-Sessions pro Woche', gym || 3).click();
    if (running) await target('Läufe pro Woche', running).click();
    await page.getByRole('button', { name: 'Weiter' }).click();
  }
  await page.getByRole('button', { name: 'Starten' }).click();
  await page.waitForTimeout(900);
}
