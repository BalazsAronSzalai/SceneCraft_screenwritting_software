<script lang="ts">
  import { slide } from 'svelte/transition';

  // Svelte 5 Runes for properties
  let { editor } = $props();

  let apiKey = $state(localStorage.getItem('gemini_api_key') || '');
  let isEditingKey = $state(!apiKey);
  let messages = $state<{ role: 'user' | 'model'; text: string }[]>([
    { role: 'model', text: 'Hello! I am your SceneCraft AI Assistant. I can analyze your script pacing, check formatting errors, or summarize your characters. Please supply a Gemini API key in settings to begin.' }
  ]);
  let inputMessage = $state('');
  let isLoading = $state(false);

  function saveApiKey() {
    localStorage.setItem('gemini_api_key', apiKey);
    isEditingKey = false;
  }

  async function handleSend() {
    if (!inputMessage.trim() || isLoading || !apiKey) return;

    const userText = inputMessage;
    messages = [...messages, { role: 'user', text: userText }];
    inputMessage = '';
    isLoading = true;

    // Gather script text to feed to Gemini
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
      isLoading = false;
    }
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
        return text;
      })
      .join('\n');
  }

  async function runQuickTask(task: string) {
    if (!apiKey) {
      isEditingKey = true;
      return;
    }
    
    inputMessage = task;
    await handleSend();
  }
</script>

<div class="ai-sidebar glass">
  <div class="header">
    <h3>AI Assistant</h3>
    <button class="settings-btn" onclick={() => isEditingKey = !isEditingKey}>⚙️</button>
  </div>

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

  <div class="quick-prompts">
    <button class="prompt-pill" onclick={() => runQuickTask('Analyze script pacing and scene length distribution.')}>⏱️ Analyze Pacing</button>
    <button class="prompt-pill" onclick={() => runQuickTask('Identify character voices and summarize them.')}>👥 Character Voice</button>
    <button class="prompt-pill" onclick={() => runQuickTask('Check formatting for industry-standard compliance.')}>🔍 Format Check</button>
  </div>

  <div class="chat-area">
    <div class="message-history">
      {#each messages as msg}
        <div class="message {msg.role}">
          <div class="sender-label">{msg.role === 'user' ? 'You' : 'SceneCraft AI'}</div>
          <div class="message-text">{msg.text}</div>
        </div>
      {/each}
      {#if isLoading}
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
        placeholder={apiKey ? "Ask about pacing, scenes..." : "Provide API Key to chat..."}
        disabled={!apiKey}
        onkeydown={(e) => e.key === 'Enter' && handleSend()}
      />
      <button onclick={handleSend} disabled={!apiKey || isLoading}>Send</button>
    </div>
  </div>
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

  .quick-prompts {
    padding: 12px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    border-bottom: 1px solid var(--border-color);
  }

  .prompt-pill {
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid var(--border-color);
    border-radius: 20px;
    padding: 4px 12px;
    font-size: 11px;
    color: var(--text-main);
    cursor: pointer;
    transition: background 0.2s;
  }

  .prompt-pill:hover {
    background: rgba(255, 255, 255, 0.1);
  }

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
