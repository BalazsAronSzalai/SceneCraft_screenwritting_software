<script lang="ts">
  import { slide } from 'svelte/transition';

  // Svelte 5 Runes for properties
  let { 
    outline = $bindable([]),
    editor,
    storylines = [],
    onSelectScene = () => {},
    onReorder = () => {}
  }: {
    outline: any[];
    editor: any;
    storylines: any[];
    onSelectScene: (sceneId: string) => void;
    onReorder: () => void;
  } = $props();

  let draggingIndex = $state<number | null>(null);
  let showStorylinePickerSceneId = $state<string | null>(null);

  // Group scenes by Act Breaks
  interface ActGroup {
    title: string;
    scenes: any[];
  }

  let actGroups = $derived.by(() => {
    if (!editor || !outline || outline.length === 0) {
      return [{ title: 'ACT I', scenes: outline }];
    }

    const groups: ActGroup[] = [];
    let currentActTitle = 'ACT I';
    let currentScenes: any[] = [];

    editor.state.doc.forEach((node: any) => {
      if (node.type.name === 'actBreak') {
        if (currentScenes.length > 0 || groups.length > 0) {
          groups.push({
            title: currentActTitle,
            scenes: currentScenes
          });
        }
        currentActTitle = node.textContent || 'ACT BREAK';
        currentScenes = [];
      } else if (node.type.name === 'sceneHeading') {
        const sceneId = node.attrs.id;
        const matchingCard = outline.find(c => c.sceneId === sceneId);
        if (matchingCard) {
          currentScenes.push(matchingCard);
        }
      }
    });

    groups.push({
      title: currentActTitle,
      scenes: currentScenes
    });

    return groups;
  });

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
    
    const updated = [...outline];
    const [moved] = updated.splice(draggingIndex, 1);
    updated.splice(index, 0, moved);
    outline = updated;
    
    draggingIndex = null;
    onReorder();
  }

  function toggleStoryline(card: any, storylineId: string) {
    if (!card.storylineIds) {
      card.storylineIds = [];
    }
    if (card.storylineIds.includes(storylineId)) {
      card.storylineIds = card.storylineIds.filter((id: string) => id !== storylineId);
    } else {
      card.storylineIds = [...card.storylineIds, storylineId];
    }
    outline = [...outline];
  }
</script>

<div class="outline-navigator glass">
  <div class="header">
    <h3>Scene Navigator</h3>
  </div>
  
  <div class="scene-list">
    {#each actGroups as act}
      <div class="act-section">
        <div class="act-title-divider">
          <span>{act.title}</span>
          <div class="divider-line"></div>
        </div>

        <div class="act-scenes">
          {#each act.scenes as scene}
            {@const globalIndex = outline.findIndex(c => c.id === scene.id)}
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <div 
              class="scene-item"
              draggable="true"
              ondragstart={(e) => handleDragStart(globalIndex, e)}
              ondragover={(e) => handleDragOver(globalIndex, e)}
              ondrop={(e) => handleDrop(globalIndex, e)}
              onclick={() => onSelectScene(scene.sceneId)}
            >
              <!-- Storyline timeline visual stripes -->
              <div class="storyline-stripes">
                {#each storylines as story}
                  <div 
                    class="stripe-bar" 
                    class:active={scene.storylineIds?.includes(story.id)}
                    style="background-color: {story.color}"
                    title={story.name}
                  ></div>
                {/each}
              </div>

              <div class="scene-item-body">
                <div class="scene-item-top">
                  <span class="scene-num">{globalIndex + 1}</span>
                  <span class="scene-title">{scene.title || 'Untitled Scene'}</span>
                  
                  <!-- Storyline trigger picker button -->
                  <button 
                    class="story-picker-trigger" 
                    onclick={(e) => {
                      e.stopPropagation();
                      showStorylinePickerSceneId = showStorylinePickerSceneId === scene.id ? null : scene.id;
                    }}
                    title="Assign Storylines"
                  >
                    🏷️
                  </button>
                </div>

                {#if scene.summary}
                  <div class="scene-summary" transition:slide>{scene.summary}</div>
                {/if}

                <!-- Storyline popover selection list -->
                {#if showStorylinePickerSceneId === scene.id}
                  <div class="storyline-picker glass" onclick={(e) => e.stopPropagation()}>
                    <p class="picker-header">Assign Subplots:</p>
                    {#each storylines as story}
                      <label class="picker-item">
                        <input 
                          type="checkbox" 
                          checked={scene.storylineIds?.includes(story.id)} 
                          onchange={() => toggleStoryline(scene, story.id)}
                        />
                        <span class="story-dot" style="background-color: {story.color}"></span>
                        <span class="story-name">{story.name}</span>
                      </label>
                    {/each}
                  </div>
                {/if}
              </div>
            </div>
          {/each}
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
    gap: 16px;
  }

  .act-section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .act-title-divider {
    display: flex;
    align-items: center;
    gap: 10px;
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 700;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 1px;
    padding: 4px 0;
  }

  .divider-line {
    flex: 1;
    height: 1px;
    background: rgba(255, 255, 255, 0.05);
  }

  .act-scenes {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .scene-item {
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: 6px;
    cursor: grab;
    display: flex;
    overflow: hidden;
    position: relative;
    transition: background 0.2s ease, border-color 0.2s ease;
  }

  .scene-item:hover {
    background: var(--bg-card-hover);
    border-color: rgba(255, 255, 255, 0.15);
  }

  /* Storyline Timeline Visual stripes running vertically */
  .storyline-stripes {
    display: flex;
    width: 14px;
    background: rgba(0, 0, 0, 0.15);
    height: auto;
    border-right: 1px solid var(--border-color);
  }

  .stripe-bar {
    flex: 1;
    height: 100%;
    opacity: 0.03;
    transition: opacity 0.25s ease;
  }

  .stripe-bar.active {
    opacity: 1;
  }

  .scene-item-body {
    flex: 1;
    padding: 10px 14px;
    min-width: 0;
    position: relative;
  }

  .scene-item-top {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .scene-num {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--text-muted);
    background: rgba(255, 255, 255, 0.05);
    padding: 1px 5px;
    border-radius: 4px;
  }

  .scene-title {
    flex: 1;
    font-size: 12px;
    font-weight: 600;
    color: var(--text-main);
    text-transform: uppercase;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .story-picker-trigger {
    background: transparent;
    border: none;
    cursor: pointer;
    font-size: 11px;
    opacity: 0.4;
    transition: opacity 0.15s;
    padding: 2px;
  }

  .story-picker-trigger:hover {
    opacity: 1;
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

  /* Storyline selector dropdown */
  .storyline-picker {
    position: absolute;
    top: 32px;
    right: 10px;
    background: rgba(18, 19, 24, 0.98);
    border: 1px solid var(--border-color);
    border-radius: 6px;
    padding: 8px 12px;
    z-index: 50;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 140px;
  }

  .picker-header {
    margin: 0;
    font-size: 9px;
    font-weight: 700;
    text-transform: uppercase;
    color: var(--text-muted);
    padding-bottom: 4px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  }

  .picker-item {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 10px;
    color: #fff;
    cursor: pointer;
  }

  .picker-item input {
    margin: 0;
    cursor: pointer;
  }

  .story-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    display: inline-block;
  }

  .story-name {
    flex: 1;
  }

  .empty-state {
    padding: 20px;
    text-align: center;
    color: var(--text-muted);
    font-size: 12px;
    line-height: 1.4;
  }
</style>
