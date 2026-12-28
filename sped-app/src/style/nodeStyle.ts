/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */

// Per-node styling: `props.style` stores names and preset steps, never raw CSS. The names are
// mapped to CSS custom properties (defined in index.css) so that themes and dark mode stay in
// one place. Pure logic; the mapping to the DOM is done by NodeFrame.

// Named colours; `--pal-<name>` (and `--pal-<name>-on`, a matching text colour) are defined in index.css.
export const PALETTE = ['light', 'muted', 'accent', 'accent-soft', 'dark', 'warning', 'success'] as const;
export const SPACES = ['none', 's', 'm', 'l', 'xl'] as const;
export const VALIGNS = ['top', 'center', 'bottom'] as const;

export type PaletteName = (typeof PALETTE)[number];
export type SpaceName = (typeof SPACES)[number];
export type VAlign = (typeof VALIGNS)[number];

// Which options a node type offers.
export type StyleOption = 'bg' | 'color' | 'padding' | 'margin' | 'valign';

export interface NodeStyle {
    bg?: PaletteName;
    // Text colour; if only a background is set, the matching `-on` colour is used.
    color?: PaletteName;
    // Padding on all sides.
    padding?: SpaceName;
    // Vertical margin (above and below).
    margin?: SpaceName;
    valign?: VAlign;
}

const ALLOWED: Record<StyleOption, readonly string[]> = {
    bg: PALETTE,
    color: PALETTE,
    padding: SPACES,
    margin: SPACES,
    valign: VALIGNS,
};

const FLEX_ALIGN: Record<VAlign, string> = { top: 'flex-start', center: 'center', bottom: 'flex-end' };

// Lenient: unknown keys and values are dropped, never thrown on.
export function parseNodeStyle(value: unknown): NodeStyle {
    const style: Record<string, string> = {};
    if (typeof value === 'object' && value !== null) {
        for (const [option, allowed] of Object.entries(ALLOWED)) {
            const entry = (value as Record<string, unknown>)[option];
            if (typeof entry === 'string' && allowed.includes(entry)) style[option] = entry;
        }
    }
    return style;
}

// Returns a new style; `undefined` removes the option.
export function withStyleOption(style: NodeStyle, option: StyleOption, value: string | undefined): NodeStyle {
    const next: Record<string, string> = Object.fromEntries(
        Object.entries(style).filter(([key]) => key !== option),
    );
    if (value !== undefined && ALLOWED[option].includes(value)) next[option] = value;
    return next;
}

export interface StyleAttributes {
    classNames: string[];
    // CSS custom properties consumed by NodeFrame.scss.
    vars: Record<string, string>;
}

export function styleAttributes(style: NodeStyle): StyleAttributes {
    const classNames: string[] = [];
    const vars: Record<string, string> = {};
    const textColor = style.color ?? (style.bg ? `${style.bg}-on` : undefined);

    if (style.bg) {
        classNames.push('node--bg');
        vars['--node-bg'] = `var(--pal-${style.bg})`;
    }
    if (textColor) {
        classNames.push('node--color');
        vars['--node-color'] = `var(--pal-${textColor})`;
    }
    if (style.padding) {
        classNames.push('node--padding');
        vars['--node-padding'] = `var(--space-${style.padding})`;
    }
    if (style.margin) {
        classNames.push('node--margin');
        vars['--node-margin'] = `var(--space-${style.margin})`;
    }
    if (style.valign) {
        classNames.push('node--valign');
        vars['--node-valign'] = FLEX_ALIGN[style.valign];
    }
    return { classNames, vars };
}
