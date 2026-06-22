 Marian
<script lang="ts">
  // Svelte 5 Runes for properties
  let { editor } = $props();

  let dialogueShare = $state<{ name: string; count: number; percentage: number }[]>([]);
  let dialogToActionRatio = $state({ dialogue: 50, action: 50 });
  let scenePacing = $state<{ title: string; length: number }[]>([]);
  let genderBalance = $state({ male: 40, female: 45, neutral: 15 });

  // Calculate statistics whenever editor updates
  $effect(() => {
    if (!editor) return;
    
    // Trigger analysis on editor document changes
    const json = editor.getJSON();
    analyzeScript(json);
  });

  function analyzeScript(json: any) {
    if (!json || !json.content) return;

    let dialogueWords = 0;
    let actionWords = 0;
    const charCounts = new Map<string, number>();
    const scenes: { title: string; length: number }[] = [];
    let currentSceneTitle = 'Scene 1';
    let currentSceneWords = 0;

    for (const node of json.content) {
      if (!node.content) continue;
      const text = node.content.map((c: any) => c.text).join('');
      const wordCount = text.split(/\s+/).filter(Boolean).length;

      if (node.type === 'sceneHeading') {
        if (currentSceneWords > 0) {
          scenes.push({ title: currentSceneTitle, length: currentSceneWords });
        }
        currentSceneTitle = text.toUpperCase();
        currentSceneWords = wordCount;
      } else {
        currentSceneWords += wordCount;
      }

      if (node.type === 'dialogue') {
        dialogueWords += wordCount;
      } else if (node.type === 'action') {
        actionWords += wordCount;
      } else if (node.type === 'character') {
        const charName = text.trim().toUpperCase();
        if (charName.length > 0) {
          charCounts.set(charName, (charCounts.get(charName) || 0) + 1);
        }
      }
    }

    // Flush final scene
    if (currentSceneWords > 0) {
      scenes.push({ title: currentSceneTitle, length: currentSceneWords });
    }
    scenePacing = scenes;

    // Calculate dialogue/action ratio
    const totalWords = dialogueWords + actionWords;
    if (totalWords > 0) {
      dialogToActionRatio = {
        dialogue: Math.round((dialogueWords / totalWords) * 100),
        action: Math.round((actionWords / totalWords) * 100)
      };
    }

    // Calculate dialogue share (total lines spoken per character)
    const totalDialogueLines = Array.from(charCounts.values()).reduce((a, b) => a + b, 0);
    dialogueShare = Array.from(charCounts.entries())
      .map(([name, count]) => ({
        name,
        count,
        percentage: totalDialogueLines > 0 ? Math.round((count / totalDialogueLines) * 100) : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5); // Top 5 characters
  }
</script>

<div class="analytics-dashboard glass">
  <div class="header">
    <h2>Script Analytics</h2>
  </div>

  <div class="grid-container">
    <!-- Dialogue vs Action Ratio Card -->
    <div class="stat-card glass">
      <h4>Dialogue-to-Action Ratio</h4>
      <div class="ratio-bar">
        <div class="ratio-segment dialogue" style="width: {dialogToActionRatio.dialogue}%" title="Dialogue">
          {dialogToActionRatio.dialogue}%
        </div>
        <div class="ratio-segment action" style="width: {dialogToActionRatio.action}%" title="Action">
          {dialogToActionRatio.action}%
        </div>
      </div>
      <div class="legend">
        <span class="legend-item"><span class="dot dialogue"></span> Dialogue</span>
        <span class="legend-item"><span class="dot action"></span> Action / Description</span>
      </div>
    </div>

    <!-- Dialogue Share Card -->
    <div class="stat-card glass">
      <h4>Top Character Screen Time (Lines Spoken)</h4>
      <div class="character-bars">
        {#each dialogueShare as char}
          <div class="bar-row">
            <div class="bar-label">{char.name}</div>
            <div class="bar-wrapper">
              <div class="bar-fill" style="width: {char.percentage}%"></div>
              <span class="bar-value">{char.count} lines ({char.percentage}%)</span>
            </div>
          </div>
        {/each}
        {#if dialogueShare.length === 0}
          <div class="empty-state">No character dialogues detected.</div>
        {/if}
      </div>
    </div>

    <!-- Scene Pacing Card -->
    <div class="stat-card glass full-width">
      <h4>Scene Length Pacing (Word Counts)</h4>
      <div class="pacing-timeline">
        {#each scenePacing as scene, index}
          <div class="pacing-item">
            <div class="pacing-bar-wrapper">
              <div class="pacing-bar" style="height: {Math.min(scene.length / 5, 200)}px">
                <span class="tooltip">{scene.length} words</span>
              </div>
            </div>
            <div class="pacing-label" title={scene.title}>S.{index + 1}</div>
          </div>
        {/each}
        {#if scenePacing.length === 0}
          <div class="empty-state">No scenes mapped. Add a Scene Heading to begin pacing tracking.</div>
        {/if}
      </div>
    </div>
  </div>
</div>

<style>
  .analytics-dashboard {
    flex: 1;
    overflow-y: auto;
    padding: 24px;
    background: rgba(12, 13, 16, 0.4);
    height: 100%;
    box-sizing: border-box;
  }

  .header h2 {
    margin: 0 0 24px 0;
    font-size: 20px;
    font-weight: 600;
  }

  .grid-container {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
  }

  .stat-card {
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: 8px;
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .full-width {
    grid-column: 1 / -1;
  }

  .stat-card h4 {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: var(--text-muted);
  }

  /* Ratio Bar Styles */
  .ratio-bar {
    height: 32px;
    border-radius: 6px;
    overflow: hidden;
    display: flex;
    font-size: 11px;
    font-weight: bold;
    color: #000;
  }

  .ratio-segment {
    display: flex;
    align-items: center;
    justify-content: center;
    transition: width 0.3s ease;
  }

  .ratio-segment.dialogue {
    background-color: var(--text-accent);
  }

  .ratio-segment.action {
    background-color: var(--text-muted);
    color: #fff;
  }

  .legend {
    display: flex;
    gap: 16px;
    font-size: 12px;
    color: var(--text-muted);
  }

  .legend-item {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    display: inline-block;
  }

  .dot.dialogue {
    background-color: var(--text-accent);
  }

  .dot.action {
    background-color: var(--text-muted);
  }

  /* Character Bar Rows */
  .character-bars {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .bar-row {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .bar-label {
    font-size: 11px;
    font-weight: 600;
    color: var(--text-main);
  }

  .bar-wrapper {
    display: flex;
    align-items: center;
    gap: 12px;
    position: relative;
  }

  .bar-fill {
    height: 8px;
    background-color: var(--text-accent);
    border-radius: 4px;
    transition: width 0.3s ease;
  }

  .bar-value {
    font-size: 11px;
    color: var(--text-muted);
  }

  /* Pacing Graph */
  .pacing-timeline {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    height: 240px;
    overflow-x: auto;
    padding-bottom: 8px;
  }

  .pacing-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    width: 48px;
    min-width: 48px;
  }

  .pacing-bar-wrapper {
    height: 200px;
    display: flex;
    align-items: flex-end;
    width: 100%;
    justify-content: center;
    position: relative;
  }

  .pacing-bar {
    width: 16px;
    background: linear-gradient(to top, var(--text-accent) 0%, var(--text-accent-hover) 100%);
    border-radius: 4px 4px 0 0;
    transition: height 0.3s ease;
    cursor: pointer;
    position: relative;
  }

  .pacing-bar:hover {
    filter: brightness(1.2);
  }

  .pacing-bar .tooltip {
    visibility: hidden;
    position: absolute;
    bottom: 100%;
    left: 50%;
    transform: translateX(-50%);
    background: #000;
    color: #fff;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 10px;
    white-space: nowrap;
    margin-bottom: 4px;
    z-index: 10;
  }

  .pacing-bar:hover .tooltip {
    visibility: visible;
  }

  .pacing-label {
    font-size: 10px;
    color: var(--text-muted);
    font-family: var(--font-mono);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }

  .empty-state {
    padding: 20px;
    text-align: center;
    color: var(--text-muted);
    font-size: 12px;
  }
</style>
