<script lang="ts">
  import { v4 as uuidv4 } from 'uuid';
  import { slide } from 'svelte/transition';

  // Svelte 5 Runes for Beat Board state
  let acts = $state<any[]>([
    {
      id: uuidv4(),
      title: 'ACT I: SETUP',
      beats: [
        { id: uuidv4(), title: 'Inciting Incident', text: 'The writer receives a strange encrypted script.', color: '#f87171' }
      ]
    },
    {
      id: uuidv4(),
      title: 'ACT II: CONFLICT',
      beats: [
        { id: uuidv4(), title: 'Midpoint Twist', text: 'The compiler runs successfully but writes its own code.', color: '#fbbf24' }
      ]
    },
    {
      id: uuidv4(),
      title: 'ACT III: RESOLUTION',
      beats: [
        { id: uuidv4(), title: 'Climax', text: 'The writer and the AI pair-program the final scene.', color: '#34d399' }
      ]
    }
  ]);

  let activeActId = $state<string | null>(null);
  let newBeatTitle = $state('');
  let newBeatText = $state('');

  function addBeat(actId: string) {
    if (!newBeatTitle.trim()) return;
    
    acts = acts.map(act => {
      if (act.id === actId) {
        return {
          ...act,
          beats: [
            ...act.beats,
            {
              id: uuidv4(),
              title: newBeatTitle,
              text: newBeatText,
              color: '#c084fc'
            }
          ]
        };
      }
      return act;
    });

    newBeatTitle = '';
    newBeatText = '';
    activeActId = null;
  }

  function removeBeat(actId: string, beatId: string) {
    acts = acts.map(act => {
      if (act.id === actId) {
        return {
          ...act,
          beats: act.beats.filter((b: any) => b.id !== beatId)
        };
      }
      return act;
    });
  }
</script>

<div class="beatboard glass">
  <div class="header">
    <h2>Beat Board Timeline</h2>
  </div>

  <div class="acts-container">
    {#each acts as act (act.id)}
      <div class="act-column glass">
        <div class="act-header">
          <input class="act-title-input" bind:value={act.title} placeholder="ACT TITLE" />
        </div>

        <div class="beats-list">
          {#each act.beats as beat (beat.id)}
            <div class="beat-card glass" style="border-left-color: {beat.color}">
              <div class="beat-card-header">
                <h5>{beat.title}</h5>
                <button class="delete-btn" onclick={() => removeBeat(act.id, beat.id)}>×</button>
              </div>
              <p>{beat.text}</p>
            </div>
          {/each}
        </div>

        {#if activeActId === act.id}
          <div class="add-beat-form glass" transition:slide>
            <input 
              type="text" 
              bind:value={newBeatTitle} 
              placeholder="Beat Title..." 
              class="form-input"
            />
            <textarea 
              bind:value={newBeatText} 
              placeholder="Describe what happens..." 
              class="form-textarea"
            ></textarea>
            <div class="form-actions">
              <button class="save-btn" onclick={() => addBeat(act.id)}>Save Beat</button>
              <button class="cancel-btn" onclick={() => activeActId = null}>Cancel</button>
            </div>
          </div>
        {:else}
          <button class="add-beat-btn" onclick={() => activeActId = act.id}>+ Add Beat</button>
        {/if}
      </div>
    {/each}
  </div>
</div>

<style>
  .beatboard {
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

  .acts-container {
    display: flex;
    gap: 24px;
    height: calc(100% - 60px);
    overflow-x: auto;
    align-items: flex-start;
    padding-bottom: 16px;
  }

  .act-column {
    width: 320px;
    min-width: 320px;
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: 8px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    max-height: 100%;
    overflow-y: auto;
    box-sizing: border-box;
  }

  .act-header {
    border-bottom: 1px solid var(--border-color);
    padding-bottom: 8px;
  }

  .act-title-input {
    background: transparent;
    border: none;
    color: var(--text-main);
    font-size: 14px;
    font-weight: 700;
    outline: none;
    text-transform: uppercase;
    width: 100%;
  }

  .beats-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .beat-card {
    background: rgba(255, 255, 255, 0.02);
    border: 1px solid var(--border-color);
    border-left: 4px solid transparent;
    border-radius: 6px;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    transition: transform 0.2s, background 0.2s;
  }

  .beat-card:hover {
    transform: translateY(-1px);
    background: var(--bg-card-hover);
  }

  .beat-card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .beat-card-header h5 {
    margin: 0;
    font-size: 13px;
    font-weight: 600;
    color: var(--text-main);
  }

  .delete-btn {
    background: transparent;
    border: none;
    color: var(--text-muted);
    font-size: 16px;
    cursor: pointer;
    line-height: 1;
    padding: 0;
  }

  .delete-btn:hover {
    color: var(--text-accent);
  }

  .beat-card p {
    margin: 0;
    font-size: 11px;
    line-height: 1.4;
    color: var(--text-muted);
  }

  .add-beat-btn {
    background: rgba(255, 255, 255, 0.04);
    border: 1px dashed var(--border-color);
    border-radius: 6px;
    color: var(--text-muted);
    padding: 10px;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s;
  }

  .add-beat-btn:hover {
    border-color: var(--text-accent);
    color: var(--text-main);
    background: rgba(255, 255, 255, 0.08);
  }

  /* Add Beat Form */
  .add-beat-form {
    padding: 12px;
    background: rgba(0, 0, 0, 0.2);
    border: 1px solid var(--border-color);
    border-radius: 6px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .form-input {
    background: var(--bg-editor-panel);
    border: 1px solid var(--border-color);
    border-radius: 4px;
    padding: 6px 10px;
    color: #fff;
    font-size: 12px;
    outline: none;
  }

  .form-textarea {
    background: var(--bg-editor-panel);
    border: 1px solid var(--border-color);
    border-radius: 4px;
    padding: 6px 10px;
    color: var(--text-muted);
    font-size: 11px;
    resize: none;
    height: 60px;
    outline: none;
  }

  .form-actions {
    display: flex;
    gap: 8px;
  }

  .save-btn {
    background: var(--text-accent);
    color: #000;
    border: none;
    border-radius: 4px;
    padding: 6px 12px;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
  }

  .cancel-btn {
    background: transparent;
    color: var(--text-muted);
    border: 1px solid var(--border-color);
    border-radius: 4px;
    padding: 6px 12px;
    font-size: 11px;
    cursor: pointer;
  }
</style>
