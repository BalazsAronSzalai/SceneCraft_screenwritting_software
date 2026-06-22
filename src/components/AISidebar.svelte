<script lang="ts">
  import { slide } from 'svelte/transition';

  // Svelte 5 Runes for properties
  let { editor } = $props();

  let aiTab = $state<'chat' | 'auditor' | 'analytics'>('chat');
  let apiKey = $state(localStorage.getItem('gemini_api_key') || '');
  let isEditingKey = $state(!localStorage.getItem('gemini_api_key'));
  
  // Chat state
  let messages = $state<{ role: 'user' | 'model'; text: string }[]>([
    { role: 'model', text: 'Hello! I am your SceneCraft AI Assistant. I can analyze your script pacing, check formatting errors, or summarize your characters. Please supply a Gemini API key in settings to begin.' }
  ]);
  let inputMessage = $state('');
  let isChatLoading = $state(false);

  // Auditor state
  let auditResult = $state('');
  let isAuditLoading = $state(false);

  function saveApiKey() {
    localStorage.setItem('gemini_api_key', apiKey);
    isEditingKey = false;
  }

  function getScriptPlaintext(): string {
    if (!editor) return 'Empty Script';
    const json = editor.getJSON();
    if (!json.content) return 'Empty Script';

    return json.content
      .map((node: any) => {
        if (!node.content) return '';
        const text = node.content.map((c: any) => c.text).join('');
        if (node.type === 'sceneHeading') return `\nINT/EXT. ${text}\n`;
        if (node.type === 'character') return `\n${text}`;
        if (node.type === 'dialogue') return `   "${text}"`;
        if (node.type === 'parenthetical') return `   (${text})`;
        if (node.type === 'actBreak') return `\n===== ${text} =====\n`;
        return text;
      })
      .join('\n');
  }

  async function handleSend() {
    if (!inputMessage.trim() || isChatLoading || !apiKey) return;

    const userText = inputMessage;
    messages = [...messages, { role: 'user', text: userText }];
    inputMessage = '';
    isChatLoading = true;

    const scriptText = getScriptPlaintext();

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: `You are an expert Hollywood script consultant analyzing the following screenplay. Context Script:\n${scriptText}\n\nUser Question: ${userText}` }
                ]
              }
            ]
          })
        }
      );

      const data = await response.json();
      const modelResponse = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated. Verify your API key and connection.';
      messages = [...messages, { role: 'model', text: modelResponse }];
    } catch (e) {
      messages = [...messages, { role: 'model', text: `Error connecting to Gemini API: ${e}` }];
    } finally {
      isChatLoading = false;
    }
  }

  async function runConsistencyAudit() {
    if (!apiKey) {
      isEditingKey = true;
      return;
    }
    isAuditLoading = true;
    auditResult = '';

    const scriptText = getScriptPlaintext();
    const prompt = `You are a script continuity supervisor. Analyze the screenplay below for timeline, logic, location, and character consistency errors. Check if:
1. Characters appear in consecutive scenes in different physical locations without travel action.
2. Objects/props disappear or change attributes incorrectly.
3. Character emotional states jump jarringly.
4. General plot holes or contradictions exist.
Provide a bulleted list of warnings. Play script consultant: be critical but constructive.

Script:
${scriptText}`;

    try {
      const response = await fetch(
        `https://genergenerativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }]
          })
        }
      );
      const data = await response.json();
      auditResult = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Audit completed with no warnings.';
    } catch (e) {
      auditResult = `Failed to audit screenplay: ${e}`;
    } finally {
      isAuditLoading = false;
    }
  }

  // Analytics local computations
  interface AnalyticsMetrics {
    scenes: { name: string; length: number }[];
    characters: { name: string; count: number }[];
    dialogueRatio: number;
    actionRatio: number;
  }

  let metrics = $derived.by<AnalyticsMetrics>(() => {
    if (!editor) return { scenes: [], characters: [], dialogueRatio: 0.5, actionRatio: 0.5 };

    const json = editor.getJSON();
    if (!json.content) return { scenes: [], characters: [], dialogueRatio: 0.5, actionRatio: 0.5 };

    const scenes: { name: string; length: number }[] = [];
    const charactersMap = new Map<string, number>();
    let currentSceneName = 'Prologue';
    let currentSceneLength = 0;
    
    let totalDialogueChars = 0;
    let totalActionChars = 0;

    json.content.forEach((node: any) => {
      let textLen = 0;
      if (node.content) {
        textLen = node.content.reduce((sum: number, c: any) => sum + (c.text?.length || 0), 0);
      }

      if (node.type === 'sceneHeading') {
        if (currentSceneLength > 0) {
          scenes.push({ name: currentSceneName, length: currentSceneLength });
        }
        currentSceneName = node.content?.map((c: any) => c.text).join('') || 'Untitled Scene';
        currentSceneLength = textLen;
      } else {
        currentSceneLength += textLen;
      }

      if (node.type === 'character' && node.content) {
        const name = node.content.map((c: any) => c.text).join('').trim().toUpperCase();
        if (name.length > 0) {
          charactersMap.set(name, (charactersMap.get(name) || 0) + 1);
        }
      }

      if (node.type === 'dialogue') {
        totalDialogueChars += textLen;
      } else if (node.type === 'action') {
        totalActionChars += textLen;
      }
    });

    if (currentSceneLength > 0) {
      scenes.push({ name: currentSceneName, length: currentSceneLength });
    }

    const characters = Array.from(charactersMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const totalChars = totalDialogueChars + totalActionChars || 1;

    return {
      scenes,
      characters,
      dialogueRatio: totalDialogueChars / totalChars,
      actionRatio: totalActionChars / totalChars
    };
  });
</script>

<div class="ai-sidebar glass">
  <!-- Header -->
  <div class="header">
    <h3>AI assistant</h3>
    <button class="settings-btn" onclick={() => isEditingKey = !isEditingKey}>⚙️</button>
  </div>

  <!-- API Settings Toggle -->
  {#if isEditingKey}
    <div class="api-key-config glass" transition:slide>
      <p>Configure Gemini API Key:</p>
      <input 
        type="password" 
        bind:value={apiKey} 
        placeholder="AIzaSy..." 
        class="key-input"
      />
      <div class="btn-group">
        <button class="save-btn" onclick={saveApiKey}>Save Key</button>
        <button class="cancel-btn" onclick={() => isEditingKey = false}>Cancel</button>
      </div>
    </div>
  {/if}

  <!-- Tabs -->
  <div class="sidebar-tabs">
    <button class:active={aiTab === 'chat'} onclick={() => aiTab = 'chat'}>Chat</button>
    <button class:active={aiTab === 'auditor'} onclick={() => aiTab = 'auditor'}>Auditor</button>
    <button class:active={aiTab === 'analytics'} onclick={() => aiTab = 'analytics'}>Pacing</button>
  </div>

  <!-- Tab Content -->
  {#if aiTab === 'chat'}
    <div class="chat-area">
      <div class="message-history">
        {#each messages as msg}
          <div class="message {msg.role}">
            <div class="sender-label">{msg.role === 'user' ? 'You' : 'SceneCraft AI'}</div>
            <div class="message-text">{msg.text}</div>
          </div>
        {/each}
        {#if isChatLoading}
          <div class="message model loading">
            <span class="loading-dot"></span>
            <span class="loading-dot"></span>
            <span class="loading-dot"></span>
          </div>
        {/if}
      </div>

      <div class="input-area">
        <input 
          type="text" 
          bind:value={inputMessage} 
          placeholder={apiKey ? "Ask about pacing, character voice..." : "Provide API Key to chat..."}
          disabled={!apiKey}
          onkeydown={(e) => e.key === 'Enter' && handleSend()}
        />
        <button onclick={handleSend} disabled={!apiKey || isChatLoading}>Send</button>
      </div>
    </div>

  {:else if aiTab === 'auditor'}
    <div class="auditor-area">
      <div class="auditor-intro">
        <p>The continuity auditor analyzes the screenplay for timeline issues, logical discrepancies, and character anomalies.</p>
        <button class="audit-btn" onclick={runConsistencyAudit} disabled={isAuditLoading}>
          {isAuditLoading ? 'Analyzing script...' : 'Run Consistency Audit 🔍'}
        </button>
      </div>

      <div class="audit-results">
        {#if isAuditLoading}
          <div class="audit-pulse">
            <div class="loading-dot"></div>
            <div class="loading-dot"></div>
            <div class="loading-dot"></div>
          </div>
        {:else if auditResult}
          <div class="audit-report-body" transition:slide>
            {auditResult}
          </div>
        {:else}
          <div class="empty-audit">No audit warnings yet. Click run above.</div>
        {/if}
      </div>
    </div>

  {:else if aiTab === 'analytics'}
    <div class="analytics-area">
      <h4 class="section-title">Scene Pacing Timeline</h4>
      {#if metrics.scenes.length > 0}
        <div class="chart-container glass">
          <!-- Render SVG Scene Lengths (Pacing) bar chart -->
          <svg width="100%" height="80" class="pac-chart">
            {#each metrics.scenes as scene, idx}
              {@const barWidth = 100 / metrics.scenes.length}
              {@const maxLen = Math.max(...metrics.scenes.map(s => s.length)) || 1}
              {@const barHeight = (scene.length / maxLen) * 60}
              <rect 
                x="{idx * barWidth}%" 
                y="{80 - barHeight}" 
                width="{barWidth - 1}%" 
                height="{barHeight}"
                fill="var(--text-accent)" 
                opacity="0.7"
                title="{scene.name}: {scene.length} chars"
              />
            {/each}
          </svg>
          <div class="chart-labels">
            <span>Fast Pacing (Action)</span>
            <span>Slow Pacing (Dialogue)</span>
          </div>
        </div>
      {:else}
        <div class="empty-chart">Start writing scenes to view pacing charts.</div>
      {/if}

      <h4 class="section-title">Dialogue / Action Balance</h4>
      <div class="balance-container glass">
        <div class="bar-legend">
          <span>Dialogue ({(metrics.dialogueRatio * 100).toFixed(0)}%)</span>
          <span>Action ({(metrics.actionRatio * 100).toFixed(0)}%)</span>
        </div>
        <div class="ratio-progress">
          <div class="progress-fill dialogue" style="width: {metrics.dialogueRatio * 100}%"></div>
          <div class="progress-fill action" style="width: {metrics.actionRatio * 100}%"></div>
        </div>
      </div>

      <h4 class="section-title">Top Speakers (Line Counts)</h4>
      <div class="speakers-list glass">
        {#each metrics.characters as char}
          <div class="speaker-row">
            <span class="speaker-name">{char.name}</span>
            <span class="speaker-lines">{char.count} lines</span>
          </div>
        {:else}
          <div class="empty-chart">No dialogue spoken yet.</div>
        {/each}
      </div>
    </div>
  {/if}
</div>

<style>
  .ai-sidebar {
    width: 320px;
    min-width: 320px;
    border-left: 1px solid var(--border-color);
    background-color: var(--bg-sidebar);
    display: flex;
    flex-direction: column;
    height: 100%;
    box-sizing: border-box;
  }

  .header {
    padding: 16px 20px;
    border-bottom: 1px solid var(--border-color);
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .header h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    color: var(--text-muted);
  }

  .settings-btn {
    background: transparent;
    border: none;
    cursor: pointer;
    font-size: 16px;
  }

  .api-key-config {
    padding: 16px;
    border-bottom: 1px solid var(--border-color);
    background: rgba(0, 0, 0, 0.2);
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: 12px;
  }

  .api-key-config p {
    margin: 0;
    color: var(--text-muted);
  }

  .key-input {
    background: var(--bg-editor-panel);
    border: 1px solid var(--border-color);
    border-radius: 4px;
    padding: 6px 10px;
    color: #fff;
    outline: none;
  }

  .btn-group {
    display: flex;
    gap: 8px;
  }

  .save-btn {
    background: var(--text-accent);
    color: #000;
    border: none;
    border-radius: 4px;
    padding: 6px 12px;
    font-weight: 600;
    cursor: pointer;
  }

  .cancel-btn {
    background: transparent;
    color: var(--text-muted);
    border: 1px solid var(--border-color);
    border-radius: 4px;
    padding: 6px 12px;
    cursor: pointer;
  }

  /* Tabs Layout */
  .sidebar-tabs {
    display: flex;
    border-bottom: 1px solid var(--border-color);
    background: rgba(0, 0, 0, 0.05);
  }

  .sidebar-tabs button {
    flex: 1;
    background: transparent;
    border: none;
    border-bottom: 2px solid transparent;
    padding: 10px;
    font-size: 11px;
    font-weight: 600;
    color: var(--text-muted);
    cursor: pointer;
    text-transform: uppercase;
    transition: all 0.2s ease;
  }

  .sidebar-tabs button.active {
    border-bottom-color: var(--text-accent);
    color: #fff;
    background: rgba(255, 255, 255, 0.02);
  }

  /* Chat area */
  .chat-area {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .message-history {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .message {
    display: flex;
    flex-direction: column;
    gap: 4px;
    max-width: 85%;
  }

  .message.user {
    align-self: flex-end;
  }

  .message.model {
    align-self: flex-start;
  }

  .sender-label {
    font-size: 10px;
    font-weight: 600;
    color: var(--text-muted);
    text-transform: uppercase;
  }

  .message.user .sender-label {
    text-align: right;
  }

  .message-text {
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid var(--border-color);
    border-radius: 8px;
    padding: 8px 12px;
    font-size: 12px;
    line-height: 1.4;
    white-space: pre-wrap;
  }

  .message.user .message-text {
    background: var(--text-accent);
    color: #000;
    border-color: transparent;
  }

  .input-area {
    padding: 12px;
    border-top: 1px solid var(--border-color);
    display: flex;
    gap: 8px;
  }

  .input-area input {
    flex: 1;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid var(--border-color);
    border-radius: 4px;
    padding: 6px 10px;
    color: #fff;
    outline: none;
    font-size: 12px;
  }

  .input-area button {
    background: var(--text-accent);
    color: #000;
    border: none;
    border-radius: 4px;
    padding: 6px 12px;
    font-weight: 600;
    cursor: pointer;
    font-size: 12px;
  }

  /* Auditor Area */
  .auditor-area {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .auditor-intro p {
    margin: 0 0 12px 0;
    font-size: 11px;
    line-height: 1.4;
    color: var(--text-muted);
  }

  .audit-btn {
    width: 100%;
    background: var(--text-accent);
    color: #000;
    border: none;
    border-radius: 6px;
    padding: 10px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s;
  }

  .audit-btn:hover {
    filter: brightness(1.15);
  }

  .audit-results {
    flex: 1;
    border-top: 1px solid var(--border-color);
    padding-top: 16px;
  }

  .audit-report-body {
    font-size: 11px;
    line-height: 1.5;
    color: var(--text-main);
    white-space: pre-wrap;
    font-family: var(--font-mono);
  }

  .empty-audit {
    font-size: 11px;
    color: var(--text-muted);
    font-style: italic;
    text-align: center;
    padding-top: 30px;
  }

  .audit-pulse {
    display: flex;
    justify-content: center;
    gap: 6px;
    padding-top: 40px;
  }

  /* Analytics Area */
  .analytics-area {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .section-title {
    margin: 0;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    color: var(--text-muted);
    letter-spacing: 0.5px;
  }

  .chart-container {
    padding: 12px;
    border: 1px solid var(--border-color);
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.01);
  }

  .chart-labels {
    display: flex;
    justify-content: space-between;
    font-size: 9px;
    color: var(--text-muted);
    margin-top: 8px;
  }

  .balance-container {
    padding: 12px;
    border: 1px solid var(--border-color);
    border-radius: 6px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .bar-legend {
    display: flex;
    justify-content: space-between;
    font-size: 10px;
    color: var(--text-muted);
  }

  .ratio-progress {
    height: 8px;
    border-radius: 4px;
    overflow: hidden;
    display: flex;
    background: rgba(255, 255, 255, 0.05);
  }

  .progress-fill.dialogue {
    background: var(--text-accent);
  }

  .progress-fill.action {
    background: #60a5fa;
  }

  .speakers-list {
    padding: 12px;
    border: 1px solid var(--border-color);
    border-radius: 6px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .speaker-row {
    display: flex;
    justify-content: space-between;
    font-size: 11px;
  }

  .speaker-name {
    font-weight: 600;
    color: var(--text-main);
  }

  .speaker-lines {
    color: var(--text-muted);
  }

  .empty-chart {
    font-size: 10px;
    color: var(--text-muted);
    font-style: italic;
    text-align: center;
    padding: 20px 0;
  }

  /* Loading indicator */
  .loading {
    display: flex;
    flex-direction: row;
    gap: 4px;
    align-items: center;
    padding: 12px;
  }

  .loading-dot {
    width: 6px;
    height: 6px;
    background: var(--text-muted);
    border-radius: 50%;
    animation: bounce 1.4s infinite ease-in-out both;
  }

  .loading-dot:nth-child(1) { animation-delay: -0.32s; }
  .loading-dot:nth-child(2) { animation-delay: -0.16s; }

  @keyframes bounce {
    0%, 80%, 100% { transform: scale(0); }
    40% { transform: scale(1.0); }
  }
</style>
