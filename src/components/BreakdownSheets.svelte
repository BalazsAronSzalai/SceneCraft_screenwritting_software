<script lang="ts">
  import { slide } from 'svelte/transition';

  let { editor, onSelectScene = () => {} } = $props();

  interface TaggedItem {
    type: string;
    text: string;
    sceneName: string;
    sceneId: string;
  }

  let taggedItems = $state<TaggedItem[]>([]);

  // Update tagged items list whenever the editor content changes
  $effect(() => {
    if (!editor) return;

    const tags: TaggedItem[] = [];
    let currentSceneName = 'Prologue';
    let currentSceneId = '';

    editor.state.doc.forEach((node: any) => {
      if (node.type.name === 'sceneHeading') {
        currentSceneName = node.textContent || 'Untitled Scene';
        currentSceneId = node.attrs.id || '';
      }

      if (node.content) {
        node.content.forEach((child: any) => {
          if (child.marks) {
            child.marks.forEach((mark: any) => {
              if (mark.type.name === 'productionTag') {
                tags.push({
                  type: mark.attrs.type || 'prop',
                  text: child.text || '',
                  sceneName: currentSceneName,
                  sceneId: currentSceneId
                });
              }
            });
          }
        });
      }
    });

    taggedItems = tags;
  });

  // Group items by type and then merge duplicates to count frequencies
  let groupedBreakdown = $derived.by(() => {
    const groups: Record<string, Record<string, { count: number; scenes: { id: string; name: string }[] }>> = {
      prop: {},
      costume: {},
      vehicle: {},
      sfx: {}
    };

    taggedItems.forEach((item) => {
      const g = groups[item.type];
      if (!g) return;

      const normalizedText = item.text.trim().toUpperCase();
      if (!normalizedText) return;

      if (!g[normalizedText]) {
        g[normalizedText] = {
          count: 0,
          scenes: []
        };
      }

      g[normalizedText].count++;
      
      // Add scene reference if not already added
      if (!g[normalizedText].scenes.some(s => s.id === item.sceneId)) {
        g[normalizedText].scenes.push({
          id: item.sceneId,
          name: item.sceneName
        });
      }
    });

    return groups;
  });

  const categoryNames: Record<string, string> = {
    prop: 'Props 📦',
    costume: 'Costumes 👕',
    vehicle: 'Vehicles 🚗',
    sfx: 'Special Effects 💥'
  };
</script>

<div class="breakdown-sheets glass">
  <div class="header">
    <h3>Production Breakdown</h3>
  </div>

  <div class="categories-list">
    {#each Object.entries(groupedBreakdown) as [type, items]}
      <div class="category-section">
        <h4 class="category-title class-{type}">{categoryNames[type]}</h4>
        
        <div class="items-list">
          {#each Object.entries(items) as [itemName, info]}
            <div class="breakdown-item" transition:slide>
              <div class="item-meta">
                <span class="item-name">{itemName}</span>
                <span class="item-count">×{info.count}</span>
              </div>
              <div class="item-scenes">
                {#each info.scenes as scene}
                  <!-- svelte-ignore a11y_click_events_have_key_events -->
                  <!-- svelte-ignore a11y_no_static_element_interactions -->
                  <span 
                    class="scene-tag" 
                    onclick={() => onSelectScene(scene.id)}
                    title="Jump to scene: {scene.name}"
                  >
                    {scene.name.length > 20 ? scene.name.slice(0, 18) + '...' : scene.name}
                  </span>
                {/each}
              </div>
            </div>
          {/each}
          {#if Object.keys(items).length === 0}
            <div class="empty-category">No items tagged. Highlight script text to tag.</div>
          {/if}
        </div>
      </div>
    {/each}
  </div>
</div>

<style>
  .breakdown-sheets {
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

  .categories-list {
    flex: 1;
    overflow-y: auto;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .category-section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .category-title {
    margin: 0;
    font-size: 12px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    padding-bottom: 4px;
    border-bottom: 1px solid var(--border-color);
  }

  .category-title.class-prop { color: #34d399; }
  .category-title.class-costume { color: #60a5fa; }
  .category-title.class-vehicle { color: #fbbf24; }
  .category-title.class-sfx { color: #f87171; }

  .items-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .breakdown-item {
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: 6px;
    padding: 8px 10px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .item-meta {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .item-name {
    font-size: 12px;
    font-weight: 600;
    color: var(--text-main);
  }

  .item-count {
    font-size: 10px;
    color: var(--text-muted);
    background: rgba(255, 255, 255, 0.05);
    padding: 2px 6px;
    border-radius: 4px;
  }

  .item-scenes {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .scene-tag {
    font-family: var(--font-mono);
    font-size: 9px;
    background: rgba(192, 132, 252, 0.1);
    color: var(--text-accent);
    padding: 1px 4px;
    border-radius: 3px;
    cursor: pointer;
    white-space: nowrap;
    text-transform: uppercase;
  }

  .scene-tag:hover {
    background: rgba(192, 132, 252, 0.2);
  }

  .empty-category {
    font-size: 10px;
    color: var(--text-muted);
    font-style: italic;
    padding: 4px 0;
  }
</style>
