import { Node, Mark } from '@tiptap/core';
import { v4 as uuidv4 } from 'uuid';

const commonAttributes = () => ({
  id: {
    default: () => uuidv4(),
    parseHTML: (element: HTMLElement) => element.getAttribute('id') || element.getAttribute('data-id') || uuidv4(),
    renderHTML: (attributes: any) => {
      if (!attributes.id) return {};
      return { id: attributes.id, 'data-id': attributes.id };
    }
  },
  revisionColor: {
    default: null,
    parseHTML: (element: HTMLElement) => element.getAttribute('revisioncolor') || element.getAttribute('data-revision-color') || element.getAttribute('revision-color'),
    renderHTML: (attributes: any) => {
      if (!attributes.revisionColor) return {};
      return {
        revisioncolor: attributes.revisionColor,
        'data-revision-color': attributes.revisionColor
      };
    }
  },
  hasRevisionMark: {
    default: false,
    parseHTML: (element: HTMLElement) => {
      const val = element.getAttribute('hasrevisionmark') || element.getAttribute('data-has-revision-mark') || element.getAttribute('has-revision-mark');
      return val === 'true' || val === '';
    },
    renderHTML: (attributes: any) => {
      if (!attributes.hasRevisionMark) return {};
      return {
        hasrevisionmark: 'true',
        'data-has-revision-mark': 'true'
      };
    }
  },
  dualId: {
    default: null,
    parseHTML: (element: HTMLElement) => element.getAttribute('dualid') || element.getAttribute('data-dual-id') || element.getAttribute('dual-id'),
    renderHTML: (attributes: any) => {
      if (!attributes.dualId) return {};
      return {
        dualid: attributes.dualId,
        'data-dual-id': attributes.dualId
      };
    }
  }
});

export const SceneHeading = Node.create({
  name: 'sceneHeading',
  group: 'block',
  content: 'inline*',
  defining: true,
  addAttributes() {
    return commonAttributes();
  },
  parseHTML() {
    return [{ tag: 'div.sc-scene-heading' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', { class: 'sc-element sc-scene-heading', ...HTMLAttributes }, 0];
  },
  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        return editor.commands.insertContent({ type: 'action', content: [] });
      },
    };
  },
});

export const Action = Node.create({
  name: 'action',
  group: 'block',
  content: 'inline*',
  defining: true,
  addAttributes() {
    return commonAttributes();
  },
  parseHTML() {
    return [{ tag: 'div.sc-action' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', { class: 'sc-element sc-action', ...HTMLAttributes }, 0];
  },
  addKeyboardShortcuts() {
    return {
      Tab: ({ editor }) => {
        const { selection } = editor.state;
        const { from } = selection;
        editor.commands.setNodeSelection(from);
        return editor.commands.toggleNode('character', 'paragraph');
      },
    };
  },
});

export const Character = Node.create({
  name: 'character',
  group: 'block',
  content: 'inline*',
  defining: true,
  addAttributes() {
    return commonAttributes();
  },
  parseHTML() {
    return [{ tag: 'div.sc-character' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', { class: 'sc-element sc-character', ...HTMLAttributes }, 0];
  },
  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        return editor.commands.insertContent({ type: 'dialogue', content: [] });
      },
    };
  },
});

export const Dialogue = Node.create({
  name: 'dialogue',
  group: 'block',
  content: 'inline*',
  defining: true,
  addAttributes() {
    return commonAttributes();
  },
  parseHTML() {
    return [{ tag: 'div.sc-dialogue' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', { class: 'sc-element sc-dialogue', ...HTMLAttributes }, 0];
  },
  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        return editor.commands.insertContent({ type: 'action', content: [] });
      },
      Tab: ({ editor }) => {
        const { selection } = editor.state;
        const { from } = selection;
        editor.commands.setNodeSelection(from);
        return editor.commands.toggleNode('parenthetical', 'paragraph');
      },
    };
  },
});

export const Parenthetical = Node.create({
  name: 'parenthetical',
  group: 'block',
  content: 'inline*',
  defining: true,
  addAttributes() {
    return commonAttributes();
  },
  parseHTML() {
    return [{ tag: 'div.sc-parenthetical' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', { class: 'sc-element sc-parenthetical', ...HTMLAttributes }, 0];
  },
  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        return editor.commands.insertContent({ type: 'dialogue', content: [] });
      },
    };
  },
});

export const Transition = Node.create({
  name: 'transition',
  group: 'block',
  content: 'inline*',
  defining: true,
  addAttributes() {
    return commonAttributes();
  },
  parseHTML() {
    return [{ tag: 'div.sc-transition' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', { class: 'sc-element sc-transition', ...HTMLAttributes }, 0];
  },
  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        return editor.commands.insertContent({ type: 'sceneHeading', content: [] });
      },
    };
  },
});

export const Shot = Node.create({
  name: 'shot',
  group: 'block',
  content: 'inline*',
  defining: true,
  addAttributes() {
    return commonAttributes();
  },
  parseHTML() {
    return [{ tag: 'div.sc-shot' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', { class: 'sc-element sc-shot', ...HTMLAttributes }, 0];
  },
  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        return editor.commands.insertContent({ type: 'action', content: [] });
      },
    };
  },
});

export const ProductionTag = Mark.create({
  name: 'productionTag',
  addAttributes() {
    return {
      type: { default: 'prop' }, // prop, costume, vehicle, sfx
      id: { default: null },
    };
  },
  parseHTML() {
    return [{ tag: 'span.sc-tag' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', { class: `sc-tag sc-tag-${HTMLAttributes.type || 'prop'}`, ...HTMLAttributes }, 0];
  },
});

