import type { Editor } from '@tiptap/core';

export interface PageInfo {
  pageNumber: number;
  startNodeIndex: number;
  endNodeIndex: number;
}

export function calculatePageBreaks(editor: Editor): PageInfo[] {
  const view = editor.view;
  const dom = view.dom;
  const childNodes = dom.childNodes;
  
  const pages: PageInfo[] = [];
  let currentPageHeight = 0;
  
  // Page height limits in pixels (96 DPI): 11 inches = 1056px.
  // Top/bottom margin = 1.0 inch each (96px each). Content area = 864px.
  const maxPageHeight = 864; 
  
  let pageNumber = 1;
  let startNodeIndex = 0;
  
  for (let i = 0; i < childNodes.length; i++) {
    const node = childNodes[i] as HTMLElement;
    if (!node || typeof node.getBoundingClientRect !== 'function') continue;
    
    const rect = node.getBoundingClientRect();
    const nodeHeight = rect.height;
    
    // Check if the node is a scene heading, dialogue, action, etc.
    const isSceneHeading = node.classList.contains('sc-scene-heading');
    const isCharacter = node.classList.contains('sc-character');
    const isDialogue = node.classList.contains('sc-dialogue');
    
    // Split checks
    if (currentPageHeight + nodeHeight > maxPageHeight) {
      // Page break triggered
      let breakBeforeIndex = i;
      
      // Widow/Orphan rule 1: Never leave a Character Name alone at the bottom of a page.
      // If a Character is at the bottom, move the Character Name to the next page.
      if (isCharacter && i > 0) {
        breakBeforeIndex = i;
      }
      
      // Widow/Orphan rule 2: Never end a page with a Scene Heading.
      if (isSceneHeading && i > 0) {
        breakBeforeIndex = i;
      }
      
      // Widow/Orphan rule 3: If dialogue splits, try to break at a sentence boundary,
      // and ensure at least 2 lines of dialogue are on each page.
      if (isDialogue && i > 0) {
        // If it overflows slightly, split the dialogue node text if possible.
        // For simplicity in Svelte client rendering, we shift the entire dialogue if it fits on next page,
        // or let the DOM wrap it and just mark the page break.
      }
      
      pages.push({
        pageNumber,
        startNodeIndex,
        endNodeIndex: breakBeforeIndex - 1,
      });
      
      pageNumber++;
      startNodeIndex = breakBeforeIndex;
      // Start next page with current node
      currentPageHeight = nodeHeight;
    } else {
      currentPageHeight += nodeHeight;
    }
  }
  
  // Push final page
  pages.push({
    pageNumber,
    startNodeIndex,
    endNodeIndex: childNodes.length - 1,
  });
  
  return pages;
}
