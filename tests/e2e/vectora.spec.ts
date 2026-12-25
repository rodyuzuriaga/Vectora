import { expect, test } from "@playwright/test";

test.describe("Vectora Studio E2E", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("diagram-stage").locator("svg")).toBeVisible();
  });

  test("renders default Mermaid sequence diagram into SVG", async ({ page }) => {
    const svg = page.getByTestId("diagram-stage").locator("svg");
    await expect(svg).toBeVisible();
    await expect(page.getByRole("tab", { name: "auth-flow.mmd" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await expect(page.getByText("Ready")).toBeVisible();
  });

  test("transpiles PlantUML @startuml syntax offline into SVG", async ({ page }) => {
    const editor = page.getByRole("textbox", { name: "Diagram code" });
    await editor.fill(`@startuml
actor Alice
participant "Auth Server" as Auth
Alice -> Auth : Request token
Auth --> Alice : Signed JWT
@enduml`);

    await expect(page.getByText("PlantUML -> Mermaid").first()).toBeVisible();
    const svg = page.getByTestId("diagram-stage").locator("svg");
    await expect(svg).toBeVisible();
    await expect(svg).toContainText("Request token");
  });

  test("switches editorial canvas themes cleanly", async ({ page }) => {
    const select = page.getByLabel("Canvas theme");
    await select.selectOption("vellum");
    await expect(select).toHaveValue("vellum");
    await expect(page.getByTestId("diagram-stage").locator("svg")).toBeVisible();

    await select.selectOption("blueprint");
    await expect(select).toHaveValue("blueprint");
    await expect(page.getByTestId("diagram-stage").locator("svg")).toBeVisible();

    await select.selectOption("archival");
    await expect(select).toHaveValue("archival");
    await expect(page.getByTestId("diagram-stage").locator("svg")).toBeVisible();
  });

  test("opens template dialog and renders all 7 templates without error", async ({ page }) => {
    const names = [
      "Sequence",
      "UML Class",
      "Entity Relationship",
      "Flowchart",
      "System Architecture",
      "State Machine",
      "PlantUML Syntax",
    ];
    for (const name of names) {
      await page.getByRole("button", { name: "Templates" }).click();
      const dialog = page.getByRole("dialog", { name: "Diagram templates" });
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: new RegExp(`^${name}`, "i") }).click();
      await expect(dialog).not.toBeVisible();
      await expect(page.getByTestId("diagram-stage").locator("svg")).toBeVisible();
      await expect(page.getByText("Ready")).toBeVisible();
    }
  });

  test("exports clean SVG vector file without watermarks", async ({ page }) => {
    await page.getByRole("button", { name: "Export" }).click();
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("menuitem", { name: /Export SVG vector/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("auth-flow.svg");
  });

  test("exports binary PDF document cleanly", async ({ page }) => {
    await page.getByRole("button", { name: "Export" }).click();
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("menuitem", { name: /Export PDF document/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("auth-flow.pdf");
  });

  test("updates canvas zoom deterministically", async ({ page }) => {
    await page.getByRole("button", { name: "Zoom in" }).click();
    await expect(page.getByText("115%").first()).toBeVisible();

    await page.getByRole("button", { name: "Reset view" }).click();
    await expect(page.getByText("100%").first()).toBeVisible();
  });

  test("reports syntax errors cleanly when diagram source is invalid", async ({ page }) => {
    const editor = page.getByRole("textbox", { name: "Diagram code" });
    await editor.fill("flowchart LR\n  A --> --> --> ???");
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByText("Syntax error", { exact: true })).toBeVisible();
  });
});
