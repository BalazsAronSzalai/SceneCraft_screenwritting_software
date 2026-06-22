<script lang="ts">
  import { slide } from 'svelte/transition';

  // Svelte 5 Runes for properties
  let { 
    outline = $bindable([]),
    onSelectScene = () => {},
    onReorder = () => {}
  } = $props();

  let draggingIndex = $state<number | null>(null);

  function handleDragStart(index: number, event: DragEvent) {
    draggingIndex = index;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', index.toString());
    }
  }

  function handleDragOver(index: number, event: DragEvent) {
    event.preventDefault();
  }

  function handleDrop(index: number, event: DragEvent) {
    event.preventDefault();
    if (draggingIndex === null || draggingIndex === index) return;
    
    // Perform reorder
    const updated = [...outline];
    const [moved] = updated.splice(draggingIndex, 1);
    updated.splice(index, 0, moved);
    outline = updated;
    
    draggingIndex = null;
    onReorder();
  }
</script>

<div class="outline-navigator glass">
  <div class="header">
    <h3>Scene Navigator</h3>
  </div>
  
  <div class="scene-list">
    {#each outline as scene, index (scene.id)}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <div 
        class="scene-item"
        style="border-left-color: {scene.color || 'var(--text-accent)'}"
        draggable="true"
        ondragstart={(e) => handleDragStart(index, e)}
        ondragover={(e) => handleDragOver(index, e)}
        ondrop={(e) => handleDrop(index, e)}
        onclick={() => onSelectScene(scene.sceneId)}
      >
        <div class="scene-num">{index + 1}</div>
        <div class="scene-details">
          <div class="scene-title">{scene.title || 'Untitled Scene'}</div>
          {#if scene.summary}
            <div class="scene-summary" transition:slide>{scene.summary}</div>
          {/if}
        </div>
      </div>
    {/each}
    {#if outline.length === 0}
      <div class="empty-state">No scene cards created yet. Make one in the corkboard!</div>
    {/if}
  </div>
</div>

<style>
  .outline-navigator {
    width: 300px;
    min-width: 300px;
    border-right: 1px solid var(--border-color);
    background-color: var(--bg-sidebar);
    display: flex;
    flex-direction: column;
    height: 100%;
    box-sizing: border-box;
  }

  .header {
    padding: 16px 20px;
    border-bottom: 1px solid var(--border-color);
  }

  .header h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    color: var(--text-muted);
  }

  .scene-list {
    flex: 1;
    overflow-y: auto;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .scene-item {
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-left: 4px solid transparent;
    border-radius: 6px;
    padding: 10px 14px;
    cursor: grab;
    display: flex;
    gap: 12px;
    align-items: flex-start;
    transition: background 0.2s ease, border-color 0.2s ease;
  }

  .scene-item:hover {
    background: var(--bg-card-hover);
    border-color: rgba(255, 255, 255, 0.15);
  }

  .scene-num {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--text-muted);
    background: rgba(255, 255, 255, 0.05);
    padding: 2px 6px;
    border-radius: 4px;
  }

  .scene-details {
    flex: 1;
    min-width: 0;
  }

  .scene-title {
    font-size: 13px;
    font-weight: 500;
    color: var(--text-main);
    text-transform: uppercase;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .scene-summary {
    font-size: 11px;
    color: var(--text-muted);
    margin-top: 4px;
    line-height: 1.3;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .empty-state {
    padding: 20px;
    text-align: center;
    color: var(--text-muted);
    font-size: 12px;
    line-height: 1.4;
  }
</style>
