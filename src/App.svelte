<script lang="ts">
  import { onMount } from 'svelte';
  import EditorComponent from './components/Editor.svelte';
  import Corkboard from './components/Corkboard.svelte';
  import OutlineNavigator from './components/OutlineNavigator.svelte';
  import BreakdownSheets from './components/BreakdownSheets.svelte';
  import Analytics from './components/Analytics.svelte';
  import AISidebar from './components/AISidebar.svelte';
  import BeatBoard from './components/BeatBoard.svelte';
  import { v4 as uuidv4 } from 'uuid';

  // WASM Core imports
  import initWasm, { parse_fountain, parse_scx, compile_scx, generate_pdf } from 'scx-core';
  import {
    editorToScriptDocument,
    scriptDocumentToHtml,
    downloadTextFile,
    downloadPdfFile
  } from './editor/io';

  // Svelte 5 Runes for App State
  let currentTab = $state<'editor' | 'corkboard' | 'beatboard' | 'analytics'>('editor');
  let theme = $state<'dark' | 'light'>('dark');
  let activeElement = $state('Action');
  let totalPages = $state(1);
  let activePage = $state(1);
  let showAiSidebar = $state(false);
  let focusMode = $state(false);
  let typewriterMode = $state(false);
  let sidebarTab = $state<'scenes' | 'breakdowns'>('scenes');

  let metadata = $state({
    title: 'Untitled Screenplay',
    author: 'Anonymous',
    draftColor: 'White',
    locked: false
  });

  let outline = $state<any[]>([
    { id: uuidv4(), sceneId: 'scene-1', title: 'INT. COFFEE SHOP - DAY', summary: 'A writer struggles to start a new script.', color: '#c084fc', storylineIds: ['subplot-1'] }
  ]);

  let storylines = $state<any[]>([
    { id: 'subplot-1', name: 'A-Story: Heist', color: '#c084fc' },
    { id: 'subplot-2', name: 'B-Story: Romance', color: '#f87171' },
    { id: 'subplot-3', name: 'C-Story: Detective', color: '#34d399' }
  ]);

  let editorInstance = $state<any>(null);
  let collabRoomId = $state<string | null>(null);
  let collabInputRoom = $state('');

  // Set global theme class & initialize WASM
  onMount(async () => {
    document.documentElement.className = theme === 'light' ? 'theme-light' : '';
    try {
      await initWasm();
      console.log('SceneCraft WASM Core loaded successfully');
    } catch (err) {
      console.error('Failed to load WASM Core:', err);
    }
  });

  function toggleTheme() {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.className = theme === 'light' ? 'theme-light' : '';
  }

  function handleNewScript() {
    if (confirm('Create a new screenplay? All unsaved work will be lost.')) {
      metadata = {
        title: 'Untitled Screenplay',
        author: 'Anonymous',
        draftColor: 'White',
        locked: false
      };
      outline = [
        { id: uuidv4(), sceneId: 'scene-1', title: 'INT. COFFEE SHOP - DAY', summary: 'A writer struggles to start a new script.', color: '#c084fc' }
      ];
      if (editorInstance) {
        editorInstance.commands.setContent('<div class="sc-element sc-scene-heading" id="scene-1">INT. COFFEE SHOP - DAY</div><div class="sc-element sc-action">A writer sits at a table, staring blankly at a laptop screen.</div>');
      }
    }
  }

  async function handleLoadScx(e: Event) {
    const target = e.target as HTMLInputElement;
    if (!target.files || target.files.length === 0) return;
    const file = target.files[0];
    const text = await file.text();
    try {
      const jsonStr = parse_scx(text);
      const doc = JSON.parse(jsonStr);
      if (doc.error) {
        alert(doc.error);
        return;
      }
      metadata = doc.metadata || { title: 'Untitled', author: 'Anonymous', draftColor: 'White', locked: false };
      outline = doc.outline || [];
      if (editorInstance) {
        const html = scriptDocumentToHtml(doc.content || []);
        editorInstance.commands.setContent(html);
      }
      target.value = '';
    } catch (err) {
      console.error(err);
      alert('Error parsing SCX file');
    }
  }

  async function handleLoadFountain(e: Event) {
    const target = e.target as HTMLInputElement;
    if (!target.files || target.files.length === 0) return;
    const file = target.files[0];
    const text = await file.text();
    try {
      const jsonStr = parse_fountain(text);
      const doc = JSON.parse(jsonStr);
      if (doc.error) {
        alert(doc.error);
        return;
      }
      metadata = doc.metadata || { title: 'Untitled', author: 'Anonymous', draftColor: 'White', locked: false };
      const content = doc.content || [];
      
      // Auto-extract scenes from Fountain script headings
      const headings = content.filter((p: any) => p.type === 'SceneHeading');
      outline = headings.map((p: any) => ({
        id: uuidv4(),
        sceneId: p.id,
        title: p.text,
        summary: 'Imported Scene outline card.',
        color: '#60a5fa'
      }));

      if (editorInstance) {
        const html = scriptDocumentToHtml(content);
        editorInstance.commands.setContent(html);
      }
      target.value = '';
    } catch (err) {
      console.error(err);
      alert('Error importing Fountain file');
    }
  }

  function handleSaveSCX() {
    if (!editorInstance) return;
    try {
      const doc = editorToScriptDocument(editorInstance, outline, metadata);
      const jsonStr = JSON.stringify(doc);
      const xmlStr = compile_scx(jsonStr);
      if (xmlStr.startsWith('{"error"')) {
        const errorObj = JSON.parse(xmlStr);
        alert(errorObj.error);
        return;
      }
      const filename = `${metadata.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.scx`;
      downloadTextFile(filename, xmlStr);
    } catch (err) {
      console.error(err);
      alert('Error compiling/saving SCX');
    }
  }

  function handleExportPDF() {
    if (!editorInstance) return;
    try {
      const doc = editorToScriptDocument(editorInstance, outline, metadata);
      const jsonStr = JSON.stringify(doc);
      const watermark = prompt('Enter recipient watermark text (optional):', '') || '';
      const pdfBytes = generate_pdf(jsonStr, watermark);
      if (!pdfBytes || pdfBytes.length === 0) {
        alert('Error generating PDF bytes from compiler');
        return;
      }
      const filename = `${metadata.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.pdf`;
      downloadPdfFile(filename, pdfBytes);
    } catch (err) {
      console.error(err);
      alert('Failed to export PDF');
    }
  }

  function handleAddCard() {
    const newId = uuidv4();
    const newSceneId = uuidv4();
    outline = [
      ...outline,
      {
        id: newId,
        sceneId: newSceneId,
        title: 'NEW SCENE HEAD',
        summary: '',
        color: '#60a5fa'
      }
    ];

    // Also append the new scene heading in the editor if it exists
    if (editorInstance) {
      editorInstance.commands.insertContent({
        type: 'sceneHeading',
        attrs: { id: newSceneId },
        content: [{ type: 'text', text: 'INT. NEW SCENE - DAY' }]
      });
      editorInstance.commands.insertContent({
        type: 'action',
        content: []
      });
    }
  }

  function handleSelectScene(sceneId: string) {
    if (!editorInstance) return;
    
    // Jump to the ProseMirror block representing the scene UUID
    editorInstance.state.doc.descendants((node: any, pos: number) => {
      if (node.type.name === 'sceneHeading' && node.attrs.id === sceneId) {
        editorInstance.commands.focus(pos);
        return false;
      }
    });
    currentTab = 'editor';
  }

  function reorderEditorFromOutline() {
    if (!editorInstance) return;
    
    const doc = editorInstance.state.doc;
    const scenesMap = new Map<string, { start: number; end: number; nodes: any[] }>();
    
    let currentSceneId: string | null = null;
    let currentStart = 0;
    let currentNodes: any[] = [];
    
    doc.forEach((node: any, offset: number) => {
      const pos = offset;
      
      if (node.type.name === 'sceneHeading') {
        if (currentSceneId !== null) {
          scenesMap.set(currentSceneId, {
            start: currentStart,
            end: pos,
            nodes: currentNodes
          });
        }
        currentSceneId = node.attrs.id;
        currentStart = pos;
        currentNodes = [node.toJSON()];
      } else {
        if (currentSceneId !== null) {
          currentNodes.push(node.toJSON());
        }
      }
    });
    
    if (currentSceneId !== null) {
      scenesMap.set(currentSceneId, {
        start: currentStart,
        end: doc.content.size,
        nodes: currentNodes
      });
    }

    const newContentJSON: any[] = [];
    
    let firstSceneStart = doc.content.size;
    scenesMap.forEach((scene) => {
      if (scene.start < firstSceneStart) {
        firstSceneStart = scene.start;
      }
    });
    
    doc.forEach((node: any, offset: number) => {
      if (offset < firstSceneStart) {
        newContentJSON.push(node.toJSON());
      }
    });

    outline.forEach(card => {
      const sceneData = scenesMap.get(card.sceneId);
      if (sceneData) {
        newContentJSON.push(...sceneData.nodes);
      }
    });

    editorInstance.commands.setContent({
      type: 'doc',
      content: newContentJSON
    });
  }

  function handleReorder() {
    if (!editorInstance) return;
    
    const editorScenes: { sceneId: string; title: string }[] = [];
    editorInstance.state.doc.forEach((node: any) => {
      if (node.type.name === 'sceneHeading') {
        editorScenes.push({
          sceneId: node.attrs.id || '',
          title: node.textContent || ''
        });
      }
    });
    
    const outlineOrder = outline.map(c => c.sceneId);
    const editorOrder = editorScenes.map(s => s.sceneId);
    
    const orderChanged = JSON.stringify(outlineOrder) !== JSON.stringify(editorOrder);
    
    if (orderChanged) {
      reorderEditorFromOutline();
    } else {
      editorInstance.state.doc.descendants((node: any, pos: number) => {
        if (node.type.name === 'sceneHeading') {
          const matchingCard = outline.find(c => c.sceneId === node.attrs.id);
          if (matchingCard && matchingCard.title !== node.textContent) {
            const startPos = pos;
            const endPos = pos + node.nodeSize;
            editorInstance.chain()
              .deleteRange(startPos + 1, endPos - 1)
              .insertContentAt(startPos + 1, matchingCard.title)
              .run();
          }
        }
      });
    }
  }
