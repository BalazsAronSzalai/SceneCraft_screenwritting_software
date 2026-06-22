import * as Y from 'yjs';

export class SimpleCollabProvider {
  private socket: WebSocket | null = null;
  private ydoc: Y.Doc;
  private room: string;
  private serverUrl: string;

  constructor(ydoc: Y.Doc, room: string, serverUrl = 'wss://y-websocket.fly.dev') {
    this.ydoc = ydoc;
    this.room = room;
    this.serverUrl = serverUrl;
    this.connect();
  }

  private connect() {
    const url = `${this.serverUrl}/room/${this.room}`;
    this.socket = new WebSocket(url);
    this.socket.binaryType = 'arraybuffer';

    this.socket.onopen = () => {
      console.log(`Connected to collaboration room: ${this.room}`);
      const state = Y.encodeStateAsUpdate(this.ydoc);
      this.sendMsg(state);
    };

    this.socket.onmessage = (event) => {
      try {
        const data = new Uint8Array(event.data);
        Y.applyUpdate(this.ydoc, data, this);
      } catch (err) {
        console.error('Error applying sync update:', err);
      }
    };

    this.ydoc.on('update', (update, origin) => {
      if (origin !== this) {
        this.sendMsg(update);
      }
    });

    this.socket.onclose = () => {
      console.log('Collaboration connection closed.');
    };
  }

  private sendMsg(data: Uint8Array) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(data);
    }
  }

  public disconnect() {
    if (this.socket) {
      this.socket.close();
    }
  }
}
