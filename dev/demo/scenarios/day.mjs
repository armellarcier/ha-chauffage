// The Day view of the README: the week, then one day for every thermostat. Today, Saturday, today
// again; then the thermostats menu, with Only and All. Needs the sample data of a new development
// HA. Nothing is changed in Home Assistant: the view and the thermostats shown live in the browser.
import { record, CARD } from '../lib.mjs';

const SATURDAY = 5; // the days of the card count from Monday

await record('day', {
  async scene({ page, pause, click }) {
    await page.mouse.move(440, 600);
    await pause(1200); // the Week view

    // Day: today, one row per thermostat
    await click(page.locator(`${CARD} [data-act="view"][data-view="day"]`));
    await pause(1800);
    // Saturday, then today again
    await click(page.locator(`${CARD} [data-act="pick-day"][data-day="${SATURDAY}"]`));
    await pause(1800);
    await click(page.locator(`${CARD} .dchip.today`));
    await pause(1200);

    // The thermostats menu: the living room alone with Only, which closes the menu…
    await click(page.locator(`${CARD} [data-act="thermostats-menu"]`));
    await pause(900);
    await click(page.locator(`${CARD} .thermo-menu [data-act="show-only"][data-climate="climate.salon"]`));
    await pause(1600);
    // …then every thermostat again with All
    await click(page.locator(`${CARD} [data-act="thermostats-menu"]`));
    await pause(700);
    await click(page.locator(`${CARD} .thermo-menu [data-act="show-all"]`));
    await pause(900);
    await page.keyboard.press('Escape');
    await pause(800);
  },
});
