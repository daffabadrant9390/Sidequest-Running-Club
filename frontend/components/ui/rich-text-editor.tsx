"use client";

import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Code2,
  CornerDownLeft,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Underline as UnderlineIcon,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { useId, useState } from "react";

import { joinClassNames } from "@/lib/class-names";

import { Button } from "./button";

interface RichTextEditorProps {
  label: string;
  /** The HTML to start with. Changing it later does not replace what the person has typed. */
  value: string;
  onChange: (html: string) => void;
  errorMessage?: string | undefined;
  hint?: string | undefined;
}

interface ToolbarButtonProps {
  label: string;
  Icon: LucideIcon;
  isActive?: boolean;
  isDisabled?: boolean;
  onPress: () => void;
}

function ToolbarButton({
  label,
  Icon,
  isActive = false,
  isDisabled = false,
  onPress,
}: ToolbarButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={isActive}
      disabled={isDisabled}
      // Keeps the text selection in the editor when a toolbar button is pressed.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onPress}
      className={joinClassNames(
        "flex size-10 cursor-pointer items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        isActive ? "bg-accent text-accent-foreground" : "hover:bg-soft-surface",
      )}
    >
      <Icon aria-hidden="true" className="size-4" />
    </button>
  );
}

function Divider() {
  return <span aria-hidden="true" className="mx-1 h-6 w-px bg-border" />;
}

function LinkBar({ editor, onDone }: { editor: Editor; onDone: () => void }) {
  const [address, setAddress] = useState<string>(
    (editor.getAttributes("link").href as string | undefined) ?? "https://",
  );

  const applyLink = () => {
    const trimmedAddress = address.trim();
    if (trimmedAddress === "" || trimmedAddress === "https://") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      editor.chain().focus().extendMarkRange("link").setLink({ href: trimmedAddress }).run();
    }
    onDone();
  };

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border bg-soft-surface/60 p-2">
      <input
        aria-label="Link address"
        value={address}
        onChange={(event) => setAddress(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            applyLink();
          }
        }}
        placeholder="https://example.com"
        className="min-h-10 min-w-0 flex-1 rounded-(--radius-input) border border-border bg-card px-3 text-[15px]"
      />
      <Button size="small" onClick={applyLink}>
        Apply link
      </Button>
      <Button
        size="small"
        variant="ghost"
        onClick={() => {
          editor.chain().focus().extendMarkRange("link").unsetLink().run();
          onDone();
        }}
      >
        Remove link
      </Button>
    </div>
  );
}

/**
 * A rich text editor for legal pages. It writes clean HTML (bold, italic, headings, lists, links,
 * quotes) and can switch to the raw HTML for people who want to paste or fine-tune markup.
 */