</script>

<!-- Hidden inputs for file operations -->
<input type="file" id="scx-file-input" accept=".scx" style="display: none;" onchange={handleLoadScx} />
<input type="file" id="fountain-file-input" accept=".fountain,.txt" style="display: none;" onchange={handleLoadFountain} />

<main class="app-container" class:focus-mode-active={focusMode}>
  <!-- Top Toolbar -->
  <header class="app-header glass">
    <div class="header-left">
      <div class="logo-area">
        <span class="logo-icon">🎬</span>
        <span class="logo-text">SceneCraft</span>
      </div>
      
      <div class="divider"></div>
      
      <div class="file-ops">
        <button class="action-btn" onclick={handleNewScript} title="New Script">New</button>
        <button class="action-btn" onclick={() => document.getElementById('scx-file-input')?.click()} title="Open SCX Script">Open</button>
        <button class="action-btn" onclick={handleSaveSCX} title="Save SCX Script">Save</button>
        <button class="action-btn" onclick={() => document.getElementById('fountain-file-input')?.click()} title="Import Fountain Script">Import</button>
        <button 
          class="action-btn lock-btn" 
          class:locked={metadata.locked} 
          onclick={() => metadata.locked = !metadata.locked}
          title="Lock or Unlock Script formatting"
        >
          {metadata.locked ? '🔒 Locked' : '🔓 Lock'}
        </button>
      </div>
    </div>
    
    <div class="toolbar-center">
      <div class="segmented-control glass">
        <button class:active={currentTab === 'editor'} onclick={() => currentTab = 'editor'}>Script</button>
        <button class:active={currentTab === 'corkboard'} onclick={() => currentTab = 'corkboard'}>Corkboard</button>
        <button class:active={currentTab === 'beatboard'} onclick={() => currentTab = 'beatboard'}>Beat Board</button>
        <button class:active={currentTab === 'analytics'} onclick={() => currentTab = 'analytics'}>Analytics</button>
      </div>
    </div>

    <div class="toolbar-actions">
      <!-- Collaboration status or Join controls -->
      <div class="collab-box glass">
        {#if collabRoomId}
          <span class="collab-badge">🟢 {collabRoomId}</span>
          <button class="collab-btn leave" onclick={() => { collabRoomId = null; collabInputRoom = ''; }} title="Leave Collaboration">Leave</button>
        {:else}
          <input 
            type="text" 
            placeholder="Room ID..." 
            bind:value={collabInputRoom}
            class="collab-input"
            onkeydown={(e) => e.key === 'Enter' && collabInputRoom.trim() && (collabRoomId = collabInputRoom.trim())}
          />
          <button 
            class="collab-btn" 
            onclick={() => { if (collabInputRoom.trim()) collabRoomId = collabInputRoom.trim(); }}
            disabled={!collabInputRoom.trim()}
          >
            Join
          </button>
        {/if}
      </div>

      <button class="action-btn" class:active={showAiSidebar} onclick={() => showAiSidebar = !showAiSidebar}>AI Assistant</button>
      <button class="action-btn" onclick={handleExportPDF} title="Export to PDF">Export PDF</button>
      <button class="theme-toggle" onclick={toggleTheme} aria-label="Toggle light and dark mode">
        {theme === 'dark' ? '☀️' : '🌙'}
      </button>
    </div>
  </header>

  <!-- Workspace area -->
  <div class="workspace">
    <!-- Sidebar Scene Navigator / Breakdowns (only in editor tab) -->
    {#if currentTab === 'editor'}
      <div class="sidebar-wrapper">
        <div class="sidebar-tabs glass">
          <button class:active={sidebarTab === 'scenes'} onclick={() => sidebarTab = 'scenes'}>Navigator</button>
          <button class:active={sidebarTab === 'breakdowns'} onclick={() => sidebarTab = 'breakdowns'}>Breakdowns</button>
        </div>
        
        {#if sidebarTab === 'scenes'}
          <OutlineNavigator 
            bind:outline 
            editor={editorInstance}
            {storylines}
            onSelectScene={handleSelectScene}
            onReorder={handleReorder}
          />
        {:else}
          <BreakdownSheets 
            editor={editorInstance}
            onSelectScene={handleSelectScene}
          />
        {/if}
      </div>
    {/if}

    <!-- Content panels -->
    <div class="main-panel">
      {#if currentTab === 'editor'}
        <EditorComponent 
          bind:editor={editorInstance}
          bind:activeElement
          bind:totalPages
          bind:activePage
          bind:outline
          {collabRoomId}
          {focusMode}
          {typewriterMode}
        />
      {:else if currentTab === 'corkboard'}
        <Corkboard 
          bind:outline
          onReorder={handleReorder}
          onAddCard={handleAddCard}
        />
      {:else if currentTab === 'beatboard'}
        <BeatBoard />
      {:else if currentTab === 'analytics'}
        <Analytics editor={editorInstance} />
      {/if}
    </div>

    <!-- AI Helper Sidebar -->
    {#if showAiSidebar}
      <AISidebar editor={editorInstance} />
    {/if}
  </div>

  <!-- Bottom status bar -->
  <footer class="app-status-bar glass">
    <div class="status-left">
      <span class="element-tag">{activeElement}</span>
    </div>

    <div class="status-center">
      <button class="status-btn" class:active={focusMode} onclick={() => focusMode = !focusMode} title="Focus Mode (dim non-active lines)">👁️ Focus Mode</button>
      <button class="status-btn" class:active={typewriterMode} onclick={() => typewriterMode = !typewriterMode} title="Typewriter Mode (keep cursor centered)">⌨️ Typewriter Mode</button>
    </div>

    <div class="status-right">
      <span>Page {activePage} of {totalPages}</span>
    </div>
  </footer>
</main>

<style>
  .app-container {
    display: flex;
    flex-direction: column;
    height: 100vh;
    width: 100vw;
    overflow: hidden;
    background-color: var(--bg-app);
  }

  .app-header {
    height: 56px;
    min-height: 56px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 24px;
    z-index: 10;
    border-bottom: 1px solid var(--border-color);
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .divider {
    width: 1px;
    height: 24px;
    background-color: var(--border-color);
  }

  .file-ops {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .logo-area {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .logo-icon {
    font-size: 20px;
  }

  .logo-text {
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 0.5px;
    background: linear-gradient(135deg, var(--text-main) 30%, var(--text-accent) 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  .segmented-control {
    display: flex;
    padding: 3px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.04);
  }

  .segmented-control button {
    background: transparent;
    border: none;
    color: var(--text-muted);
    padding: 6px 16px;
    font-size: 13px;
    font-weight: 500;
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .segmented-control button.active {
    background: var(--text-accent);
    color: #000;
    font-weight: 600;
  }

  .toolbar-actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .action-btn {
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid var(--border-color);
    color: var(--text-main);
    padding: 6px 12px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .action-btn:hover, .action-btn.active {
    background: var(--text-accent);
    color: #000;
    border-color: transparent;
  }

  .theme-toggle {
    background: transparent;
    border: none;
    font-size: 18px;
    cursor: pointer;
    padding: 4px;
    border-radius: 50%;
    transition: background 0.2s ease;
  }

  .theme-toggle:hover {
    background: rgba(255, 255, 255, 0.08);
  }

  .workspace {
    flex: 1;
    display: flex;
    overflow: hidden;
    width: 100%;
  }

  .main-panel {
    flex: 1;
    display: flex;
    overflow: hidden;
    height: 100%;
  }

  .app-status-bar {
    height: 32px;
    min-height: 32px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 24px;
    border-top: 1px solid var(--border-color);
    font-size: 11px;
    color: var(--text-muted);
  }

  .status-center {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .status-btn {
    background: transparent;
    border: none;
    color: var(--text-muted);
    font-size: 11px;
    cursor: pointer;
    padding: 4px 8px;
    border-radius: 4px;
    transition: all 0.2s ease;
  }

  .status-btn:hover, .status-btn.active {
    color: var(--text-accent);
    background: rgba(192, 132, 252, 0.08);
  }

  .element-tag {
    font-weight: 600;
    text-transform: uppercase;
    color: var(--text-accent);
    letter-spacing: 0.5px;
    background: rgba(192, 132, 252, 0.1);
    padding: 2px 8px;
    border-radius: 4px;
  }

  /* Focus Mode App fading */
  .app-container.focus-mode-active .sidebar-wrapper,
  .app-container.focus-mode-active .app-header {
    opacity: 0.03;
    transition: opacity 0.3s ease;
  }

  .app-container.focus-mode-active .sidebar-wrapper:hover,
  .app-container.focus-mode-active .app-header:hover {
    opacity: 0.95;
  }

  .sidebar-wrapper {
    display: flex;
    flex-direction: column;
    height: 100%;
    width: 300px;
    background-color: var(--bg-sidebar);
  }

  .sidebar-wrapper :global(.outline-navigator),
  .sidebar-wrapper :global(.breakdown-sheets) {
    border-right: none;
    flex: 1;
  }

  .sidebar-tabs {
    display: flex;
    padding: 4px;
    background: rgba(12, 13, 16, 0.25);
    border-bottom: 1px solid var(--border-color);
    gap: 4px;
  }

  .sidebar-tabs button {
    flex: 1;
    background: transparent;
    border: none;
    color: var(--text-muted);
    padding: 6px;
    font-size: 11px;
    font-weight: 600;
    border-radius: 4px;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .sidebar-tabs button.active {
    background: rgba(255, 255, 255, 0.05);
    color: var(--text-accent);
  }

  /* Collaboration Box styles */
  .collab-box {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 3px 6px;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid var(--border-color);
  }

  .collab-badge {
    font-size: 10px;
    font-weight: 700;
    color: var(--text-accent);
    padding: 2px 6px;
    background: rgba(192, 132, 252, 0.1);
    border-radius: 4px;
    text-transform: uppercase;
  }

  .collab-input {
    background: transparent;
    border: none;
    outline: none;
    color: #fff;
    font-size: 11px;
    width: 90px;
    padding: 2px 4px;
  }

  .collab-btn {
    border: none;
    background: var(--text-accent);
    color: #000;
    font-size: 10px;
    font-weight: 700;
    border-radius: 4px;
    padding: 3px 8px;
    cursor: pointer;
    transition: all 0.2s;
  }

  .collab-btn:hover {
    filter: brightness(1.15);
  }

  .collab-btn.leave {
    background: rgba(248, 113, 113, 0.15);
    color: #f87171;
  }

  .action-btn.lock-btn.locked {
    background: rgba(248, 113, 113, 0.15);
    color: #f87171;
    border-color: rgba(248, 113, 113, 0.3);
  }
</style>
