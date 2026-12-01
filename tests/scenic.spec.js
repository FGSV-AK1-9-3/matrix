import { test, expect } from '@playwright/test';

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Fill every required field so the whole form is valid.
 * Each tab must be active before its fields can be interacted with,
 * because Playwright refuses to act on elements inside hidden tab panes.
 */
async function fillAllFields(page) {
  // Tab 1 — Grunddaten (active by default)
  await page.fill('#grunddaten_personenzahl', '1000');
  await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

  // Tab 2 — Veranstaltungsgelände
  await goToTab(page, '#tab-gelaende');
  await page.selectOption('#veranstaltungsgelaende_flaechenverhaeltnis', '1.0');
  await page.selectOption('#veranstaltungsgelaende_verkehrsstaerke', '1.0');
  await page.selectOption('#veranstaltungsgelaende_stoerungen', '1.0');
  await page.selectOption('#veranstaltungsgelaende_wegfuehrung', '1.0');
  await page.selectOption('#veranstaltungsgelaende_einlass_auslass', '1.0');

  // Tab 3 — Gestalt
  await goToTab(page, '#tab-gestalt');
  await page.selectOption('#gestalt_grundform', '1.0');

  // Tab 4 — Beschaffenheit
  await goToTab(page, '#tab-beschaffenheit');
  await page.selectOption('#beschaffenheit_entlastungsflaechen', '1.0');
  await page.selectOption('#beschaffenheit_befestigung', '1.0');
  await page.selectOption('#beschaffenheit_wetterlage', '1.0');

  // Tab 5 — Veranstaltungsverlauf
  await goToTab(page, '#tab-verlauf');
  await page.selectOption('#veranstaltungsverlauf_einlasskontrolle', '1.0');
  await page.selectOption('#veranstaltungsverlauf_zuablauf', '1.0');
  await page.selectOption('#veranstaltungsverlauf_attraktionen', '1.0');

  // Tab 6 — Wiederkehr
  await goToTab(page, '#tab-wiederkehr');
  await page.selectOption('#wiederkehrende_veranstaltung_erfahrung', '1.0');
  await page.selectOption('#wiederkehrende_veranstaltung_stoerungen', '0.0');

  // Tab 7 — Besuchendenverhalten
  await goToTab(page, '#tab-verhalten');
  await page.selectOption('#besuchendenverhalten_ort_ablauf', '0.8');
  await page.selectOption('#besuchendenverhalten_involvement', '1.0');
  await page.selectOption('#besuchendenverhalten_soziale_gruppen', '1.0');
}

/**
 * Navigate to a tab by its data-bs-target value, e.g. '#tab-gelaende'.
 * Waits for the tab pane div (not the button) to become active.
 * Caller must ensure all preceding tabs are filled, otherwise Bootstrap
 * will call e.preventDefault() and the pane will never become active.
 */
async function goToTab(page, target) {
  await page.evaluate((tabTarget) => {
    const btn = document.querySelector(`[data-bs-target="${tabTarget}"]`);

    new bootstrap.Tab(btn).show();
  }, target);

  await page.waitForSelector(`${target}.show.active`);
}

/**
 * Fill all required fields up to (but not including) the given tab,
 * activating each tab pane before interacting with its fields.
 */
async function fillTabsUpTo(page, tabTarget) {
  const steps = [
    {
      pane: '#tab-grunddaten',
      fill: async () => {
        await page.fill('#grunddaten_personenzahl', '500');
        await page.locator('#grunddaten_personenzahl').dispatchEvent('change');
      },
    },
    {
      pane: '#tab-gelaende',
      fill: async () => {
        await page.selectOption(
          '#veranstaltungsgelaende_flaechenverhaeltnis',
          '1.0',
        );
        await page.selectOption(
          '#veranstaltungsgelaende_verkehrsstaerke',
          '1.0',
        );
        await page.selectOption('#veranstaltungsgelaende_stoerungen', '1.0');
        await page.selectOption('#veranstaltungsgelaende_wegfuehrung', '1.0');
        await page.selectOption(
          '#veranstaltungsgelaende_einlass_auslass',
          '1.0',
        );
      },
    },
    {
      pane: '#tab-gestalt',
      fill: async () => {
        await page.selectOption('#gestalt_grundform', '1.0');
      },
    },
    {
      pane: '#tab-beschaffenheit',
      fill: async () => {
        await page.selectOption('#beschaffenheit_entlastungsflaechen', '1.0');
        await page.selectOption('#beschaffenheit_befestigung', '1.0');
        await page.selectOption('#beschaffenheit_wetterlage', '1.0');
      },
    },
    {
      pane: '#tab-verlauf',
      fill: async () => {
        await page.selectOption(
          '#veranstaltungsverlauf_einlasskontrolle',
          '1.0',
        );
        await page.selectOption('#veranstaltungsverlauf_zuablauf', '1.0');
        await page.selectOption('#veranstaltungsverlauf_attraktionen', '1.0');
      },
    },
    {
      pane: '#tab-wiederkehr',
      fill: async () => {
        await page.selectOption(
          '#wiederkehrende_veranstaltung_erfahrung',
          '1.0',
        );
        await page.selectOption(
          '#wiederkehrende_veranstaltung_stoerungen',
          '0.0',
        );
      },
    },
    {
      pane: '#tab-verhalten',
      fill: async () => {
        await page.selectOption('#besuchendenverhalten_ort_ablauf', '0.8');
        await page.selectOption('#besuchendenverhalten_involvement', '1.0');
        await page.selectOption('#besuchendenverhalten_soziale_gruppen', '1.0');
      },
    },
  ];

  for (const step of steps) {
    if (step.pane === tabTarget) break;

    const isActive = await page
      .locator(`${step.pane}.show.active`)
      .isVisible()
      .catch(() => false);

    if (!isActive) {
      await goToTab(page, step.pane);
    }

    await step.fill();
  }
}

/**
 * Click "Auswertung anzeigen". The form no longer talks to MS Forms; it stores
 * the result locally and opens the result page (chart.html).
 */
async function submit(page) {
  await page.click('#submitBtn');
  await page.waitForURL(/\/chart/);
}

/** The result index.html hands over to chart.html (see localStorage key). */
async function storedResult(page) {
  const raw = await page.evaluate(() => localStorage.getItem('scenic_current'));
  return raw ? JSON.parse(raw) : null;
}

/**
 * Extract and decode the compact summary string from the prefilled MS Forms
 * link on the result page. The parameter name is the long token after the
 * last '&'.
 */
function parseSummary(rawUrl) {
  const decoded = decodeURIComponent(rawUrl);
  const match = decoded.match(/&[^=]+=(.+)$/);
  return match ? match[1] : null;
}

