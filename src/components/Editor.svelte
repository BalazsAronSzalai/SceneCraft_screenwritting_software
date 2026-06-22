<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { Editor } from '@tiptap/core';
  import StarterKit from '@tiptap/starter-kit';
  import { v4 as uuidv4 } from 'uuid';
  import {
    SceneHeading,
    Action,
    Character,
    Dialogue,
    Parenthetical,
    Transition,
    Shot,
    ProductionTag
  } from '../editor/schema';
  import { extractSmartTypeData, type SmartTypeSuggestions } from '../editor/smarttype';
  import * as Y from 'yjs';

  // Svelte 5 Runes for state
  let { 
    editor = $bindable(), 
    activeElement = $bindable('Action'),
    totalPages = $bindable(1),
    activePage = $bindable(1),
    focusMode = false,
    typewriterMode = false
  } = $props();

  let editorElement: HTMLDivElement;
  let smartTypeSuggestions = $state<SmartTypeSuggestions>({ characters: [], locations: [], extensions: [] });
  let ydoc = new Y.Doc();

  let showTagMenu = $state(false);
  let menuX = $state(0);
  let menuY = $state(0);

  // Apply focus-mode class reactively
  $effect(() => {
    if (editorElement) {
      if (focusMode) {
        editorElement.classList.add('focus-mode');
      } else {
        editorElement.classList.remove('focus-mode');
      }
    }
  });

  function applyProductionTag(type: string) {
    if (!editor) return;
    const tagId = uuidv4();
    editor
      .chain()
      .focus()
      .setMark('productionTag', { type, id: tagId })
      .run();
    showTagMenu = false;
  }

  function clearProductionTag() {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .unsetMark('productionTag')
      .run();
    showTagMenu = false;
  }

  onMount(() => {
    editor = new Editor({
      element: editorElement,
      extensions: [
        StarterKit,
        SceneHeading,
        Action,
        Character,
        Dialogue,
        Parenthetical,
        Transition,
        Shot,
        ProductionTag
      ],
      content: '<div class="sc-element sc-scene-heading" id="scene-1">INT. COFFEE SHOP - DAY</div><div class="sc-element sc-action" id="action-1">A writer sits at a table, staring blankly at a laptop screen.</div>',
      onTransaction: () => {
        // Force update the Svelte editor state reference
        editor = editor;
      },
      onUpdate: ({ editor: currentEditor }) => {
        // Recalculate autocomplete index lists
        smartTypeSuggestions = extractSmartTypeData(currentEditor);
        
        // Track formatting and current node type
        const { selection } = currentEditor.state;
        const fromPos = selection.$from;
        const currentType = fromPos.parent.type.name;
        if (currentType === 'sceneHeading') activeElement = 'Scene Heading';
        else if (currentType === 'action') activeElement = 'Action';
        else if (currentType === 'character') activeElement = 'Character';
        else if (currentType === 'dialogue') activeElement = 'Dialogue';
        else if (currentType === 'parenthetical') activeElement = 'Parenthetical';
        else if (currentType === 'transition') activeElement = 'Transition';
        else if (currentType === 'shot') activeElement = 'Shot';
        
        // Paginate dynamically
        paginate();
      },
      onSelectionUpdate: ({ editor: currentEditor }) => {
        // 1. Highlight active focus element
        const editorDom = editorElement.querySelector('.tiptap');
        if (editorDom) {
          editorDom.querySelectorAll('.active-focus').forEach(el => el.classList.remove('active-focus'));
          const { $from: fromPos } = currentEditor.state.selection;
          
          try {
            const blockStartPos = fromPos.before(1);
            const domNode = currentEditor.view.nodeDOM(blockStartPos) as HTMLElement;
            if (domNode) {
              domNode.classList.add('active-focus');
            }
          } catch (e) {
            // position might be out of range
          }
        }

        // 2. Typewriter scrolling
        if (typewriterMode) {
          const { $from: fromPos } = currentEditor.state.selection;
          try {
            const blockStartPos = fromPos.before(1);
            const domNode = currentEditor.view.nodeDOM(blockStartPos) as HTMLElement;
            if (domNode) {
              const workspace = editorElement.closest('.editor-workspace');
              if (workspace) {
                const rect = domNode.getBoundingClientRect();
                const workspaceRect = workspace.getBoundingClientRect();
                
                const elementCenter = rect.top + rect.height / 2;
                const workspaceCenter = workspaceRect.top + workspaceRect.height / 2;
                const offset = elementCenter - workspaceCenter;

                if (Math.abs(offset) > 15) {
                  workspace.scrollBy({
                    top: offset,
                    behavior: 'smooth'
                  });
                }
              }
            }
          } catch (e) {
            // ignore silently
          }
        }

        // 3. Floating tag menu checking
        const { selection } = currentEditor.state;
        if (selection && !selection.empty) {
          const { from, to } = selection;
          const { view } = currentEditor;
          
          try {
            const startCoords = view.coordsAtPos(from);
            const endCoords = view.coordsAtPos(to);
            
            const workspace = editorElement.closest('.editor-workspace');
            if (workspace) {
              const workspaceRect = workspace.getBoundingClientRect();
              
              // Position bubble menu centered above selection, accounting for scroll offset
              menuX = (startCoords.left + endCoords.left) / 2 - workspaceRect.left + workspace.scrollLeft;
              menuY = startCoords.top - workspaceRect.top - 45 + workspace.scrollTop;
              showTagMenu = true;
            }
          } catch (err) {
            showTagMenu = false;
          }
        } else {
          showTagMenu = false;
        }
      }
    });

    // Run initial pagination
    setTimeout(paginate, 100);
  });

  onDestroy(() => {
    if (editor) {
      editor.destroy();
    }
  });

  // Pagination height measuring and page break injection
  function paginate() {
    if (!editor || !editorElement) return;
    
    const editorDom = editorElement.querySelector('.tiptap');
    if (!editorDom) return;
    
    const childNodes = editorDom.childNodes;
    let currentY = 0;
    const maxPageHeight = 864; // Pixels per page content area (8.5x11 inches minus margins)
    let pageCount = 1;

    for (let i = 0; i < childNodes.length; i++) {
      const node = childNodes[i] as HTMLElement;
      if (!node || typeof node.getBoundingClientRect !== 'function') continue;

      // Remove any previously injected page-break spacing
      node.style.marginTop = '';
      
      const nodeHeight = node.getBoundingClientRect().height;

      // If adding this node exceeds the current page height, push it to next page
      if (currentY + nodeHeight > maxPageHeight) {
        const remainingSpace = maxPageHeight - currentY;
        
        // Shift node to the next page using margin-top spacer
        node.style.marginTop = `${remainingSpace + 96 + 96}px`; // Push past bottom and top margins (192px)
        
        pageCount++;
        currentY = nodeHeight;
      } else {
        currentY += nodeHeight;
      }
    }

    totalPages = pageCount;
  }
