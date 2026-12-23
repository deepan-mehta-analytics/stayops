// ── Browser tests: what a visitor of the demo can and can't do ─
import { expect, test, type Page } from "@playwright/test";              // test primitives

async function openDemo(page: Page) {
  await page.goto("/login");                                             // sign-in page
  await page.getByRole("button", { name: "View demo" }).click();         // no account needed
  await page.waitForURL("**/dashboard");                                 // console opens
}

test("landing page shows View demo", async ({ page }) => {
  await page.goto("/");                                                  // public page
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();   // main title
  await expect(page.getByRole("button", { name: "View demo" }).first()).toBeVisible(); // way in
});

test("contact form sends the enquiry and says thank you", async ({ page }) => {
  let sent: Record<string, unknown> = {};                                // what the form sends
  await page.route("**/api/leads", async (route) => {                    // caught here, nothing is stored
    sent = route.request().postDataJSON();
    await route.fulfill({ status: 201, json: { ok: true } });            // the server's usual answer
  });
  await page.goto("/?utm_source=browser-test");                          // visitor from a campaign
  await page.getByLabel(/Your email/).fill("visitor@example.invalid");   // the only required field
  await page.locator("form", { has: page.getByLabel(/Your email/) }).locator("button[type=submit]").click(); // send
  await expect(page.getByText("Thank you, we have your request")).toBeVisible();      // thank you
  expect(sent).toMatchObject({ email: "visitor@example.invalid", utmSource: "browser-test" }); // right content
});

test("signed-out visitors are sent to sign-in", async ({ page }) => {
  await page.goto("/dashboard");                                         // no demo pass
  await expect(page).toHaveURL(/\/login/);                               // sent away
});

test("demo dashboard has current numbers and nights booked twice", async ({ page }) => {
  await openDemo(page);
  await expect(page.getByText("This is a demo. You can look at everything, but you can't change anything.")).toBeVisible(); // notice
  await expect(page.locator(".panel", { hasText: "Nights sold" })).toContainText(/[1-9]\d*%/); // never 0%
  await expect(page.locator(".panel", { hasText: "Revenue" }).first()).toContainText(/\$[1-9]/); // never $0
  await expect(page.getByRole("group", { name: "Calendar of the next 14 nights" })).toContainText(/nights? booked twice/); // the planted conflict
  await page.getByRole("button", { name: /Alice Chen.*Booked twice/ }).first().focus(); // point at a double booking
  await expect(page.getByText(/^Booked twice: 3 nights also booked by Alice Chen/)).toBeVisible(); // the card explains it
});

test("demo visitors solve a conflict in their own tab, with a register and undo", async ({ page }) => {
  await openDemo(page);
  await page.goto("/reconciliation");                                    // list of conflicts
  let sent = 0;                                                          // nothing may be written
  page.on("request", (request) => { if (request.url().includes("/api/ai/resolve")) sent++; });
  const row = page.getByRole("row", { name: /Alice Chen/ });             // entered twice
  await row.getByRole("button", { name: "Ask AI", exact: true }).click(); // choose it
  await page.getByRole("button", { name: "Ask AI now" }).click();        // ask
  await expect(page.getByText(/this is what the real AI said|No AI was asked/)).toBeVisible(); // honest label
  const finish = page.getByRole("button", { name: "Let the AI cancel it (simulation)" });
  await expect(finish).toBeDisabled();                                   // the guest comes first
  await page.getByLabel("How did you ask?").selectOption("Booking.com messages");
  await finish.click();
  await expect(page.getByText("Solved and written in the register")).toBeVisible();
  await expect(row).toContainText("Solved");
  const register = page.getByRole("region", { name: "Register of solved conflicts" });
  await expect(register).toContainText("Cancelled the Booking.com booking of Alice Chen"); // how
  await expect(register).toContainText("Booking.com messages");          // guest asked by
  await page.reload();                                                   // still there
  await expect(register.getByRole("listitem")).toHaveCount(1);
  await row.getByRole("button", { name: "See" }).click();
  await page.getByRole("button", { name: "Undo" }).click();              // open again
  await expect(row).toContainText("To do");
  await expect(register.getByRole("listitem")).toHaveCount(2);           // the first line stays
  expect(sent).toBe(0);
});

