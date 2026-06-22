<script lang="ts">
  // Svelte 5 Runes for properties
  let { 
    outline = $bindable([]),
    onReorder,
    onAddCard
  }: {
    outline: any[];
    onReorder: () => void;
    onAddCard: () => void;
  } = $props();

  let draggingIndex = $state<number | null>(null);

  const colors = [
    { name: 'Purple', value: '#c084fc' },
    { name: 'Blue', value: '#60a5fa' },
    { name: 'Green', value: '#34d399' },
    { name: 'Yellow', value: '#fbbf24' },
    { name: 'Red', value: '#f87171' }
  ];

  function handleDragStart(index: number, event: DragEvent) {
    draggingIndex = index;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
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

  function updateColor(index: number, colorValue: string) {
    outline[index].color = colorValue;
    outline = [...outline];
    onReorder();
  }
</script>

<div class="corkboard glass">
  <div class="header">
    <h2>Index Card Corkboard</h2>
    <button class="add-btn" onclick={onAddCard}>+ New Scene Card</button>
  </div>
  
  <div class="cork-grid">
    {#each outline as card, index (card.id)}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div 
        class="index-card glass"
        style="border-top-color: {card.color || 'var(--text-accent)'}"
        draggable="true"
        ondragstart={(e) => handleDragStart(index, e)}
        ondragover={(e) => handleDragOver(index, e)}
        ondrop={(e) => handleDrop(index, e)}
      >
        <div class="card-header">
          <span class="scene-num">Scene {index + 1}</span>
          <div class="color-picker">
            {#each colors as c}
              <button 
                class="color-dot" 
                style="background-color: {c.value}"
                title={c.name}
                onclick={() => updateColor(index, c.value)}
                aria-label="Pick color {c.name}"
              ></button>
            {/each}
          </div>
        </div>
        
        <input 
          class="card-title-input" 
          bind:value={card.title} 
          placeholder="SCENE TITLE"
          onblur={onReorder}
        />
        
        <textarea 
          class="card-summary-input" 
          bind:value={card.summary} 
          placeholder="Describe the action and goal of this scene..."
          onblur={onReorder}
        ></textarea>
      </div>
    {/each}
    {#if outline.length === 0}
      <div class="empty-state">
        <p>No outline cards created yet.</p>
        <button class="add-btn" onclick={onAddCard}>+ Create Your First Card</button>
      </div>
    {/if}
  </div>
</div>

<style>
  .corkboard {
    flex: 1;
    overflow-y: auto;
    padding: 24px;
    background: rgba(12, 13, 16, 0.4);
    height: 100%;
    box-sizing: border-box;
  }

  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24px;
  }

  .header h2 {
    margin: 0;
    font-size: 20px;
    font-weight: 600;
    color: var(--text-main);
  }

  .add-btn {
    background: var(--text-accent);
    color: #000;
    border: none;
    border-radius: 6px;
    padding: 8px 16px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s ease, transform 0.1s ease;
  }

  .add-btn:hover {
    background: var(--text-accent-hover);
    transform: translateY(-1px);
  }

  .cork-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 20px;
    width: 100%;
  }

  .index-card {
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-top: 5px solid transparent;
    border-radius: 8px;
    padding: 16px;
    min-height: 180px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    cursor: grab;
    transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
  }

  .index-card:hover {
    border-color: rgba(255, 255, 255, 0.15);
    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
    transform: translateY(-2px);
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .scene-num {
    font-family: var(--font-mono);
    font-size: 12px;
    color: var(--text-muted);
  }

  .color-picker {
    display: flex;
    gap: 4px;
  }

  .color-dot {
    width: 10px;
    height: 10px;
    border: none;
    border-radius: 50%;
    cursor: pointer;
    padding: 0;
    transition: transform 0.1s ease;
  }

  .color-dot:hover {
    transform: scale(1.3);
  }

  .card-title-input {
    background: transparent;
    border: none;
    border-bottom: 1px solid transparent;
    color: var(--text-main);
    font-size: 14px;
    font-weight: 600;
    text-transform: uppercase;
    padding: 2px 0;
    outline: none;
  }

  .card-title-input:focus {
    border-bottom-color: var(--border-focus);
  }

  .card-summary-input {
    flex: 1;
    background: transparent;
    border: none;
    color: var(--text-muted);
    font-size: 12px;
    line-height: 1.4;
    resize: none;
    outline: none;
    min-height: 80px;
  }

  .empty-state {
    grid-column: 1 / -1;
    padding: 80px 20px;
    text-align: center;
    color: var(--text-muted);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
  }
</style>
