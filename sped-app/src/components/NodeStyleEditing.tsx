/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import './NodeStyleEditing.scss';
import { observer } from 'mobx-react-lite';
import { useContentStore } from '../stores/StoreContext.ts';
import type { TreeNode } from '../interfaces/TreeNode.ts';
import { PALETTE, SPACES, VALIGNS, parseNodeStyle, withStyleOption } from '../style/nodeStyle.ts';
import type { StyleOption } from '../style/nodeStyle.ts';

interface NodeStyleEditingProps {
    node: TreeNode;
    options: readonly StyleOption[];
}

const LABELS: Record<StyleOption, string> = {
    bg: 'Background',
    color: 'Text colour',
    padding: 'Padding',
    margin: 'Margin (above and below)',
    valign: 'Vertical position of the content',
};

const CHOICES = { padding: SPACES, margin: SPACES, valign: VALIGNS };

// Style section of the edit dialog: changes apply live and are saved or cancelled with the edit.
const NodeStyleEditing = observer(({ node, options }: NodeStyleEditingProps) => {
    const contentStore = useContentStore();
    const style = parseNodeStyle(node.props?.style);

    const change = (option: StyleOption, value: string | undefined) => {
        const next = withStyleOption(style, option, value);
        contentStore.updateNodeProps(node.id, { style: Object.keys(next).length > 0 ? next : undefined });
    };

    return (
        <fieldset className="nodeStyle">
            <legend>Style</legend>
            {options.map((option) => (
                <div key={option} className="nodeStyle__row">
                    <span className="nodeStyle__label" id={`${node.id}-${option}`}>{LABELS[option]}</span>
                    {option === 'bg' || option === 'color' ? (
                        <div className="nodeStyle__swatches" role="group" aria-labelledby={`${node.id}-${option}`}>
                            <button type="button" className="nodeStyle__swatch nodeStyle__swatch--none" title="None"
                                aria-pressed={style[option] === undefined} onClick={() => { change(option, undefined); }}>
                                ∅
                            </button>
                            {PALETTE.map((name) => (
                                <button key={name} type="button" className="nodeStyle__swatch" title={name}
                                    style={{ background: `var(--pal-${name})`, color: `var(--pal-${name}-on)` }}
                                    aria-pressed={style[option] === name} onClick={() => { change(option, name); }}>
                                    A
                                </button>
                            ))}
                        </div>
                    ) : (
                        <select aria-labelledby={`${node.id}-${option}`} value={style[option] ?? ''}
                            onChange={(event) => { change(option, event.target.value || undefined); }}>
                            <option value="">Default</option>
                            {CHOICES[option].map((choice) => <option key={choice} value={choice}>{choice}</option>)}
                        </select>
                    )}
                </div>
            ))}
        </fieldset>
    );
});

export default NodeStyleEditing;