test("bookings can be searched, filtered and saved", async ({ page }) => {
  await openDemo(page);
  await page.goto("/bookings");                                          // list
  await page.getByLabel("Search for a guest or a home").fill("alice");   // a planted guest
  await expect(page.locator(".booking-row")).toHaveCount(2);             // in the list two times
  await page.getByRole("button", { name: "Airbnb" }).click();            // one booking site
  await expect(page.locator(".booking-row")).toHaveCount(1);             // one left
  await expect(page.getByRole("link", { name: "Booked twice: see conflicts" })).toBeVisible(); // still marked
  const download = page.waitForEvent("download");                        // the file
  await page.getByRole("button", { name: "Save this list (CSV)" }).click();
  expect((await download).suggestedFilename()).toMatch(/^bookings-.*\.csv$/); // saved
});

test("importing is off in the demo", async ({ page }) => {
  await openDemo(page);
  await page.goto("/bookings");                                          // import form
  let sent = 0;                                                          // nothing may leave the browser
  page.on("request", (request) => { if (request.url().includes("/api/import")) sent++; });
  await page.getByLabel("CSV file", { exact: true }).setInputFiles({ name: "mine.csv", mimeType: "text/csv", buffer: Buffer.from("property_name,channel,guest_name,check_in,check_out,gross\nBeach House,airbnb,Ann,2030-01-01,2030-01-04,300\nBarn,airbnb,Ben,2030-01-01,2030-01-04,300") }); // one good row, one bad
  await expect(page.getByLabel("Rows of the file")).toContainText('there is no home called "Barn"'); // explained
  await expect(page.getByRole("button", { name: "Add 1 booking" })).toBeDisabled(); // switched off
  expect(sent).toBe(0);                                                  // checked here only
});

test("the server refuses strangers and demo visitors", async ({ page, request }) => {
  const writers = ["/api/ai/resolve", "/api/ai/feedback", "/api/import/csv", "/api/import/sheets"]; // routes that change data
  for (const path of [...writers, "/api/ai/analyze"]) expect((await request.post(path)).status(), path).toBe(401); // stranger
  for (const job of ["refresh-demo", "weekly-report", "generate-turnovers", "keepalive"]) {
    expect((await request.get(`/api/cron/${job}`, { headers: { authorization: "Bearer undefined" } })).status(), job).toBe(401); // scheduled jobs
  }
  await openDemo(page);
  for (const path of writers) expect((await page.request.post(path)).status(), path).toBe(403); // demo visitor
});

test("Leave demo closes the console", async ({ page }) => {
  await openDemo(page);
  await page.getByRole("button", { name: "Leave demo" }).click();        // hand back the pass
  await page.waitForURL((url) => !url.pathname.startsWith("/dashboard")); // outside
  await page.goto("/dashboard");                                         // try again
  await expect(page).toHaveURL(/\/login/);                               // closed
});

test("every page fits the screen and has no script errors", async ({ page }) => {
  const errors: string[] = [];                                           // collected on the way
  page.on("pageerror", (error) => errors.push(error.message));           // a script broke
  await openDemo(page);
  for (const path of ["/", "/login", "/dashboard", "/bookings", "/reconciliation", "/reports"]) { // all pages
    await page.goto(path, { waitUntil: "load" });
    await expect(page.getByRole("heading").first()).toBeVisible();       // something to read
    if (path !== "/login") await expect(page.getByText("StayOps is an independent project.")).toBeVisible(); // names of other companies
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0); // no sideways scrolling
  }
  expect(errors).toEqual([]);                                            // none
});
