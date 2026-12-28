/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './EditorMenu.scss';
import { lazy, Suspense, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import { observer } from 'mobx-react-lite';
import { useStores } from '../stores/StoreContext.ts';
import type { HeadingLevel } from '../interfaces/EditorAdapter.ts';
import {
    AlignCenter,
    AlignJustify,
    AlignLeft,
    AlignRight,
    Bold,
    Code,
    Italic,
    Link as LinkIcon,
    List,
    ListOrdered,
    Quote,
    Redo2,
    Strikethrough,
    Subscript,
    Superscript,
    Type,
    Undo2,
    Underline,
} from './icons';

const LinkDialog = lazy(() => import('./LinkDialog.tsx'));

// Web-safe font families offered in the font select, in display order.
const FONT_FAMILIES = [
    'Arial',
    'Verdana',
    'Tahoma',
    'Trebuchet MS',
    'Segoe UI',
    'Georgia',
    'Times New Roman',
    'Garamond',
    'Palatino Linotype',
    'Courier New',
    'Consolas',
    'Impact',
];

const ICON_SIZE = 16;

interface IconButtonProps {
    title: string;
    active: boolean;
    disabled?: boolean;
    icon: ReactNode;
    onClick: () => void;
}

const IconButton = ({ title, active, disabled, icon, onClick }: IconButtonProps) => (
    <button
        type="button"
        className={active ? 'editorIcon active' : 'editorIcon'}
        title={title}
        aria-pressed={active}
        disabled={disabled}
        onClick={onClick}
    >
        {icon}
    </button>
);

// A presentational formatting bar for the text editor.
// Holds no formatting logic itself: it reads the active state from
// FormattingStore and forwards the user's choices to it, which in
// turn drives the registered EditorAdapter.
const EditorMenu = observer(() => {

    const { formatStore } = useStores();
    const { state } = formatStore;
    const [linking, setLinking] = useState(false);

    const onHeadingChange = (event: ChangeEvent<HTMLSelectElement>) => {
        const value = event.target.value;
        formatStore.setHeading(value === 'p' ? 0 : (Number(value.slice(1)) as HeadingLevel));
    };

    const onFontChange = (event: ChangeEvent<HTMLSelectElement>) => {
        formatStore.setFontFamily(event.target.value);
    };

    return (
        <div className="editorMenu">
            <div className="editorMenuRow">
                <select
                    className="editorSelect"
                    title="Paragraph style"
                    value={state.heading === 0 ? 'p' : 'h' + String(state.heading)}
                    onChange={onHeadingChange}
                >
                    <option value="p">Standard text</option>
                    <option value="h1">Heading 1</option>
                    <option value="h2">Heading 2</option>
                    <option value="h3">Heading 3</option>
                    <option value="h4">Heading 4</option>
                    <option value="h5">Heading 5</option>
                    <option value="h6">Heading 6</option>
                </select>
                <span className="editorFontPicker">
                    <Type size={ICON_SIZE} className="editorFontIcon" />
                    <select
                        className="editorSelect"
                        title="Font"
                        value={state.fontFamily ?? ''}
                        onChange={onFontChange}
                    >
                        <option value="">Default</option>
                        {FONT_FAMILIES.map((font) => (
                            <option key={font} value={font}>{font}</option>
                        ))}
                    </select>
                </span>
            </div>
            <div className="editorMenuRow">
                <IconButton title="Bold" active={state.bold} icon={<Bold size={ICON_SIZE} />} onClick={() => { formatStore.toggleBold(); }} />
                <IconButton title="Italic" active={state.italic} icon={<Italic size={ICON_SIZE} />} onClick={() => { formatStore.toggleItalic(); }} />
                <IconButton title="Underline" active={state.underline} icon={<Underline size={ICON_SIZE} />} onClick={() => { formatStore.toggleUnderline(); }} />
                <IconButton title="Strikethrough" active={state.strike} icon={<Strikethrough size={ICON_SIZE} />} onClick={() => { formatStore.toggleStrike(); }} />
                <span className="editorSeparator" />
                <IconButton title="Blockquote" active={state.blockquote} icon={<Quote size={ICON_SIZE} />} onClick={() => { formatStore.toggleBlockquote(); }} />
                <IconButton title="Inline code" active={state.code} icon={<Code size={ICON_SIZE} />} onClick={() => { formatStore.toggleCode(); }} />
                <span className="editorSeparator" />
                <IconButton title="Bulleted list" active={state.bulletList} icon={<List size={ICON_SIZE} />} onClick={() => { formatStore.toggleBulletList(); }} />
                <IconButton title="Numbered list" active={state.orderedList} icon={<ListOrdered size={ICON_SIZE} />} onClick={() => { formatStore.toggleOrderedList(); }} />
                <span className="editorSeparator" />
                <IconButton title="Align left" active={state.alignment === 'left'} icon={<AlignLeft size={ICON_SIZE} />} onClick={() => { formatStore.setAlignment('left'); }} />
                <IconButton title="Align center" active={state.alignment === 'center'} icon={<AlignCenter size={ICON_SIZE} />} onClick={() => { formatStore.setAlignment('center'); }} />
                <IconButton title="Align right" active={state.alignment === 'right'} icon={<AlignRight size={ICON_SIZE} />} onClick={() => { formatStore.setAlignment('right'); }} />
                <IconButton title="Justify" active={state.alignment === 'justify'} icon={<AlignJustify size={ICON_SIZE} />} onClick={() => { formatStore.setAlignment('justify'); }} />
                <span className="editorSeparator" />
                <IconButton title="Link" active={state.link !== null} disabled={!state.canLink} icon={<LinkIcon size={ICON_SIZE} />} onClick={() => { setLinking(true); }} />
                <span className="editorSeparator" />
                <IconButton title="Subscript" active={state.subscript} icon={<Subscript size={ICON_SIZE} />} onClick={() => { formatStore.toggleSubscript(); }} />
                <IconButton title="Superscript" active={state.superscript} icon={<Superscript size={ICON_SIZE} />} onClick={() => { formatStore.toggleSuperscript(); }} />
                <span className="editorSeparator" />
                <IconButton title="Undo" active={false} icon={<Undo2 size={ICON_SIZE} />} onClick={() => { formatStore.undo(); }} />
                <IconButton title="Redo" active={false} icon={<Redo2 size={ICON_SIZE} />} onClick={() => { formatStore.redo(); }} />
            </div>
            {linking && (
                <Suspense fallback={null}>
                    <LinkDialog
                        href={state.link}
                        onSave={(href) => { formatStore.setLink(href); setLinking(false); }}
                        onRemove={() => { formatStore.unsetLink(); setLinking(false); }}
                        onClose={() => { setLinking(false); }}
                    />
                </Suspense>
            )}
        </div>
    );
});

export default EditorMenu;
