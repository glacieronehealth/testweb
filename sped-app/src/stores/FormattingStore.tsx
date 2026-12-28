/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { makeAutoObservable } from 'mobx';
import type { Alignment, EditorAdapter, FormatState, HeadingLevel } from '../interfaces/EditorAdapter.ts';

const defaultState: FormatState = {
    bold: false,
    italic: false,
    underline: false,
    strike: false,
    code: false,
    blockquote: false,
    bulletList: false,
    orderedList: false,
    subscript: false,
    superscript: false,
    alignment: 'left',
    heading: 0,
    fontFamily: null,
    link: null,
    canLink: false,
};

// Owns the observable state of the text formatting at the editor's
// selection and forwards the user's formatting commands to the
// currently registered EditorAdapter. Holds no TipTap specifics.
export class FormattingStore {
    state: FormatState = { ...defaultState };

    private adapter: EditorAdapter | null = null;

    constructor() {
        makeAutoObservable(this);
    }

    register(adapter: EditorAdapter) {
        this.adapter = adapter;
        this.refresh();
    }

    unregister(adapter: EditorAdapter) {
        if (this.adapter !== adapter) {
            return;
        }
        this.adapter = null;
        this.state = { ...defaultState };
    }

    // Re-read the state from the editor. Called on selection changes,
    // after content updates and after each command.
    refresh() {
        if (this.adapter !== null) {
            this.state = this.adapter.getState();
        }
    }

    private act(action: (adapter: EditorAdapter) => void) {
        if (this.adapter === null) {
            return;
        }
        action(this.adapter);
        this.refresh();
    }

    toggleBold() { this.act((a) => { a.toggleBold(); }); }
    toggleItalic() { this.act((a) => { a.toggleItalic(); }); }
    toggleUnderline() { this.act((a) => { a.toggleUnderline(); }); }
    toggleStrike() { this.act((a) => { a.toggleStrike(); }); }
    toggleCode() { this.act((a) => { a.toggleCode(); }); }
    toggleBlockquote() { this.act((a) => { a.toggleBlockquote(); }); }
    toggleBulletList() { this.act((a) => { a.toggleBulletList(); }); }
    toggleOrderedList() { this.act((a) => { a.toggleOrderedList(); }); }
    toggleSubscript() { this.act((a) => { a.toggleSubscript(); }); }
    toggleSuperscript() { this.act((a) => { a.toggleSuperscript(); }); }

    setAlignment(alignment: Alignment) { this.act((a) => { a.setAlignment(alignment); }); }
    setHeading(level: HeadingLevel) { this.act((a) => { a.setHeading(level); }); }
    setFontFamily(font: string) { this.act((a) => { a.setFontFamily(font); }); }

    setLink(href: string) { this.act((a) => { a.setLink(href); }); }
    unsetLink() { this.act((a) => { a.unsetLink(); }); }

    undo() { this.act((a) => { a.undo(); }); }
    redo() { this.act((a) => { a.redo(); }); }
}