/**
 * Submit the form and return the calculated result.
 */
async function submitAndGetResult(page) {
  await submit(page);

  return (await storedResult(page)).data.ergebnis;
}

/**
 * Fill a complete calculation test case.
 */
async function fillCalculationCase(page, testCase) {
  await page.goto('/index.html');

  // Tab 1 — Grunddaten
  await page.fill('#grunddaten_personenzahl', String(testCase.personenzahl));
  await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

  // Tab 2 — Veranstaltungsgelände
  await goToTab(page, '#tab-gelaende');

  await page.selectOption(
    '#veranstaltungsgelaende_flaechenverhaeltnis',
    Number(testCase.flaechenverhaeltnis).toFixed(1),
  );
  await page.selectOption(
    '#veranstaltungsgelaende_verkehrsstaerke',
    Number(testCase.verkehrsstaerke).toFixed(1),
  );
  await page.selectOption(
    '#veranstaltungsgelaende_stoerungen',
    Number(testCase.stoerungen).toFixed(1),
  );
  await page.selectOption(
    '#veranstaltungsgelaende_wegfuehrung',
    Number(testCase.wegfuehrung).toFixed(1),
  );
  await page.selectOption(
    '#veranstaltungsgelaende_einlass_auslass',
    Number(testCase.einlass_auslass).toFixed(1),
  );

  // Tab 3 — Gestalt
  await goToTab(page, '#tab-gestalt');

  await page.selectOption(
    '#gestalt_grundform',
    Number(testCase.grundform).toFixed(1),
  );

  // Tab 4 — Beschaffenheit
  await goToTab(page, '#tab-beschaffenheit');

  await page.selectOption(
    '#beschaffenheit_entlastungsflaechen',
    Number(testCase.entlastungsflaechen).toFixed(1),
  );
  await page.selectOption(
    '#beschaffenheit_befestigung',
    Number(testCase.befestigung).toFixed(1),
  );
  await page.selectOption(
    '#beschaffenheit_wetterlage',
    Number(testCase.wetterlage).toFixed(1),
  );

  // Tab 5 — Veranstaltungsverlauf
  await goToTab(page, '#tab-verlauf');

  await page.selectOption(
    '#veranstaltungsverlauf_einlasskontrolle',
    Number(testCase.einlasskontrolle).toFixed(1),
  );
  await page.selectOption(
    '#veranstaltungsverlauf_zuablauf',
    Number(testCase.zuablauf).toFixed(1),
  );
  await page.selectOption(
    '#veranstaltungsverlauf_attraktionen',
    Number(testCase.attraktionen).toFixed(1),
  );

  // Tab 6 — Wiederkehr
  await goToTab(page, '#tab-wiederkehr');

  await page.selectOption(
    '#wiederkehrende_veranstaltung_erfahrung',
    Number(testCase.erfahrung).toFixed(1),
  );

  if (testCase.erfahrung <= 1) {
    // Otherwise this input element is disabled
    await page.selectOption(
      '#wiederkehrende_veranstaltung_stoerungen',
      Number(testCase.historische_stoerungen).toFixed(1),
    );
  }

  // Tab 7 — Besuchendenverhalten
  await goToTab(page, '#tab-verhalten');

  await page.selectOption(
    '#besuchendenverhalten_ort_ablauf',
    Number(testCase.ort_ablauf).toFixed(1),
  );
  await page.selectOption(
    '#besuchendenverhalten_involvement',
    Number(testCase.involvement).toFixed(1),
  );
  await page.selectOption(
    '#besuchendenverhalten_soziale_gruppen',
    Number(testCase.soziale_gruppen).toFixed(1),
  );

  // Final tab
  await goToTab(page, '#tab-donate');
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Page load
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Page load', () => {
  test('page title contains SCENIC', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page).toHaveTitle(/SCENIC/);
  });

  test('Grunddaten tab is active by default', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page.locator('#tab-grunddaten')).toHaveClass(/\bshow\b/);
  });

  test('stepper starts at step 1 of 8', async ({ page }) => {
    await page.goto('/index.html');

    await expect(page.locator('#stepCurrent')).toHaveText('1');
    await expect(page.locator('#stepTotal')).toHaveText('8');
  });

  test('"Nächster Schritt" button is visible on load', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page.locator('#nextStepBtn')).toBeVisible();
  });

  test('submit button exists in the last tab and shows the evaluation', async ({
    page,
  }) => {
    await page.goto('/index.html');
    await expect(page.locator('#submitBtn')).toBeAttached();
    await expect(page.locator('#submitBtn')).toHaveText(/Auswertung anzeigen/);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. Grunddaten tab
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Grunddaten', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/index.html');
  });

  test('field accepts a positive number and gains is-valid class', async ({
    page,
  }) => {
    await page.fill('#grunddaten_personenzahl', '500');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

    await expect(page.locator('#grunddaten_personenzahl')).toHaveClass(
      /is-valid/,
    );
  });

  test('field with value 0 gains is-invalid class', async ({ page }) => {
    await page.fill('#grunddaten_personenzahl', '0');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

    await expect(page.locator('#grunddaten_personenzahl')).toHaveClass(
      /is-invalid/,
    );
  });

  test('field with negative value gains is-invalid class', async ({ page }) => {
    await page.fill('#grunddaten_personenzahl', '-500');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

    await expect(page.locator('#grunddaten_personenzahl')).toHaveClass(
      /is-invalid/,
    );
  });

  test('field with floating point value gains is-invalid class', async ({
    page,
  }) => {
    await page.fill('#grunddaten_personenzahl', '42.1');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

    await expect(page.locator('#grunddaten_personenzahl')).toHaveClass(
      /is-invalid/,
    );
  });

  test('stepper advances after clicking next', async ({ page }) => {
    await page.fill('#grunddaten_personenzahl', '1000');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

    await page.click('#nextStepBtn');

    await expect(page.locator('#stepCurrent')).toHaveText('2');
  });
});

