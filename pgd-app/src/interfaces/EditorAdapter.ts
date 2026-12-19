// The contract between the formatting UI (EditorMenu, FormattingStore)
// and the concrete editor engine. UI code depends on this interface
// only and never on TipTap directly, so the editor can be swapped
// without touching the menu or the store.

export type Alignment = 'left' | 'center' | 'right' | 'justify';

// 0 = standard paragraph, 1..6 = heading levels.
export type HeadingLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6;

// A point-in-time snapshot of the formatting at the editor's selection.
export interface FormatState {
    bold: boolean;
    italic: boolean;
    underline: boolean;
    strike: boolean;
    code: boolean;
    blockquote: boolean;
    bulletList: boolean;
    orderedList: boolean;
    subscript: boolean;
    superscript: boolean;
    alignment: Alignment;
    heading: HeadingLevel;
    fontFamily: string | null;
}

export interface EditorAdapter {
    getState(): FormatState;

    toggleBold(): void;
    toggleItalic(): void;
    toggleUnderline(): void;
    toggleStrike(): void;
    toggleCode(): void;
    toggleBlockquote(): void;
    toggleBulletList(): void;
    toggleOrderedList(): void;
    toggleSubscript(): void;
    toggleSuperscript(): void;

    setAlignment(alignment: Alignment): void;
    setHeading(level: HeadingLevel): void;

    // Empty string means "reset to the default font".
    setFontFamily(font: string): void;

    undo(): void;
    redo(): void;
}
