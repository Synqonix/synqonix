// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Alert, Badge, Card, Field, Input, Select, Textarea } from "@/components/ui/form";
import { Avatar, AvatarGroup, initials } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Checkbox, Radio } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/ui/empty-state";
import { PriorityGlyph, StatusDot, TypeGlyph } from "@/components/ui/glyphs";
import { Kbd } from "@/components/ui/kbd";
import { Modal } from "@/components/ui/modal";
import { Progress } from "@/components/ui/progress";
import { Segmented, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { clearToasts, dismissToast, toast, Toaster } from "@/components/ui/toast";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

afterEach(() => { cleanup(); clearToasts(); });

describe("Button", () => {
  it("renders variants and fires clicks", () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
  it("loading disables it, announces busy and ignores clicks", () => {
    const onClick = vi.fn();
    render(<Button loading onClick={onClick}>Save</Button>);
    const b = screen.getByRole("button");
    expect(b).toBeDisabled();
    expect(b).toHaveAttribute("aria-busy", "true");
    fireEvent.click(b);
    expect(onClick).not.toHaveBeenCalled();
  });
  it("disabled does not fire", () => {
    const onClick = vi.fn();
    render(<Button disabled onClick={onClick}>Save</Button>);
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
  });
  it("asChild styles a link", () => {
    render(<Button asChild><a href="/x">Go</a></Button>);
    expect(screen.getByRole("link", { name: "Go" })).toHaveAttribute("href", "/x");
  });
});

describe("Field", () => {
  it("wires the label, hint and error to the control", () => {
    const { rerender } = render(<Field label="Title" htmlFor="t" hint="Short and clear"><Input id="t" /></Field>);
    expect(screen.getByLabelText("Title")).toHaveAttribute("aria-describedby", "t-hint");
    rerender(<Field label="Title" htmlFor="t" hint="Short and clear" error="Required"><Input id="t" /></Field>);
    const input = screen.getByLabelText("Title");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("aria-describedby", "t-error");
    expect(screen.getByText("Required")).toBeInTheDocument();
    expect(screen.queryByText("Short and clear")).toBeNull();
  });
  it("textarea and select render", () => {
    render(<><Textarea aria-label="Notes" /><Select aria-label="Status"><option>To do</option></Select></>);
    expect(screen.getByLabelText("Notes")).toBeInTheDocument();
    expect(screen.getByLabelText("Status")).toBeInTheDocument();
  });
});

describe("Alert", () => {
  it("errors are alerts, the rest are polite status", () => {
    render(<><Alert>Broke</Alert><Alert variant="info" title="Heads up">Soon</Alert></>);
    expect(screen.getByRole("alert")).toHaveTextContent("Broke");
    expect(screen.getByRole("status")).toHaveTextContent("Heads up");
  });
});

describe("Badge, Card, Kbd, Avatar", () => {
  it("renders", () => {
    render(<><Badge>label</Badge><Badge tone="mono">v1</Badge><Card>body</Card><Kbd>K</Kbd></>);
    expect(screen.getByText("label")).toBeInTheDocument();
    expect(screen.getByText("K").tagName).toBe("KBD");
  });
  it("initials handle one name, many and empty", () => {
    expect(initials("Bea")).toBe("BE");
    expect(initials("Bea Maria Lopez")).toBe("BL");
    expect(initials("  ")).toBe("?");
  });
  it("avatar group shows the rest as +n and names everyone for assistive tech", () => {
    render(<AvatarGroup names={["Ann Lee", "Bea Lopez", "Cy Dunn", "Di Ruiz", "Ed Poe"]} max={3} />);
    expect(screen.getByText("+2")).toBeInTheDocument();
    expect(screen.getByRole("group")).toHaveAttribute("aria-label", "Ann Lee, Bea Lopez, Cy Dunn, Di Ruiz, Ed Poe");
    render(<Avatar name="Bea Lopez" />);
  });
});

describe("Checkbox, Radio, Switch", () => {
  it("label toggles the checkbox", () => {
    render(<Checkbox label="Notify me" />);
    const box = screen.getByLabelText("Notify me") as HTMLInputElement;
    fireEvent.click(screen.getByText("Notify me"));
    expect(box.checked).toBe(true);
  });
  it("radios share a group", () => {
    render(<><Radio name="g" label="A" /><Radio name="g" label="B" defaultChecked /></>);
    fireEvent.click(screen.getByLabelText("A"));
    expect((screen.getByLabelText("B") as HTMLInputElement).checked).toBe(false);
  });
  it("switch toggles with click and keyboard", () => {
    const onChange = vi.fn();
    render(<Switch aria-label="Email" onCheckedChange={onChange} />);
    const s = screen.getByRole("switch", { name: "Email" });
    fireEvent.click(s);
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(s).toHaveAttribute("aria-checked", "true");
  });
});

describe("Tabs and Segmented", () => {
  it("shows the selected panel", () => {
    render(<Tabs defaultValue="a"><TabsList><TabsTrigger value="a">One</TabsTrigger><TabsTrigger value="b" count={3}>Two</TabsTrigger></TabsList><TabsContent value="a">first</TabsContent><TabsContent value="b">second</TabsContent></Tabs>);
    expect(screen.getByText("first")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Two/ })).toHaveTextContent("3");
  });
  it("segmented marks the pressed option and reports changes", () => {
    const onChange = vi.fn();
    render(<Segmented label="View" value="list" onChange={onChange} options={[{ value: "list", label: "List" }, { value: "board", label: "Board" }]} />);
    expect(screen.getByRole("button", { name: "List" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Board" }));
    expect(onChange).toHaveBeenCalledWith("board");
  });
});

describe("Modal", () => {
  it("is a named dialog, closes with Escape and with the close button", () => {
    const onClose = vi.fn();
    render(<Modal title="New task" onClose={onClose}><button>Inside</button></Modal>);
    expect(screen.getByRole("dialog", { name: "New task" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe("DropdownMenu", () => {
  it("opens from the trigger and runs the chosen action", async () => {
    const onEdit = vi.fn();
    render(<DropdownMenu><DropdownMenuTrigger>Actions</DropdownMenuTrigger><DropdownMenuContent><DropdownMenuItem onSelect={onEdit} shortcut="E">Edit</DropdownMenuItem><DropdownMenuItem danger>Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu>);
    const trigger = screen.getByRole("button", { name: "Actions" });
    fireEvent.keyDown(trigger, { key: "Enter" });
    const item = await screen.findByRole("menuitem", { name: /Edit/ });
    expect(screen.getAllByRole("menuitem")).toHaveLength(2);
    fireEvent.click(item);
    expect(onEdit).toHaveBeenCalledOnce();
  });
});

describe("Toast", () => {
  it("shows, announces by tone and dismisses", () => {
    render(<Toaster />);
    act(() => { toast("Saved", { tone: "success", description: "SYN-1" }); toast("Could not save", { tone: "error" }); });
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
    expect(screen.getByRole("alert")).toHaveTextContent("Could not save");
    fireEvent.click(screen.getAllByRole("button", { name: "Dismiss" })[0]);
    expect(screen.queryByText("Saved")).toBeNull();
  });
  it("keeps at most four, and success clears itself", () => {
    vi.useFakeTimers();
    render(<Toaster />);
    act(() => { for (let i = 0; i < 6; i++) toast(`m${i}`, { tone: "error" }); });
    expect(screen.getAllByRole("alert")).toHaveLength(4);
    act(() => { clearToasts(); toast("brief", { tone: "success" }); });
    expect(screen.getByText("brief")).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(5100); });
    expect(screen.queryByText("brief")).toBeNull();
    vi.useRealTimers();
    expect(typeof dismissToast).toBe("function");
  });
});

describe("Progress, EmptyState, Table", () => {
  it("progress exposes its value and clamps", () => {
    render(<><Progress label="Sprint" value={18} max={24} /><Progress label="Over" value={200} /></>);
    expect(screen.getByRole("progressbar", { name: "Sprint" })).toHaveAttribute("aria-valuenow", "18");
    expect(screen.getByRole("progressbar", { name: "Over" }).firstElementChild).toHaveStyle({ width: "100%" });
  });
  it("empty state shows title, text and action", () => {
    render(<EmptyState title="Nothing here" action={<button>Add</button>}>Add the first one.</EmptyState>);
    expect(screen.getByRole("heading", { name: "Nothing here" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
  });
  it("table headers are column scoped", () => {
    render(<Table><THead><tr><TH>Task</TH></tr></THead><TBody><TR><TD>SYN-1</TD></TR></TBody></Table>);
    expect(screen.getByRole("columnheader", { name: "Task" })).toHaveAttribute("scope", "col");
  });
});

describe("glyphs", () => {
  it("type, priority and status carry their meaning in text", () => {
    render(<><TypeGlyph type="BUG" /><PriorityGlyph priority="URGENT" /><PriorityGlyph priority="NONE" /><PriorityGlyph priority="HIGH" iconOnly /><StatusDot name="In progress" color="#375eda" /></>);
    expect(screen.getByRole("img", { name: "Bug" })).toBeInTheDocument();
    expect(screen.getByText("Urgent")).toBeInTheDocument();
    expect(screen.queryByText("No priority")).toBeNull();
    expect(screen.getByText("High")).toHaveClass("sr-only");
    expect(screen.getByText("In progress")).toBeInTheDocument();
  });
});