test.describe('Grunddaten – inline validation messages', () => {
  const FIELD = '#grunddaten_personenzahl';
  const ERROR = '#grunddaten_personenzahl-error';

  test.beforeEach(async ({ page }) => {
    await page.goto('/index.html');
  });

  test('field starts empty (no pre-filled 0) with consistent bounds', async ({
    page,
  }) => {
    await expect(page.locator(FIELD)).toHaveValue('');
    await expect(page.locator(FIELD)).toHaveAttribute('min', '1');
    await expect(page.locator(FIELD)).toHaveAttribute('max', '1000000');
  });

  test('empty value: the message asks for the Personenzahl', async ({
    page,
  }) => {
    await page.locator(FIELD).dispatchEvent('change');

    await expect(page.locator(ERROR)).toHaveText(
      'Bitte geben Sie die erwartete Personenzahl an.',
    );
    await expect(page.locator(FIELD)).toHaveAttribute('aria-invalid', 'true');
  });

  for (const value of ['0', '-500', '42.1']) {
    test(`value ${value}: the message asks for a whole number above 0`, async ({
      page,
    }) => {
      await page.fill(FIELD, value);
      await page.locator(FIELD).dispatchEvent('change');

      await expect(page.locator(ERROR)).toHaveText(
        'Bitte geben Sie eine ganze Zahl größer 0 an.',
      );
    });
  }

  test('value above the maximum: the message names the limit', async ({
    page,
  }) => {
    await page.fill(FIELD, '2000000');
    await page.locator(FIELD).dispatchEvent('change');

    await expect(page.locator(ERROR)).toContainText('höchstens 1.000.000');
    await expect(page.locator(FIELD)).toHaveClass(/is-invalid/);

    await page.fill(FIELD, '1000000');
    await page.locator(FIELD).dispatchEvent('change');

    await expect(page.locator(ERROR)).toHaveCount(0);
    await expect(page.locator(FIELD)).toHaveClass(/is-valid/);
  });

  test('message disappears while typing once the value is fixed', async ({
    page,
  }) => {
    await page.fill(FIELD, '0');
    await page.locator(FIELD).dispatchEvent('change');
    await expect(page.locator(ERROR)).toBeVisible();

    // No change event: the live re-check on `input` must clear the message
    await page.fill(FIELD, '500');

    await expect(page.locator(ERROR)).toHaveCount(0);
    await expect(page.locator(FIELD)).toHaveClass(/is-valid/);
    await expect(page.locator(FIELD)).not.toHaveAttribute('aria-invalid', /.*/);
  });

  test('Enter moves to the next step instead of submitting the form', async ({
    page,
  }) => {
    await page.goto('/index.html');
    await page.fill(FIELD, '1000');
    await page.locator(FIELD).press('Enter');

    await expect(page.locator('#stepCurrent')).toHaveText('2');
    await expect(page).not.toHaveURL(/\/chart/);
  });

  test('Enter on an empty field shows the inline alert and stays', async ({
    page,
  }) => {
    await page.locator(FIELD).press('Enter');

    await expect(page.locator('#stepAlert')).toBeVisible();
    await expect(page.locator('#stepCurrent')).toHaveText('1');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. Select fields — is-valid / is-invalid feedback
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Select field validation feedback', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/index.html');

    // Grunddaten must be filled before Bootstrap allows forward navigation
    await page.fill('#grunddaten_personenzahl', '500');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

    await goToTab(page, '#tab-gelaende');
  });

  test('selecting a valid option adds is-valid class', async ({ page }) => {
    await page.selectOption(
      '#veranstaltungsgelaende_flaechenverhaeltnis',
      '1.0',
    );

    await expect(
      page.locator('#veranstaltungsgelaende_flaechenverhaeltnis'),
    ).toHaveClass(/is-valid/);
  });

  test('resetting to blank placeholder adds is-invalid class', async ({
    page,
  }) => {
    await page.selectOption(
      '#veranstaltungsgelaende_flaechenverhaeltnis',
      '1.0',
    );

    await page.selectOption('#veranstaltungsgelaende_flaechenverhaeltnis', '');

    await expect(
      page.locator('#veranstaltungsgelaende_flaechenverhaeltnis'),
    ).toHaveClass(/is-invalid/);
  });
});