export function RichTextEditor({
  label,
  value,
  onChange,
  errorMessage,
  hint,
}: RichTextEditorProps) {
  const fieldId = useId();
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  const [isSourceMode, setIsSourceMode] = useState(false);
  const [isLinkBarOpen, setIsLinkBarOpen] = useState(false);
  const [sourceHtml, setSourceHtml] = useState(value);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true },
      }),
    ],
    content: value,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        id: fieldId,
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
        class: "rich-text px-4 py-3",
      },
    },
    onUpdate: ({ editor: updatedEditor }) => onChange(updatedEditor.getHTML()),
  });

  const activeFormats = useEditorState({
    editor,
    selector: ({ editor: currentEditor }) => ({
      bold: currentEditor?.isActive("bold") ?? false,
      italic: currentEditor?.isActive("italic") ?? false,
      underline: currentEditor?.isActive("underline") ?? false,
      heading2: currentEditor?.isActive("heading", { level: 2 }) ?? false,
      heading3: currentEditor?.isActive("heading", { level: 3 }) ?? false,
      bulletList: currentEditor?.isActive("bulletList") ?? false,
      orderedList: currentEditor?.isActive("orderedList") ?? false,
      blockquote: currentEditor?.isActive("blockquote") ?? false,
      link: currentEditor?.isActive("link") ?? false,
      canUndo: currentEditor?.can().undo() ?? false,
      canRedo: currentEditor?.can().redo() ?? false,
    }),
  });

  const toggleSourceMode = () => {
    if (editor === null) {
      return;
    }
    if (isSourceMode) {
      editor.commands.setContent(sourceHtml);
      onChange(editor.getHTML());
    } else {
      setSourceHtml(editor.getHTML());
      setIsLinkBarOpen(false);
    }
    setIsSourceMode(!isSourceMode);
  };

  const describedBy = [hint ? hintId : null, errorMessage ? errorId : null]
    .filter(Boolean)
    .join(" ");
  const run = (command: (chain: ReturnType<Editor["chain"]>) => ReturnType<Editor["chain"]>) => {
    if (editor !== null) {
      command(editor.chain().focus()).run();
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <div
        aria-describedby={describedBy || undefined}
        className={joinClassNames(
          "rich-text-editor overflow-hidden rounded-(--radius-input) border bg-card",
          errorMessage ? "border-accent" : "border-border",
        )}
      >
        <div
          role="toolbar"
          aria-label={`${label} formatting`}
          className="flex flex-wrap items-center gap-0.5 border-b border-border p-1.5"
        >
          <ToolbarButton
            label="Bold"
            Icon={Bold}
            isActive={activeFormats?.bold ?? false}
            isDisabled={isSourceMode}
            onPress={() => run((chain) => chain.toggleBold())}
          />
          <ToolbarButton
            label="Italic"
            Icon={Italic}
            isActive={activeFormats?.italic ?? false}
            isDisabled={isSourceMode}
            onPress={() => run((chain) => chain.toggleItalic())}
          />
          <ToolbarButton
            label="Underline"
            Icon={UnderlineIcon}
            isActive={activeFormats?.underline ?? false}
            isDisabled={isSourceMode}
            onPress={() => run((chain) => chain.toggleUnderline())}
          />
          <Divider />
          <ToolbarButton
            label="Heading 2"
            Icon={Heading2}
            isActive={activeFormats?.heading2 ?? false}
            isDisabled={isSourceMode}
            onPress={() => run((chain) => chain.toggleHeading({ level: 2 }))}
          />
          <ToolbarButton
            label="Heading 3"
            Icon={Heading3}
            isActive={activeFormats?.heading3 ?? false}
            isDisabled={isSourceMode}
            onPress={() => run((chain) => chain.toggleHeading({ level: 3 }))}
          />
          <Divider />
          <ToolbarButton
            label="Bulleted list"
            Icon={List}
            isActive={activeFormats?.bulletList ?? false}
            isDisabled={isSourceMode}
            onPress={() => run((chain) => chain.toggleBulletList())}
          />
          <ToolbarButton
            label="Numbered list"
            Icon={ListOrdered}
            isActive={activeFormats?.orderedList ?? false}
            isDisabled={isSourceMode}
            onPress={() => run((chain) => chain.toggleOrderedList())}
          />
          <ToolbarButton
            label="Quote"
            Icon={Quote}
            isActive={activeFormats?.blockquote ?? false}
            isDisabled={isSourceMode}
            onPress={() => run((chain) => chain.toggleBlockquote())}
          />
          <ToolbarButton
            label="Link"
            Icon={Link2}
            isActive={activeFormats?.link ?? false}
            isDisabled={isSourceMode}
            onPress={() => setIsLinkBarOpen(!isLinkBarOpen)}
          />
          <ToolbarButton
            label="Line break"
            Icon={CornerDownLeft}
            isDisabled={isSourceMode}
            onPress={() => run((chain) => chain.setHardBreak())}
          />
          <Divider />
          <ToolbarButton
            label="Undo"
            Icon={Undo2}
            isDisabled={isSourceMode || !(activeFormats?.canUndo ?? false)}
            onPress={() => run((chain) => chain.undo())}
          />
          <ToolbarButton
            label="Redo"
            Icon={Redo2}
            isDisabled={isSourceMode || !(activeFormats?.canRedo ?? false)}
            onPress={() => run((chain) => chain.redo())}
          />
          <span className="ml-auto" />
          <button
            type="button"
            aria-pressed={isSourceMode}
            onClick={toggleSourceMode}
            className={joinClassNames(
              "flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors",
              isSourceMode ? "bg-accent text-accent-foreground" : "hover:bg-soft-surface",
            )}
          >
            <Code2 aria-hidden="true" className="size-4" />
            HTML source
          </button>
        </div>
        {isLinkBarOpen && editor !== null && !isSourceMode ? (
          <LinkBar editor={editor} onDone={() => setIsLinkBarOpen(false)} />
        ) : null}
        {isSourceMode ? (
          <textarea
            aria-label={`${label} HTML source`}
            value={sourceHtml}
            spellCheck={false}
            onChange={(event) => {
              setSourceHtml(event.target.value);
              onChange(event.target.value);
            }}
            className="block min-h-72 w-full resize-y bg-transparent px-4 py-3 font-mono text-sm outline-none"
          />
        ) : (
          <EditorContent editor={editor} />
        )}
      </div>
      {hint ? (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {errorMessage ? (
        <p id={errorId} role="alert" className="text-sm text-accent">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
