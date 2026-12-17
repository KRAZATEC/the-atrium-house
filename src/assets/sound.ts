import type { Vector3 } from "three";
import type { Store } from "../state/project";
export class Soundscape {
  private ctx?: AudioContext;
  private master?: GainNode;
  private bed?: GainNode;
  private tone?: OscillatorNode;
  private sources = new Map<
    string,
    { node: OscillatorNode; pan: PannerNode; gain: GainNode }
  >();
  private wind?: GainNode;
  private ambience = 0.32;
  weather(amount: number, rain: number) {
    this.ambience = amount;
    if (this.ctx && this.wind)
      this.wind.gain.setTargetAtTime(
        amount * rain * 0.34,
        this.ctx.currentTime,
        0.13,
      );
  }
  private nextBeat = 0;
  constructor(private store: Store) {}
  get volume() {
    return this.store.state.volume ?? 0.35;
  }
  get muted() {
    return !!this.store.state.flags["audio.muted"];
  }
  get count() {
    return this.sources.size;
  }
  get status() {
    return this.ctx?.state ?? "off";
  }
  start() {
    if (!this.ctx && window.AudioContext) {
      const ctx = (this.ctx = new AudioContext());
      this.master = ctx.createGain();
      this.master.connect(ctx.destination);
      this.bed = ctx.createGain();
      this.bed.gain.value = 0.022;
      this.bed.connect(this.master);
      this.tone = ctx.createOscillator();
      this.tone.type = "sine";
      this.tone.connect(this.bed);
      this.tone.start();
      const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const samples = noise.getChannelData(0);
      let seed = 317;
      for (let i = 0; i < samples.length; i++)
        samples[i] = (seed = (seed * 16807) % 2147483647) / 1073741824 - 1;
      const source = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 2850;
      this.wind = ctx.createGain();
      this.wind.gain.value = 0;
      source.buffer = noise;
      source.loop = true;
      source.connect(filter).connect(this.wind).connect(this.master);
      source.start();
    }
    if (this.ctx) {
      void this.ctx.resume();
      this.adjust();
    }
  }
  adjust() {
    const ctx = this.ctx;
    if (ctx)
      this.master!.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        ctx.currentTime,
        0.02,
      );
  }
  suspend() {
    for (const { node } of this.sources.values()) node.stop();
    this.sources.clear();
    void this.ctx?.suspend();
  }
  listen(pos: Vector3, dir: Vector3, room: string) {
    const c = this.ctx;
    if (!c) return;
    c.listener.setPosition(pos.x, pos.y, pos.z);
    c.listener.setOrientation(dir.x, dir.y, dir.z, 0, 1, 0);
    const id = [...room].reduce((n, k) => n + k.charCodeAt(0), 0);
    this.tone!.frequency.setTargetAtTime(
      55 * 2 ** ((id % 13) / 12),
      c.currentTime,
      0.5,
    );
    this.bed!.gain.setTargetAtTime(
      this.ambience * (0.065 + 0.021 * Math.sin(c.currentTime * 0.61)),
      c.currentTime,
      0.16,
    );
  }
  source(id: string, p: Vector3, f: number, on: boolean, melody = false) {
    const ctx = this.ctx;
    if (!ctx) return;
    let s = this.sources.get(id);
    if (!on) {
      if (s) {
        s.node.stop();
        this.sources.delete(id);
      }
      return;
    }
    if (!s) {
      const node = ctx.createOscillator(),
        pan = ctx.createPanner(),
        gain = ctx.createGain();
      pan.refDistance = 1.5;
      pan.rolloffFactor = 2;
      pan.distanceModel = "inverse";
      pan.setPosition(p.x, p.y, p.z);
      node.type = melody ? "triangle" : "sine";
      node.connect(gain).connect(pan).connect(this.master!);
      node.frequency.value = f;
      gain.gain.value = melody ? 0.085 : 0.032;
      node.start();
      s = { node, pan, gain };
      this.sources.set(id, s);
    }
    if (melody) {
      const beat = Math.floor(ctx.currentTime * 2.6);
      const frequency = f * 2 ** ([0, 7, 12, 10, 3, 7, 14, 12][beat % 8] / 12);
      if (s.node.frequency.value !== frequency) {
        s.node.frequency.value = frequency;
        s.gain.gain.setValueAtTime(0.1, ctx.currentTime);
        s.gain.gain.setTargetAtTime(0.009, ctx.currentTime, 0.16);
      }
    }
  }
  phrase(p: Vector3, alternate: boolean) {
    const c = this.ctx;
    if (!c || c.currentTime < this.nextBeat) return;
    this.nextBeat = c.currentTime + 0.65;
    for (const [i, n] of (alternate
      ? [7, 10, 14, 19]
      : [0, 4, 7, 12]
    ).entries()) {
      const o = c.createOscillator(),
        g = c.createGain(),
        pan = c.createPanner(),
        t = c.currentTime + i * 0.115;
      pan.setPosition(p.x, p.y, p.z);
      pan.refDistance = 1.5;
      o.frequency.value = 220 * 2 ** (n / 12);
      o.type = "triangle";
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.16);
      o.connect(g).connect(pan).connect(this.master!);
      o.start(t);
      o.stop(t + 1.18);
    }
  }
}