test.describe('Custom multiline dropdowns', () => {
  const ID = 'veranstaltungsgelaende_flaechenverhaeltnis';

  test.beforeEach(async ({ page }) => {
    await page.goto('/index.html');
    await page.fill('#grunddaten_personenzahl', '500');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');
    await goToTab(page, '#tab-gelaende');
  });

  const trigger = (page) => page.locator(`.cs:has(#${ID}) .cs-trigger`);
  const list = (page) => page.locator(`.cs:has(#${ID}) .cs-list`);

  test('every select is replaced by a custom dropdown', async ({ page }) => {
    const selects = await page.locator('select.form-select').count();
    await expect(page.locator('.cs-trigger')).toHaveCount(selects);
  });

  test('full option text is shown, wrapped over several lines', async ({
    page,
  }) => {
    await trigger(page).click();
    const option = list(page).locator('.cs-option').nth(1);
    await expect(option).toBeVisible();
    const box = await option.boundingBox();
    const lineHeight = await option.evaluate((el) =>
      parseFloat(getComputedStyle(el).lineHeight),
    );
    expect(box.height).toBeGreaterThan(lineHeight * 1.5);
    const overflow = await option.evaluate(
      (el) => el.scrollWidth > el.clientWidth,
    );
    expect(overflow).toBe(false);
  });

  test('clicking an option updates the native select and validation', async ({
    page,
  }) => {
    await trigger(page).click();
    await list(page).locator('.cs-option').nth(2).click();

    await expect(page.locator(`#${ID}`)).toHaveValue('0.9');
    await expect(page.locator(`#${ID}`)).toHaveClass(/is-valid/);
    await expect(trigger(page)).toHaveClass(/is-valid/);
    await expect(trigger(page)).toContainText('mehr als 20 %');
    await expect(list(page)).toBeHidden();
  });

  test('keyboard: arrows + Enter select, Escape closes', async ({ page }) => {
    await trigger(page).focus();
    await page.keyboard.press('ArrowDown');
    await expect(list(page)).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.locator(`#${ID}`)).toHaveValue('1.0');

    await page.keyboard.press('ArrowDown');
    await expect(list(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(list(page)).toBeHidden();
  });

  test('clicking outside closes the dropdown', async ({ page }) => {
    await trigger(page).click();
    await expect(list(page)).toBeVisible();
    await page.locator('h5, h4, h3').first().click();
    await expect(list(page)).toBeHidden();
  });

  test('programmatic value changes are reflected in the trigger', async ({
    page,
  }) => {
    await page.evaluate((id) => {
      document.getElementById(id).value = '0.9';
    }, ID);
    await expect(trigger(page)).toContainText('mehr als 20 %');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. Progress bar
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Wizard stepper', () => {
  test('stepper starts at step 1 of 8', async ({ page }) => {
    await page.goto('/index.html');

    await expect(page.locator('#stepCurrent')).toHaveText('1');
    await expect(page.locator('#stepTotal')).toHaveText('8');
  });

  test('previous button is disabled on first step', async ({ page }) => {
    await page.goto('/index.html');

    await expect(page.locator('#prevStepBtn')).toBeDisabled();
  });

  test('stepper advances after clicking next', async ({ page }) => {
    await page.goto('/index.html');

    await page.fill('#grunddaten_personenzahl', '500');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

    await page.click('#nextStepBtn');

    await expect(page.locator('#stepCurrent')).toHaveText('2');
  });

  test('previous button becomes enabled after advancing', async ({ page }) => {
    await page.goto('/index.html');

    await page.fill('#grunddaten_personenzahl', '500');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

    await page.click('#nextStepBtn');

    await expect(page.locator('#prevStepBtn')).toBeEnabled();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. "Nächster Schritt" button — tab navigation
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Nächster Schritt button', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/index.html');
  });

  test('shows an inline alert and marks the field when the tab has empty required fields', async ({
    page,
  }) => {
    // Grunddaten tab: Personenzahl is empty → highlighted in place
    await page.click('#nextStepBtn');

    await expect(page.locator('#stepAlert')).toBeVisible();
    await expect(page.locator('#stepAlert')).toContainText('Pflichtangabe');
    await expect(page.locator('#grunddaten_personenzahl')).toHaveClass(
      /is-invalid/,
    );
    await expect(page.locator('#grunddaten_personenzahl-error')).toBeVisible();
    await expect(page.locator('#grunddaten_personenzahl')).toBeFocused();
    await expect(page.locator('#tab-grunddaten')).toHaveClass(/\bshow\b/);
  });

  test('advances to the next tab when current tab is complete', async ({
    page,
  }) => {
    await page.fill('#grunddaten_personenzahl', '500');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

    await page.click('#nextStepBtn');

    await expect(page.locator('#tab-gelaende')).toHaveClass(/\bshow\b/);
  });

  test('errors are shown in place, not in a modal dialog', async ({ page }) => {
    await page.click('#nextStepBtn');

    await expect(page.locator('#validationModal')).toHaveCount(0);
    await expect(page.locator('.modal.show')).toHaveCount(0);
  });

  test('every empty select of a step gets its own message', async ({
    page,
  }) => {
    await page.fill('#grunddaten_personenzahl', '500');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');
    await page.click('#nextStepBtn');
    await expect(page.locator('#tab-gelaende')).toHaveClass(/\bshow\b/);

    await page.click('#nextStepBtn');

    await expect(page.locator('#tab-gelaende .field-error')).toHaveCount(5);
    await expect(page.locator('#stepAlert')).toContainText(
      '5 markierten Pflichtangaben',
    );

    const firstTrigger = page.locator(
      '.cs:has(#veranstaltungsgelaende_flaechenverhaeltnis) .cs-trigger',
    );
    await expect(firstTrigger).toHaveAttribute('aria-invalid', 'true');
    await expect(firstTrigger).toBeFocused();
  });

  test('alert and messages disappear once the step is complete', async ({
    page,
  }) => {
    await page.click('#nextStepBtn');
    await expect(page.locator('#stepAlert')).toBeVisible();

    await page.fill('#grunddaten_personenzahl', '500');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

    await expect(page.locator('#stepAlert')).toBeHidden();
    await expect(page.locator('#grunddaten_personenzahl-error')).toHaveCount(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 6. Tab navigation guard (direct click)
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Tab navigation guard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/index.html');
  });

  test('jumping to a later tab without filling prior tabs is blocked and names the unfinished step', async ({
    page,
  }) => {
    await page.evaluate(() => {
      const btn = document.querySelector('[data-bs-target="#tab-gestalt"]');

      new bootstrap.Tab(btn).show();
    });

    await expect(page.locator('#stepAlert')).toBeVisible();
    await expect(page.locator('#stepAlert')).toContainText('Grunddaten');
    await expect(page.locator('#tab-grunddaten')).toHaveClass(/\bshow\b/);
    await expect(page.locator('#tab-gestalt')).not.toHaveClass(/\bshow\b/);
  });

  test('backward navigation is always allowed without validation', async ({
    page,
  }) => {
    // Go forward legitimately then go back
    await page.fill('#grunddaten_personenzahl', '300');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

    await page.click('#nextStepBtn');

    await expect(page.locator('#tab-gelaende')).toHaveClass(/\bshow\b/);

    // Navigate back to Grunddaten — should not show an alert
    await goToTab(page, '#tab-grunddaten');

    await expect(page.locator('#stepAlert')).toBeAttached();
    await expect(page.locator('#stepAlert')).toBeHidden();
    await expect(page.locator('#tab-grunddaten')).toHaveClass(/\bshow\b/);
  });

  test('can navigate to tab 3 after filling tabs 1 and 2', async ({ page }) => {
    await fillTabsUpTo(page, '#tab-gestalt');

    await goToTab(page, '#tab-gestalt');

    await expect(page.locator('#tab-gestalt')).toHaveClass(/\bshow\b/);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 7. Tab completion indicators
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Tab completion indicators', () => {
  test('Grunddaten tab gets tab-complete class after filling Personenzahl', async ({
    page,
  }) => {
    await page.goto('/index.html');

    await page.fill('#grunddaten_personenzahl', '500');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

    await expect(
      page.locator('[data-bs-target="#tab-grunddaten"]'),
    ).toHaveClass(/tab-complete/);
  });

  test('Grunddaten tab gets tab-missing class when Personenzahl is empty', async ({
    page,
  }) => {
    await page.goto('/index.html');

    // The field starts empty; a change event makes the indicator logic run
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

    await expect(
      page.locator('[data-bs-target="#tab-grunddaten"]'),
    ).toHaveClass(/tab-missing/);
  });

  test('tab-complete class is removed when a field is cleared', async ({
    page,
  }) => {
    await page.goto('/index.html');

    await page.fill('#grunddaten_personenzahl', '500');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

    await expect(
      page.locator('[data-bs-target="#tab-grunddaten"]'),
    ).toHaveClass(/tab-complete/);

    await page.fill('#grunddaten_personenzahl', '0');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

    await expect(
      page.locator('[data-bs-target="#tab-grunddaten"]'),
    ).not.toHaveClass(/tab-complete/);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 8. Form reset (confirmation modal instead of window.confirm)
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Form reset', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/index.html');
  });

  test('reset asks in a modal, not with a native dialog', async ({ page }) => {
    let nativeDialogs = 0;
    page.on('dialog', async (dialog) => {
      nativeDialogs += 1;
      await dialog.dismiss();
    });

    await page.fill('#grunddaten_personenzahl', '500');
    await page.click('button[type="reset"]');

    await expect(page.locator('#resetModal')).toBeVisible();
    await expect(page.locator('#resetModal')).toContainText(
      'Formular zurücksetzen?',
    );
    expect(nativeDialogs).toBe(0);
  });

  test('confirming reset clears values and is-valid classes', async ({
    page,
  }) => {
    await page.fill('#grunddaten_personenzahl', '500');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

    await expect(page.locator('#grunddaten_personenzahl')).toHaveClass(
      /is-valid/,
    );

    await page.click('button[type="reset"]');
    await page.click('#confirmResetBtn');

    await expect(page.locator('#resetModal')).toBeHidden();
    await expect(page.locator('#grunddaten_personenzahl')).not.toHaveClass(
      /is-valid/,
    );
    await expect(page.locator('#grunddaten_personenzahl')).toHaveValue('');
  });

  test('confirming reset also removes inline error messages and the alert', async ({
    page,
  }) => {
    await page.click('#nextStepBtn');
    await expect(page.locator('#grunddaten_personenzahl-error')).toBeVisible();

    await page.click('button[type="reset"]');
    await page.click('#confirmResetBtn');

    await expect(page.locator('.field-error')).toHaveCount(0);
    await expect(page.locator('#stepAlert')).toBeHidden();
  });

  test('cancelling reset keeps field values intact', async ({ page }) => {
    await page.fill('#grunddaten_personenzahl', '999');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

    await page.click('button[type="reset"]');
    await expect(page.locator('#resetModal')).toBeVisible();

    await page
      .locator('#resetModal')
      .getByRole('button', { name: 'Abbrechen' })
      .click();

    await expect(page.locator('#resetModal')).toBeHidden();
    await expect(page.locator('#grunddaten_personenzahl')).toHaveValue('999');
    await expect(page.locator('#grunddaten_personenzahl')).toHaveClass(
      /is-valid/,
    );
  });

  test('stepper returns to step 1 after confirmation', async ({ page }) => {
    await page.fill('#grunddaten_personenzahl', '500');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

    await page.click('#nextStepBtn');
    await expect(page.locator('#stepCurrent')).toHaveText('2');

    await page.click('button[type="reset"]');
    await page.click('#confirmResetBtn');

    await expect(page.locator('#stepCurrent')).toHaveText('1');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 9. Inline validation feedback
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Inline validation feedback', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/index.html');
  });

  test('alert is announced to assistive technology', async ({ page }) => {
    await page.click('#nextStepBtn');

    await expect(page.locator('#stepAlert')).toHaveAttribute('role', 'alert');
  });

  test('alert text is singular for one missing field', async ({ page }) => {
    await page.click('#nextStepBtn');

    await expect(page.locator('#stepAlert')).toHaveText(
      'Bitte ergänzen Sie die markierte Pflichtangabe.',
    );
  });

  test('field message is linked to the field via aria-describedby', async ({
    page,
  }) => {
    await page.click('#nextStepBtn');

    await expect(page.locator('#grunddaten_personenzahl')).toHaveAttribute(
      'aria-describedby',
      'grunddaten_personenzahl-error',
    );
  });

  test('no alert when all required fields of the tab are filled', async ({
    page,
  }) => {
    await page.fill('#grunddaten_personenzahl', '100');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

    await page.click('#nextStepBtn');

    // The alert element exists (it is not simply missing) but stays hidden
    await expect(page.locator('#stepAlert')).toBeAttached();
    await expect(page.locator('#stepAlert')).toBeHidden();
    await expect(page.locator('#tab-gelaende')).toHaveClass(/\bshow\b/);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 10. Form submission (result stays in the browser)
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Form submission', () => {
  test('submit opens the result page and sends nothing to MS Forms', async ({
    page,
  }) => {
    const formsRequests = [];
    page.on('request', (request) => {
      if (request.url().includes('forms.office.com')) {
        formsRequests.push(request.url());
      }
    });

    await page.goto('/index.html');

    await fillAllFields(page);
    await goToTab(page, '#tab-donate');
    await submit(page);

    await expect(page).toHaveURL(/\/chart/);
    expect(formsRequests).toEqual([]);
  });

  test('submit does not copy anything to the clipboard', async ({ page }) => {
    // Count clipboard writes across the navigation (sessionStorage survives it)
    await page.addInitScript(() => {
      if (navigator.clipboard) {
        navigator.clipboard.writeText = async () => {
          sessionStorage.setItem(
            'clipWrites',
            String(Number(sessionStorage.getItem('clipWrites') || 0) + 1),
          );
        };
      }
    });
    await page.goto('/index.html');

    await fillAllFields(page);
    await goToTab(page, '#tab-donate');
    await submit(page);

    expect(
      await page.evaluate(() => sessionStorage.getItem('clipWrites')),
    ).toBe(null);
  });

  test('stored result contains the personenzahl', async ({ page }) => {
    await page.goto('/index.html');

    // Fill tab 1 with the specific value we want to assert on
    await page.fill('#grunddaten_personenzahl', '2500');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');

    // Fill remaining tabs
    await goToTab(page, '#tab-gelaende');

    await page.selectOption(
      '#veranstaltungsgelaende_flaechenverhaeltnis',
      '1.0',
    );
    await page.selectOption('#veranstaltungsgelaende_verkehrsstaerke', '1.0');
    await page.selectOption('#veranstaltungsgelaende_stoerungen', '1.0');
    await page.selectOption('#veranstaltungsgelaende_wegfuehrung', '1.0');
    await page.selectOption('#veranstaltungsgelaende_einlass_auslass', '1.0');

    await goToTab(page, '#tab-gestalt');

    await page.selectOption('#gestalt_grundform', '1.0');

    await goToTab(page, '#tab-beschaffenheit');

    await page.selectOption('#beschaffenheit_entlastungsflaechen', '1.0');
    await page.selectOption('#beschaffenheit_befestigung', '1.0');
    await page.selectOption('#beschaffenheit_wetterlage', '1.0');

    await goToTab(page, '#tab-verlauf');

    await page.selectOption('#veranstaltungsverlauf_einlasskontrolle', '1.0');
    await page.selectOption('#veranstaltungsverlauf_zuablauf', '1.0');
    await page.selectOption('#veranstaltungsverlauf_attraktionen', '1.0');

    await goToTab(page, '#tab-wiederkehr');

    await page.selectOption('#wiederkehrende_veranstaltung_erfahrung', '1.0');
    await page.selectOption('#wiederkehrende_veranstaltung_stoerungen', '0.0');

    await goToTab(page, '#tab-verhalten');

    await page.selectOption('#besuchendenverhalten_ort_ablauf', '0.8');
    await page.selectOption('#besuchendenverhalten_involvement', '1.0');
    await page.selectOption('#besuchendenverhalten_soziale_gruppen', '1.0');

    await goToTab(page, '#tab-donate');
    await submit(page);

    const result = await storedResult(page);

    expect(result).toBeTruthy();
    expect(result.p).toBe(2500);
    expect(result.data.personenzahl).toBe(2500);
    // base value + 13 steps (see chart.html: STEPS)
    expect(result.v).toHaveLength(14);
  });

  test('stored result contains all 17 question fields', async ({ page }) => {
    await page.goto('/index.html');

    await fillAllFields(page);
    await goToTab(page, '#tab-donate');
    await submit(page);

    const { data } = await storedResult(page);

    expect(Object.keys(data).length).toBeGreaterThanOrEqual(17);
  });

  test('stored result contains computed result (ergebnis)', async ({
    page,
  }) => {
    await page.goto('/index.html');

    await fillAllFields(page);
    await goToTab(page, '#tab-donate');
    await submit(page);

    const { data } = await storedResult(page);

    expect(data).toHaveProperty('ergebnis');
    expect(typeof data.ergebnis).toBe('number');
    expect(data.ergebnis).toBeGreaterThan(0);
  });

  test('blocked localStorage: result is handed over through the URL hash', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('blocked', 'SecurityError');
      };
    });
    await page.goto('/index.html');

    await fillAllFields(page);
    await goToTab(page, '#tab-donate');
    await page.click('#submitBtn');

    await expect(page).toHaveURL(/chart#d=/);
    await expect(page.locator('#totalScoreValue')).not.toHaveText('–');
  });

  test('a missing required field blocks submit and reveals the field', async ({
    page,
  }) => {
    await page.goto('/index.html');
    await fillAllFields(page);

    // Clear one answer in an earlier step, then submit programmatically
    // (Enter / requestSubmit). The form must refuse and jump to that step.
    await page.evaluate(() => {
      const select = document.getElementById(
        'veranstaltungsgelaende_flaechenverhaeltnis',
      );
      select.selectedIndex = 0;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      document.getElementById('matrixForm').requestSubmit();
    });

    await expect(page).not.toHaveURL(/\/chart/);
    await expect(page.locator('#tab-gelaende')).toHaveClass(
      /\bshow\b.*\bactive\b|\bactive\b.*\bshow\b/,
    );
    await expect(page.locator('#stepAlert')).toBeVisible();
    expect(await storedResult(page)).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 11. Tooltip accessibility
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Tooltips', () => {
  test('help icons are present on required fields', async ({ page }) => {
    await page.goto('/index.html');

    const helpIcons = page.locator('.help-icon');

    expect(await helpIcons.count()).toBeGreaterThan(0);
  });

  test('each help icon has a non-empty title attribute', async ({ page }) => {
    await page.goto('/index.html');

    const icons = await page.locator('.help-icon').all();

    for (const icon of icons) {
      // Bootstrap 5 moves `title` to `data-bs-original-title`
      // after tooltip initialization.
      const title =
        (await icon.getAttribute('title')) ??
        (await icon.getAttribute('data-bs-original-title'));

      expect(title).toBeTruthy();
    }
  });

  test('help icons are real buttons with an accessible name', async ({
    page,
  }) => {
    await page.goto('/index.html');

    const icons = await page.locator('.help-icon').evaluateAll((els) =>
      els.map((el) => ({
        tag: el.tagName,
        type: el.getAttribute('type'),
        label: el.getAttribute('aria-label'),
      })),
    );

    expect(icons.length).toBeGreaterThan(0);

    for (const icon of icons) {
      expect(icon.tag).toBe('BUTTON');
      expect(icon.type).toBe('button');
      expect(icon.label).toMatch(/^Hilfe: \S+/);
    }
  });

  test('keyboard focus shows the tooltip and Escape hides it', async ({
    page,
  }) => {
    await page.goto('/index.html');

    const icon = page.locator('.help-icon').first();

    await icon.focus();
    await expect(icon).toBeFocused();
    await expect(page.locator('.tooltip.show')).toBeVisible();

    await page.keyboard.press('Escape');

    await expect(page.locator('.tooltip.show')).toHaveCount(0);
  });

  test('a dropdown is named after its label only, not the help button', async ({
    page,
  }) => {
    await page.goto('/index.html');
    await page.fill('#grunddaten_personenzahl', '500');
    await page.locator('#grunddaten_personenzahl').dispatchEvent('change');
    await goToTab(page, '#tab-gelaende');

    const trigger = page.locator(
      '.cs:has(#veranstaltungsgelaende_flaechenverhaeltnis) .cs-trigger',
    );

    await expect(trigger).toHaveAttribute('aria-label', 'Flächenverhältnis');
    await expect(
      page.getByRole('combobox', { name: 'Flächenverhältnis' }),
    ).toBeVisible();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 12. Wiederkehr — Historische Störungen conditional behaviour
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Wiederkehr – Historische Störungen', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/index.html');

    await fillTabsUpTo(page, '#tab-wiederkehr');
    await goToTab(page, '#tab-wiederkehr');
  });

  test('field is disabled and set to 0.0 when erstmalig is selected', async ({
    page,
  }) => {
    await page.selectOption('#wiederkehrende_veranstaltung_erfahrung', '5.0');

    const stoerungen = page.locator('#wiederkehrende_veranstaltung_stoerungen');

    await expect(stoerungen).toBeDisabled();
    await expect(stoerungen).toHaveValue('0.0');
  });

  test('field is enabled and required when wiederkehrend is selected', async ({
    page,
  }) => {
    await page.selectOption('#wiederkehrende_veranstaltung_erfahrung', '1.0');

    const stoerungen = page.locator('#wiederkehrende_veranstaltung_stoerungen');

    await expect(stoerungen).toBeEnabled();
    await expect(stoerungen).toHaveAttribute('required', '');
  });

  test('switching back from erstmalig to wiederkehrend re-enables the field and keeps default value', async ({
    page,
  }) => {
    await page.selectOption('#wiederkehrende_veranstaltung_erfahrung', '5.0');

    await page.selectOption('#wiederkehrende_veranstaltung_erfahrung', '1.0');

    const stoerungen = page.locator('#wiederkehrende_veranstaltung_stoerungen');

    await expect(stoerungen).toBeEnabled();
    await expect(stoerungen).toHaveValue('0.0');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 13. Calculation correctness
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Calculation correctness', () => {
  const calculationCases = [
    {
      name: 'large event with increased weather factor',
      personenzahl: 35000,
      flaechenverhaeltnis: 0.9,
      verkehrsstaerke: 1,
      stoerungen: 1,
      wegfuehrung: 1,
      einlass_auslass: 1,
      grundform: 1,
      entlastungsflaechen: 1,
      befestigung: 1,
      wetterlage: 1.3,
      einlasskontrolle: 1,
      zuablauf: 1,
      attraktionen: 1,
      erfahrung: 1,
      historische_stoerungen: 0,
      ort_ablauf: 0.8,
      involvement: 1.2,
      soziale_gruppen: 1,
      expected: 18.62122874,
    },
    {
      name: 'small event with multiple moderate factors',
      personenzahl: 500,
      flaechenverhaeltnis: 0.9,
      verkehrsstaerke: 0.9,
      stoerungen: 1.2,
      wegfuehrung: 1,
      einlass_auslass: 1.1,
      grundform: 1,
      entlastungsflaechen: 1.1,
      befestigung: 1,
      wetterlage: 1,
      einlasskontrolle: 1,
      zuablauf: 1,
      attraktionen: 1,
      erfahrung: 1,
      historische_stoerungen: 0,
      ort_ablauf: 1.2,
      involvement: 1.2,
      soziale_gruppen: 1,
      expected: 11.98483821,
    },
    {
      name: 'medium event with increased routing and area factors',
      personenzahl: 13800,
      flaechenverhaeltnis: 1,
      verkehrsstaerke: 1,
      stoerungen: 1,
      wegfuehrung: 1.2,
      einlass_auslass: 1,
      grundform: 1.1,
      entlastungsflaechen: 1.1,
      befestigung: 1,
      wetterlage: 1,
      einlasskontrolle: 1,
      zuablauf: 1,
      attraktionen: 1,
      erfahrung: 1,
      historische_stoerungen: 0,
      ort_ablauf: 0.8,
      involvement: 1.2,
      soziale_gruppen: 1.2,
      expected: 21.1204567,
    },
    {
      name: 'large event with high experience factor',
      personenzahl: 80000,
      flaechenverhaeltnis: 0.9,
      verkehrsstaerke: 1,
      stoerungen: 1,
      wegfuehrung: 1,
      einlass_auslass: 1,
      grundform: 1,
      entlastungsflaechen: 1,
      befestigung: 1,
      wetterlage: 1,
      einlasskontrolle: 1,
      zuablauf: 1.3,
      attraktionen: 1,
      erfahrung: 5,
      historische_stoerungen: 0,
      ort_ablauf: 1.2,
      involvement: 1.2,
      soziale_gruppen: 1,
      expected: 26.25662348,
    },
    {
      name: 'complex event with historical disturbance',
      personenzahl: 35000,
      flaechenverhaeltnis: 0.9,
      verkehrsstaerke: 0.9,
      stoerungen: 1.2,
      wegfuehrung: 1,
      einlass_auslass: 1.1,
      grundform: 1,
      entlastungsflaechen: 1.1,
      befestigung: 1,
      wetterlage: 1,
      einlasskontrolle: 1,
      zuablauf: 1.3,
      attraktionen: 1,
      erfahrung: 1,
      historische_stoerungen: 5,
      ort_ablauf: 0.8,
      involvement: 1,
      soziale_gruppen: 1.2,
      expected: 28.83969372,
    },
    {
      name: 'very large event with multiple elevated factors',
      personenzahl: 150000,
      flaechenverhaeltnis: 0.9,
      verkehrsstaerke: 1,
      stoerungen: 1.2,
      wegfuehrung: 1,
      einlass_auslass: 1.1,
      grundform: 1.1,
      entlastungsflaechen: 1,
      befestigung: 1,
      wetterlage: 1.3,
      einlasskontrolle: 1,
      zuablauf: 1.3,
      attraktionen: 1.2,
      erfahrung: 1,
      historische_stoerungen: 0,
      ort_ablauf: 0.8,
      involvement: 1.2,
      soziale_gruppen: 1,
      expected: 46.52897174,
    },
    {
      name: 'large event with historical disturbances and no experience',
      personenzahl: 100000,
      flaechenverhaeltnis: 1,
      verkehrsstaerke: 1,
      stoerungen: 1.2,
      wegfuehrung: 1,
      einlass_auslass: 1.1,
      grundform: 1.3,
      entlastungsflaechen: 1.1,
      befestigung: 1,
      wetterlage: 1,
      einlasskontrolle: 1.3,
      zuablauf: 1.3,
      attraktionen: 1.2,
      erfahrung: 1,
      historische_stoerungen: 5,
      ort_ablauf: 0.8,
      involvement: 1,
      soziale_gruppen: 1,
      expected: 68.38258073,
    },
  ];

  for (const testCase of calculationCases) {
    test(`calculates correctly: ${testCase.name}`, async ({ page }) => {
      await fillCalculationCase(page, testCase);

      const result = await submitAndGetResult(page);

      expect(result).toBeCloseTo(testCase.expected, 8);
    });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 14. Result page — print button & inputs table (chart.html)
// ─────────────────────────────────────────────────────────────────────────────

const PRINT_CASE = {
  personenzahl: 80000,
  flaechenverhaeltnis: 0.9,
  verkehrsstaerke: 1,
  stoerungen: 1,
  wegfuehrung: 1,
  einlass_auslass: 1,
  grundform: 1,
  entlastungsflaechen: 1,
  befestigung: 1,
  wetterlage: 1,
  einlasskontrolle: 1,
  zuablauf: 1.3,
  attraktionen: 1,
  erfahrung: 5, // Historische Störungen is then disabled and set to 0
  historische_stoerungen: 0,
  ort_ablauf: 1.2,
  involvement: 1.2,
  soziale_gruppen: 1,
};

/** Fill and submit the form, then open the result page with a stubbed print(). */
async function openResultPage(page) {
  await fillCalculationCase(page, PRINT_CASE);
  await submit(page); // lands on chart.html, the result is in localStorage

  await page.addInitScript(() => {
    window.__printCalls = 0;
    window.print = () => {
      window.__printCalls += 1;
    };
  });

  // Reload so the init script is active
  await page.goto('/chart.html');
}

/** Row of the inputs table, found by its abbreviation. */
const tableRow = (page, ref) =>
  page.locator('#inputsTable tbody tr:not(.group-row)').filter({
    has: page.locator('td:first-child code', {
      hasText: new RegExp(`^${ref}$`),
    }),
  });

test.describe('Result page – print', () => {
  test('two "Drucken" buttons in secondary style open the print dialog', async ({
    page,
  }) => {
    await openResultPage(page);

    const buttons = page.getByRole('button', { name: 'Drucken' });

    await expect(buttons).toHaveCount(2);

    for (const button of await buttons.all()) {
      await button.click();
    }

    expect(await page.evaluate(() => window.__printCalls)).toBe(2);
  });

  test('print layout hides buttons and footer and shows the inputs table', async ({
    page,
  }) => {
    await openResultPage(page);

    // On screen
    await expect(page.locator('#inputsSection')).toBeHidden();
    await expect(page.locator('footer')).toBeVisible();

    // When printing
    await page.emulateMedia({ media: 'print' });

    await expect(page.locator('#inputsSection')).toBeVisible();
    await expect(page.locator('footer')).toBeHidden();
    await expect(
      page.locator('button.no-print', { hasText: 'Drucken' }).first(),
    ).toBeHidden();
  });

  test('document title becomes a file name while printing', async ({
    page,
  }) => {
    await openResultPage(page);

    const originalTitle = await page.title();

    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    await expect(page).toHaveTitle(/^SCENIC-Ergebnis_\d{4}-\d{2}-\d{2}$/);

    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await expect(page).toHaveTitle(originalTitle);
  });

  test('inputs table lists abbreviation, answer and factor of every input', async ({
    page,
  }) => {
    await openResultPage(page);
    await page.emulateMedia({ media: 'print' });

    const refs = await page
      .locator('#inputsTable tbody tr:not(.group-row) td:first-child')
      .allTextContents();

    expect(refs).toEqual([
      'Basiswert',
      'VG-F',
      'VG-V',
      'VG-S',
      'VG-W',
      'VG-E',
      'G',
      'B-E',
      'B-B',
      'B-W',
      'V-EK',
      'V-Z',
      'V-A',
      'E',
      'W',
      'BV',
      'I',
      'S',
    ]);

    // [abbreviation, text contained in the answer, factor]
    const expected = [
      ['Basiswert', '80.000', ''],
      ['VG-F', 'mehr als 20 %', '0,9'],
      ['V-Z', 'Schüben', '1,3'],
      ['E', 'erstmalig', '+ 5,0'],
      ['W', 'keinen dokumentierten Störungen', '+ 0,0'],
      ['BV', 'ortsunkundig', '1,2'],
      ['S', 'keine besonderen sozialen Gruppen', '1,0'],
    ];

    for (const [ref, text, factor] of expected) {
      const row = tableRow(page, ref);

      await expect(row.locator('td').nth(2)).toContainText(text);
      await expect(row.locator('td').nth(3)).toHaveText(factor);
    }
  });
});

test.describe('Result page – donation (opt-in, near the top)', () => {
  test('the donate card sits directly below the Endwert, above explanation and charts', async ({
    page,
  }) => {
    await openResultPage(page);

    const top = async (selector) =>
      (await page.locator(selector).first().boundingBox()).y;

    const score = await top('.score-card');
    const donate = await top('#donateSection');
    const accordion = await top('.accordion');
    const firstChart = await top('canvas');

    await expect(page.locator('#donateSection')).toBeVisible();
    expect(score).toBeLessThan(donate);
    expect(donate).toBeLessThan(accordion);
    expect(donate).toBeLessThan(firstChart);
  });

  test('the link opens the prefilled MS Forms form in a new tab', async ({
    page,
  }) => {
    await openResultPage(page);

    const link = page.locator('#donateLink');
    const href = await link.getAttribute('href');

    expect(href).toContain('forms.office.com');
    expect(href).toContain('ResponsePage.aspx');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);

    const summary = JSON.parse(`{${parseSummary(href)}}`);

    expect(summary.personenzahl).toBe(80000);
    // same inputs as the "large event with high experience factor" case
    expect(summary.ergebnis).toBeCloseTo(26.25662348, 8);
  });

  test('"Angaben kopieren" copies the data only on an explicit click', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await openResultPage(page);

    await page.evaluate(() => navigator.clipboard.writeText('sentinel'));
    await page.reload();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'sentinel',
    );

    await page.click('#copyDataBtn');

    await expect(page.locator('#copyStatus')).toHaveText('Angaben kopiert.');

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    const href = await page.locator('#donateLink').getAttribute('href');

    expect(copied).toContain('%22personenzahl%22');
    expect(href.endsWith(copied)).toBe(true);
  });

  test('the donate card is not part of the printout', async ({ page }) => {
    await openResultPage(page);
    await page.emulateMedia({ media: 'print' });

    await expect(page.locator('#donateSection')).toBeHidden();
  });

  test('the Endwert is shown without having donated anything', async ({
    page,
  }) => {
    const formsRequests = [];
    page.on('request', (request) => {
      if (request.url().includes('forms.office.com')) {
        formsRequests.push(request.url());
      }
    });

    await openResultPage(page);

    await expect(page.locator('#totalScoreValue')).toHaveText(/\d+[.,]\d/);
    expect(formsRequests).toEqual([]);
  });
});

test.describe('Result page – loading the result', () => {
  test('the result can be passed through the URL hash', async ({ page }) => {
    await fillCalculationCase(page, PRINT_CASE);
    await submit(page);
    const result = await storedResult(page);

    await page.evaluate(() => localStorage.clear());
    await page.goto('about:blank');
    await page.goto(
      `/chart.html#d=${encodeURIComponent(JSON.stringify(result))}`,
    );

    await expect(page.locator('#totalScoreValue')).toHaveText(/\d+[.,]\d/);
    await expect(page.locator('#donateSection')).toBeVisible();
  });

  test('without a result a hint is shown, with no donate card and no test helpers', async ({
    page,
  }) => {
    await page.goto('/chart.html');

    await expect(
      page.getByText('Kein Ergebnis aus SCENIC vorhanden').first(),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Formular' }).first(),
    ).toHaveAttribute('href', 'index.html');
    await expect(page.locator('#donateSection')).toBeHidden();
    await expect(page.getByRole('button', { name: /Testdaten/ })).toHaveCount(
      0,
    );
    expect(await page.evaluate(() => typeof window.loadTestData)).toBe(
      'undefined',
    );
  });

  for (const bad of ['{not json', 'null', '[]', '{"v":[1,2]}', '{"v":"x"}']) {
    test(`malformed stored data ${bad} is treated as "no result"`, async ({
      page,
    }) => {
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));

      await page.goto('/index.html');
      await page.evaluate(
        (value) => localStorage.setItem('scenic_current', value),
        bad,
      );
      await page.goto('/chart.html');

      await expect(
        page.getByText('Kein Ergebnis aus SCENIC vorhanden').first(),
      ).toBeVisible();
      expect(errors).toEqual([]);
    });
  }
});
