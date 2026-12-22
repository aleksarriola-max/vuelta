// Runs on the audio thread. Brings the microphone down to 16,000 samples a
// second and hands over a tenth of a second at a time, as 16-bit sound.
class Ear extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ratio = sampleRate / 16000;
    this.next = 0; // where the next output sample ends, in input samples
    this.sum = 0;
    this.n = 0;
    this.out = new Int16Array(1600);
    this.at = 0;
  }
  process([input]) {
    const mic = input[0];
    if (!mic) return true;
    for (const s of mic) {
      this.sum += s;
      this.n++;
      this.next++;
      if (this.next < this.ratio) continue;
      this.next -= this.ratio;
      const v = Math.max(-1, Math.min(1, this.sum / this.n));
      this.out[this.at++] = v * 32767;
      this.sum = this.n = 0;
      if (this.at === this.out.length) {
        this.port.postMessage(this.out.buffer, [this.out.buffer]);
        this.out = new Int16Array(1600);
        this.at = 0;
      }
    }
    return true;
  }
}
registerProcessor("ear", Ear);
