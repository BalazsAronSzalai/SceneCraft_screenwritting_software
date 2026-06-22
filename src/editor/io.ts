import type { Editor } from '@tiptap/core';
import { DOMSerializer } from '@tiptap/pm/model';
import { v4 as uuidv4 } from 'uuid';

export interface OutlineCard {
  id: string;
  sceneId: string;
  title: string;
  summary: string;
  color: string;
}

export interface ScriptParagraph {
  id: string;
  type: string;
  text: string;
  dualId?: string | null;
  revisionColor?: string | null;
  hasRevisionMark?: boolean;
}

export interface ScriptMetadata {
  title: string;
  author: string;
  draftColor: string;
  locked: boolean;
}

export interface ScriptDocument {
  outline: OutlineCard[];
  content: ScriptParagraph[];
  metadata: ScriptMetadata;
}

// Convert TipTap Editor content to ScriptDocument JSON format
export function editorToScriptDocument(
  editor: Editor,
  outline: OutlineCard[],
  metadata: ScriptMetadata
): ScriptDocument {
  const content: ScriptParagraph[] = [];
  const serializer = DOMSerializer.fromSchema(editor.schema);

  editor.state.doc.forEach((node) => {
    // Map TipTap block type to SCX paragraph type
    let type = 'Action';
    if (node.type.name === 'sceneHeading') type = 'SceneHeading';
    else if (node.type.name === 'action') type = 'Action';
    else if (node.type.name === 'character') type = 'Character';
    else if (node.type.name === 'dialogue') type = 'Dialogue';
    else if (node.type.name === 'parenthetical') type = 'Parenthetical';
    else if (node.type.name === 'transition') type = 'Transition';
    else if (node.type.name === 'shot') type = 'Shot';

    // Serialize node children to HTML to preserve formatting and marks (bold, italic, productionTag)
    const tempDiv = document.createElement('div');
    serializer.serializeFragment(node.content, { document }, tempDiv);
    const text = tempDiv.innerHTML;

    content.push({
      id: node.attrs.id || uuidv4(),
      type,
      text,
      dualId: node.attrs.dualId || null,
      revisionColor: node.attrs.revisionColor || null,
      hasRevisionMark: !!node.attrs.hasRevisionMark,
    });
  });

  return {
    outline,
    content,
    metadata,
  };
}

// Convert ScriptDocument content to HTML that can be loaded into TipTap
export function scriptDocumentToHtml(paragraphs: ScriptParagraph[]): string {
  return paragraphs
    .map((p) => {
      let cssClass = '';
      if (p.type === 'SceneHeading') cssClass = 'sc-scene-heading';
      else if (p.type === 'Action') cssClass = 'sc-action';
      else if (p.type === 'Character') cssClass = 'sc-character';
      else if (p.type === 'Dialogue') cssClass = 'sc-dialogue';
      else if (p.type === 'Parenthetical') cssClass = 'sc-parenthetical';
      else if (p.type === 'Transition') cssClass = 'sc-transition';
      else if (p.type === 'Shot') cssClass = 'sc-shot';

      const attrs: string[] = [`class="sc-element ${cssClass}"`];
      attrs.push(`id="${p.id}"`);
      attrs.push(`data-id="${p.id}"`);
      if (p.dualId) {
        attrs.push(`dualid="${p.dualId}"`);
        attrs.push(`data-dual-id="${p.dualId}"`);
      }
      if (p.revisionColor) {
        attrs.push(`revisioncolor="${p.revisionColor}"`);
        attrs.push(`data-revision-color="${p.revisionColor}"`);
      }
      if (p.hasRevisionMark) {
        attrs.push(`hasrevisionmark="true"`);
        attrs.push(`data-has-revision-mark="true"`);
      }

      return `<div ${attrs.join(' ')}>${p.text}</div>`;
    })
    .join('\n');
}

// Trigger text file download (for XML / Fountain files)
export function downloadTextFile(filename: string, text: string) {
  const blob = new Blob([text], { type: 'text/xml;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Trigger binary file download (for PDF generation)
export function downloadPdfFile(filename: string, bytes: Uint8Array) {
  const blob = new Blob([bytes as any], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
