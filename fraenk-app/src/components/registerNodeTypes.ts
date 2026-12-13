import { registerNodeType } from './nodeRegistry.ts';
import Section from './Section.tsx';
import Text from './Text.tsx';

// The single place where node types are connected to their components.
// Adding a node type = implement the component + one line here + extend NODE_TYPES.
registerNodeType('text', { component: Text, label: 'Text' });
registerNodeType('section', { component: Section, label: 'Section' });
