// The main admin and student tasks, done through the screens, with an axe check inside each dialog.
// External services (Cloudinary, Groq, SMTP) are switched off: those tests check the message shown.
import { test, expect } from "@playwright/test";
import { AUTH, expectNoSeriousViolations, openPage, settle } from "./helpers.js";

const toast = (page, text) => expect(page.getByRole("status").filter({ hasText: text }).first()).toBeVisible();

// A 1x1 PNG
const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

test.describe("admin", () => {
  test.use({ storageState: AUTH.admin, viewport: { width: 1440, height: 900 } });

  test("check a visitor out", async ({ page }) => {
    await openPage(page, "Library Visits");
    const button = page.getByRole("button", { name: /^Check out / }).first();
    const name = (await button.getAttribute("aria-label")).replace("Check out ", "");
    await button.click();
    await toast(page, `${name} checked out`);
    await expect(page.getByRole("row", { name: new RegExp(name) })).toContainText("By admin");
  });

  test("save the opening hours", async ({ page }) => {
    await openPage(page, "Library Visits");
    const edit = page.getByRole("button", { name: "Edit", exact: true });
    await edit.click();
    const dialog = page.getByRole("dialog", { name: "Edit opening hours" });
    await expectNoSeriousViolations(page, "dialog opening hours");
    await dialog.getByRole("checkbox", { name: "Sunday" }).uncheck();
    await dialog.getByRole("button", { name: "Save hours" }).click();
    await toast(page, /saved/i);
    await expect(dialog).toHaveCount(0);

    await edit.click();
    await expect(dialog.getByRole("checkbox", { name: "Sunday" })).not.toBeChecked();
    await dialog.getByRole("checkbox", { name: "Sunday" }).check();
    await dialog.getByLabel("Sunday opens").fill("00:00");
    await dialog.getByLabel("Sunday closes").fill("23:59");
    await dialog.getByRole("button", { name: "Save hours" }).click();
    await expect(dialog).toHaveCount(0);
  });

  test("add and remove a holiday", async ({ page }) => {
    await openPage(page, "Library Visits");
    const date = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
    await page.getByLabel("Date", { exact: true }).fill(date);
    await page.getByLabel("Reason").fill("Browser test day");
    await page.getByRole("button", { name: "Add holiday" }).click();
    const remove = page.getByRole("button", { name: "Remove Browser test day" });
    await expect(remove).toBeVisible();
    await remove.click();
    await expect(remove).toHaveCount(0);
  });

  test("import students from a file", async ({ page }) => {
    await openPage(page, "User Base");
    await page.getByRole("button", { name: "Import", exact: true }).click();
    const dialog = page.getByRole("dialog");
    const csv = [
      "SR.NO,LIB.NO,FULL NAME,COURSE,CLASS,DOB,GENDER,B-GROUP,MOB. NO,ADDRESS,EMAIL",
      "1,8001,Imported Student,BCA,FY,2006-01-01,MALE,A+,9000000000,Test Road,imported@example.com",
      "2,8002,Broken Row,BCA,FY,not-a-date,MALE,A+,9000000000,Test Road,broken@example.com",
    ].join("\n");
    await dialog.getByLabel(/Choose a student file/).setInputFiles({ name: "students.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
    await dialog.getByRole("button", { name: "Check file" }).click();
    const confirm = dialog.getByRole("button", { name: "Import 1 student" });
    await expect(confirm).toBeVisible();
    await expectNoSeriousViolations(page, "dialog import preview");
    await confirm.click();
    await toast(page, /Imported 1 student/);
    await expectNoSeriousViolations(page, "dialog import result");
    await dialog.getByRole("button", { name: "History" }).click();
    await expect(dialog.getByText("students.csv")).toBeVisible();
    await expectNoSeriousViolations(page, "dialog import history");
  });

  test("close the library early and reopen it", async ({ page }) => {
    await openPage(page, "Dashboard");
    await page.getByRole("button", { name: "Close library now" }).click();
    const dialog = page.getByRole("dialog", { name: "Close the library" });
    await expectNoSeriousViolations(page, "dialog close library");
    await dialog.getByRole("button", { name: "Close library" }).click();
    await page.getByRole("button", { name: "Reopen library" }).click();
    await expect(page.getByRole("button", { name: "Close library now" })).toBeVisible();
  });

  test("book cover upload without Cloudinary shows an error", async ({ page }) => {
    await openPage(page, "Catalog");
    await page.getByRole("button", { name: "Add New Book" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Title").fill("Cover test book");
    await dialog.getByLabel("Author").fill("Tester");
    await dialog.getByLabel("Category").selectOption({ index: 1 });
    await dialog.getByLabel("Description").fill("Checks the upload error");
    await dialog.getByLabel("Price (₹)").fill("100");
    await dialog.getByLabel("Quantity").fill("1");
    await dialog.getByLabel("Cover image").setInputFiles({ name: "cover.png", mimeType: "image/png", buffer: PIXEL });
    const answer = page.waitForResponse((r) => r.url().includes("/api/books/admin/add"));
    await dialog.getByRole("button", { name: "Add Book" }).click();
    const response = await answer;
    console.log(`FLOW|cover upload|${response.status()}|${(await response.json()).message}`);
    expect(response.ok()).toBe(false);
    await toast(page, "The cover image could not be uploaded");
    await expect(dialog).toBeVisible(); // what was typed is not lost
  });

  test("view and edit a student, book details and borrow dialogs", async ({ page }) => {
    await openPage(page, "User Base");
    for (const [button, name] of [[/^View Asha/, "dialog view student"], [/^Edit Asha/, "dialog edit student"]]) {
      await page.getByRole("button", { name: button }).click();
      await page.getByRole("dialog").waitFor();
      await settle(page);
      await expectNoSeriousViolations(page, name);
      await page.keyboard.press("Escape");
    }
    await openPage(page, "Catalog");
    for (const [button, name] of [[/^View details of/, "dialog book details"], [/^Borrow /, "dialog borrow"]]) {
      await page.getByRole("button", { name: button }).first().click();
      await page.getByRole("dialog").waitFor();
      await expectNoSeriousViolations(page, name);
      await page.keyboard.press("Escape");
    }
  });

  test("full change request and admin profile", async ({ page }) => {
    await openPage(page, "Change Requests");
    await page.getByRole("button", { name: /view full request/ }).click();
    await page.getByRole("dialog").waitFor();
    await expectNoSeriousViolations(page, "dialog full request");
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: /account menu/i }).click();
    await page.getByRole("menuitem", { name: "View profile" }).click();
    await page.getByRole("dialog").waitFor();
    await settle(page);
    await expectNoSeriousViolations(page, "dialog admin profile");
  });
});

test.describe("student", () => {
  test.use({ storageState: AUTH.student, viewport: { width: 390, height: 844 } });

  test("profile and scanner dialogs", async ({ page }) => {
    await openPage(page, "Dashboard");
    await page.getByRole("button", { name: /account menu/i }).click();
    await page.getByRole("menuitem", { name: "View profile" }).click();
    await page.getByRole("dialog").waitFor();
    await settle(page);
    await expectNoSeriousViolations(page, "dialog student profile");
    await page.keyboard.press("Escape");

    // Some browsers have no camera API (Playwright's WebKit on Windows); the app then explains why
    const camera = await page.evaluate(() => !!navigator.mediaDevices?.getUserMedia);
    await page.getByRole("button", { name: "Scan library QR code" }).click();
    if (camera) {
      await page.getByRole("dialog", { name: "Scan library QR code" }).waitFor();
      await expectNoSeriousViolations(page, "dialog scanner");
    } else {
      console.log("FLOW|scanner|no camera API in this browser");
      await page.getByText("Scanning here needs a secure https:// address").waitFor();
    }
  });

  test("AI recommendations without a key shows an error", async ({ page }) => {
    await openPage(page, "Dashboard");
    // Students see "coming soon" for this page; the request itself is what can be checked
    const response = await page.request.post("/api/ai/recommend", { data: { genres: ["Science"] } });
    console.log(`FLOW|ai recommendations|${response.status()}|${(await response.json().catch(() => ({}))).message}`);
    expect(response.ok()).toBe(false);
  });
});

test("admin AI page shows the error when recommendations are unavailable", async ({ browser }) => {
  const context = await browser.newContext({ storageState: AUTH.admin });
  const page = await context.newPage();
  await openPage(page, "AI Picks");
  await page.getByRole("button", { name: "Science" }).click();
  await page.getByRole("button", { name: "Get AI Recommendations" }).click();
  await expect(page.getByRole("alert")).toContainText("not available right now");
  console.log(`FLOW|ai page message|${await page.getByRole("alert").innerText()}`);
  await expectNoSeriousViolations(page, "ai error");
  await context.close();
});

test("forgot password confirms that a link was sent", async ({ page }) => {
  await page.goto("/password/forgot");
  await settle(page);
  await page.getByLabel(/email/i).fill("student@example.com");
  const answer = page.waitForResponse((r) => r.url().includes("/password/forgot") && r.request().method() === "POST");
  await page.locator("form button[type=submit]").click();
  expect((await answer).ok()).toBe(true);
  await settle(page);
  await expectNoSeriousViolations(page, "forgot password sent");
});
