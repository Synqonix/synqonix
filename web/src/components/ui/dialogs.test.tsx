// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { DialogHost, clearDialogs, confirmDialog, onConfirm, promptDialog } from "@/components/ui/dialogs";

afterEach(() => { clearDialogs(); cleanup(); });

const click = async (name: string) => { await act(async () => { fireEvent.click(screen.getByRole("button", { name })); }); };

describe("confirmDialog", () => {
  it("resolves true on confirm and false on cancel", async () => {
    render(<DialogHost />);
    let answer: Promise<boolean>;
    act(() => { answer = confirmDialog("Delete the rule? It stops running."); });
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Delete the rule?");
    expect(screen.getByRole("alertdialog")).toHaveTextContent("It stops running.");
    await click("Delete");
    expect(await answer!).toBe(true);

    act(() => { answer = confirmDialog("Remove Bea?"); });
    await click("Cancel");
    expect(await answer!).toBe(false);
  });
  it("Escape cancels", async () => {
    render(<DialogHost />);
    let answer: Promise<boolean>;
    act(() => { answer = confirmDialog({ title: "Sure?", confirmLabel: "Yes" }); });
    await act(async () => { fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" }); });
    expect(await answer!).toBe(false);
  });
  it("onConfirm runs the action only after a yes", async () => {
    render(<DialogHost />);
    const action = vi.fn();
    act(() => onConfirm("Leave this workspace?", action));
    await click("Cancel");
    expect(action).not.toHaveBeenCalled();
    act(() => onConfirm("Leave this workspace?", action));
    await click("Leave");
    expect(action).toHaveBeenCalledTimes(1);
  });
  it("queues a second question until the first is answered", async () => {
    render(<DialogHost />);
    let a: Promise<boolean>, b: Promise<boolean>;
    act(() => { a = confirmDialog("Delete A?"); b = confirmDialog("Delete B?"); });
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Delete A?");
    await click("Delete");
    expect(await a!).toBe(true);
    expect((await screen.findAllByText("Delete B?")).length).toBeGreaterThan(0);
    await click("Cancel");
    expect(await b!).toBe(false);
  });
});

describe("promptDialog", () => {
  it("returns the trimmed text, starts with the default value, and blocks empty input", async () => {
    render(<DialogHost />);
    let answer: Promise<string | null>;
    act(() => { answer = promptDialog({ title: "Template name", defaultValue: "Bug", confirmLabel: "Save template" }); });
    const input = screen.getByRole("textbox");
    expect(input).toHaveValue("Bug");
    fireEvent.change(input, { target: { value: "" } });
    expect(screen.getByRole("button", { name: "Save template" })).toBeDisabled();
    fireEvent.change(input, { target: { value: "  Release checklist  " } });
    await act(async () => { fireEvent.submit(input.closest("form")!); });
    expect(await answer!).toBe("Release checklist");
  });
  it("returns null when cancelled", async () => {
    render(<DialogHost />);
    let answer: Promise<string | null>;
    act(() => { answer = promptDialog("Name"); });
    await click("Cancel");
    expect(await answer!).toBeNull();
  });
});