</script>

<div class="editor-workspace">
  {#if showTagMenu}
    <div class="floating-tag-menu glass" style="left: {menuX}px; top: {menuY}px;">
      <button onclick={() => applyProductionTag('prop')} class="tag-btn prop">Prop</button>
      <button onclick={() => applyProductionTag('costume')} class="tag-btn costume">Costume</button>
      <button onclick={() => applyProductionTag('vehicle')} class="tag-btn vehicle">Vehicle</button>
      <button onclick={() => applyProductionTag('sfx')} class="tag-btn sfx">SFX</button>
      <div class="menu-divider"></div>
      <button onclick={clearProductionTag} class="tag-btn clear">Clear</button>
    </div>
  {/if}

  <div class="page-scroller">
    <!-- Visual Screenplay Sheet Container -->
    <div class="sheet-shadow">
      <div bind:this={editorElement} class="sc-editor-content"></div>
    </div>
  </div>
</div>

<style>
  .editor-workspace {
    flex: 1;
    display: flex;
    justify-content: center;
    background-color: var(--bg-editor-panel);
    overflow-y: auto;
    height: 100%;
    width: 100%;
    position: relative;
  }

  .page-scroller {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 60px 20px;
    width: 100%;
    box-sizing: border-box;
  }

  /* Sheet mimics a standard Letter size screenplay sheet */
  .sheet-shadow {
    width: var(--page-width);
    min-width: var(--page-width);
    background-color: var(--bg-page);
    color: var(--text-page);
    padding: var(--page-margin-top) var(--page-margin-right) var(--page-margin-bottom) var(--page-margin-left);
    box-sizing: border-box;
    box-shadow: 0 12px 40px rgba(0, 0, 0, 0.4);
    min-height: var(--page-height);
    position: relative;
    border-radius: 4px;
  }

  /* TipTap editor area inside the page sheet */
  :global(.tiptap) {
    outline: none;
    font-family: var(--font-mono);
    font-size: 12pt;
    line-height: 1.15;
    color: var(--text-page);
    min-height: 800px;
    caret-color: #111;
  }

  /* Focus Mode styling */
  :global(.focus-mode .tiptap > *) {
    opacity: 0.15;
    transition: opacity 0.25s ease;
  }

  :global(.focus-mode .tiptap > *.active-focus),
  :global(.focus-mode .tiptap > *:focus) {
    opacity: 1;
  }

  /* Floating Tag Menu */
  .floating-tag-menu {
    position: absolute;
    display: flex;
    gap: 4px;
    padding: 6px;
    border-radius: 8px;
    z-index: 100;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
    background: rgba(18, 19, 24, 0.95);
    border: 1px solid rgba(255, 255, 255, 0.1);
    transform: translateX(-50%);
    pointer-events: auto;
  }

  .tag-btn {
    border: none;
    border-radius: 4px;
    padding: 4px 10px;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    background: rgba(255, 255, 255, 0.05);
    color: #fff;
    transition: all 0.2s ease;
  }

  .tag-btn:hover {
    filter: brightness(1.25);
  }

  .tag-btn.prop {
    border-left: 3px solid #34d399;
  }
  .tag-btn.costume {
    border-left: 3px solid #60a5fa;
  }
  .tag-btn.vehicle {
    border-left: 3px solid #fbbf24;
  }
  .tag-btn.sfx {
    border-left: 3px solid #f87171;
  }
  .tag-btn.clear {
    background: rgba(248, 113, 113, 0.15);
    color: #f87171;
  }

  .menu-divider {
    width: 1px;
    background: rgba(255, 255, 255, 0.1);
    margin: 0 4px;
  }
</style>
