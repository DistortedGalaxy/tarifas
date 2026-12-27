// What a phone waits for between two pictures, once our own code is through with one: the browser puts the page together, the card draws, the screen has its own beat. The time from one picture to the next says nothing of it,
// and neither does any other number that a browser gives us. So for a few dozen pictures the page asks itself, over and over, whether it is free, and whether the card has finished. Only while something is tried: picture/costs.js.
export class Waits {
  /** gl: the card. free(now): the page has nothing else to do. */
  constructor(gl, free = () => {}) {
    Object.assign(this, { gl, free, last: [0, 0, 0], open: [], done: 0, on: false });
    const { port1, port2 } = (this.pipe = new MessageChannel());
    port1.onmessage = () => this.turn();
    this.ask = () => port2.postMessage(0);
  }
  /** Our own code is through with a picture. */
  after(now) {
    const { gl } = this;
    this.done = now;
    this.idle = false;
    this.open.push([gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), now]);
    gl.flush();
    if (!this.on) (this.on = true), this.ask();
  }
  /** The next one begins. Returns ms, each since the end of our own code: until the browser was through with the page too, until the card had finished, until now. */
  before(now) {
    if (this.on) this.last[2] = now - this.done;
    return this.last;
  }
  turn() {
    if (!this.on) return;
    const { gl, last } = this, now = performance.now();
    if (!this.idle) (this.idle = true), (last[0] = now - this.done);
    while (this.open.length && gl.getSyncParameter(this.open[0][0], gl.SYNC_STATUS) !== gl.UNSIGNALED) {
      const [sync, at] = this.open.shift();
      gl.deleteSync(sync);
      last[1] = now - at;
    }
    this.ask();
    this.free(now);
  }
  stop() {
    this.on = false;
    for (const [sync] of this.open.splice(0)) this.gl.deleteSync(sync);
  }
}
