import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { RichTextEditor } from "./rich-text-editor";

// ProseMirror measures text with these, which jsdom does not implement.
beforeAll(() => {
  const emptyRects = () => ({
    length: 0,
    item: () => null,
    [Symbol.iterator]: [][Symbol.iterator],
  });
  Range.prototype.getClientRects = emptyRects as unknown as typeof Range.prototype.getClientRects;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
  document.elementFromPoint = () => null;
});

function renderEditor(props: Partial<React.ComponentProps<typeof RichTextEditor>> = {}) {
  const onChange = jest.fn();
  render(<RichTextEditor label="Body" value="<p>Hello world</p>" onChange={onChange} {...props} />);
  return onChange;
}

describe("RichTextEditor", () => {
  it("shows the starting text and a toolbar", async () => {
    renderEditor();
    expect(await screen.findByText("Hello world")).toBeInTheDocument();
    expect(screen.getByRole("toolbar", { name: "Body formatting" })).toBeInTheDocument();
  });

  it("shows the hint and the error", async () => {
    renderEditor({ hint: "Write it.", errorMessage: "Required." });
    expect(await screen.findByText("Write it.")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Required.");
  });

  it("applies formatting to the typed text", async () => {
    const user = userEvent.setup();
    const onChange = renderEditor({ value: "" });
    const editorArea = await screen.findByRole("textbox", { name: "Body" });
    await user.click(editorArea);
    await user.click(screen.getByRole("button", { name: "Bold" }));
    await user.keyboard("strong");
    await waitFor(() =>
      expect(onChange).toHaveBeenLastCalledWith(expect.stringContaining("<strong>strong</strong>")),
    );
    await user.click(screen.getByRole("button", { name: "Bulleted list" }));
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(expect.stringContaining("<ul>")));
    await user.click(screen.getByRole("button", { name: "Numbered list" }));
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(expect.stringContaining("<ol>")));
    await user.click(screen.getByRole("button", { name: "Heading 2" }));
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(expect.stringContaining("<h2>")));
    await user.click(screen.getByRole("button", { name: "Heading 3" }));
    await user.click(screen.getByRole("button", { name: "Quote" }));
    await user.click(screen.getByRole("button", { name: "Italic" }));
    await user.click(screen.getByRole("button", { name: "Underline" }));
    await user.click(screen.getByRole("button", { name: "Undo" }));
    await user.click(screen.getByRole("button", { name: "Redo" }));
  });

  it("adds a line break from the toolbar and understands <b> and <br> typed in the HTML source", async () => {
    const user = userEvent.setup();
    const onChange = renderEditor({ value: "<p>One</p>" });
    const editorArea = await screen.findByRole("textbox", { name: "Body" });
    await user.click(editorArea);
    await user.click(screen.getByRole("button", { name: "Line break" }));
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(expect.stringContaining("<br>")));

    await user.click(screen.getByRole("button", { name: "HTML source" }));
    const source = screen.getByRole("textbox", { name: "Body HTML source" });
    await user.clear(source);
    await user.click(source);
    await user.paste("<p>a <b>bold</b><br/>next</p>");
    await user.click(screen.getByRole("button", { name: "HTML source" }));
    await screen.findByText("bold");
    expect(screen.getByText("bold").tagName).toBe("STRONG");
    expect(onChange).toHaveBeenLastCalledWith("<p>a <strong>bold</strong><br>next</p>");
  });

  it("adds and removes a link", async () => {
    const user = userEvent.setup();
    const onChange = renderEditor({ value: "<p>Visit us</p>" });
    const editorArea = await screen.findByRole("textbox", { name: "Body" });
    await user.click(editorArea);
    await user.keyboard("{Control>}a{/Control}");
    await user.click(screen.getByRole("button", { name: "Link" }));
    const addressInput = screen.getByLabelText("Link address");
    await user.clear(addressInput);
    await user.type(addressInput, "https://example.com{Enter}");
    await waitFor(() =>
      expect(onChange).toHaveBeenLastCalledWith(
        expect.stringContaining('href="https://example.com"'),
      ),
    );
    await user.click(screen.getByRole("button", { name: "Link" }));
    await user.click(screen.getByRole("button", { name: "Remove link" }));
    await waitFor(() =>
      expect(onChange).toHaveBeenLastCalledWith(expect.not.stringContaining("href=")),
    );
    await user.click(screen.getByRole("button", { name: "Link" }));
    await user.clear(screen.getByLabelText("Link address"));
    await user.click(screen.getByRole("button", { name: "Apply link" }));
    expect(screen.queryByLabelText("Link address")).not.toBeInTheDocument();
  });

  it("switches to the HTML source and back", async () => {
    const user = userEvent.setup();
    const onChange = renderEditor();
    await screen.findByText("Hello world");
    await user.click(screen.getByRole("button", { name: "HTML source" }));
    const source = screen.getByRole("textbox", { name: "Body HTML source" });
    expect(source).toHaveValue("<p>Hello world</p>");
    expect(screen.getByRole("button", { name: "Bold" })).toBeDisabled();
    await user.clear(source);
    await user.type(source, "<h2>New</h2>");
    expect(onChange).toHaveBeenLastCalledWith("<h2>New</h2>");
    await user.click(screen.getByRole("button", { name: "HTML source" }));
    expect(await screen.findByRole("heading", { name: "New" })).toBeInTheDocument();
  });
});
