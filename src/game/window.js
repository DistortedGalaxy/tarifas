// The glass transmits mostly low frequencies. Even a small gap lets in
// high frequencies, while wind builds as more of the pane goes down.
export function transmission(open) {
  const gap = Math.sqrt(open);
  return {
    cutoff: 950 * 15 ** gap,
    level: .45 + .55 * gap,
    pan: -.32 * gap,
    engine: .38 * gap,
    town: 190 + 1050 * gap,
    wind: 500 + 1600 * open,
  };
}

export class DriverWindow {
  constructor(ctx, out, engine) {
    this.input = new BiquadFilterNode(ctx, { type: 'lowpass', Q: -3, frequency: 950 });
    this.level = this.input.connect(new GainNode(ctx, { gain: .45 }));
    this.pan = this.level.connect(new StereoPannerNode(ctx));
    this.pan.connect(out);
    // Keep the low structural engine sound inside. Only the brighter
    // harmonics come through the opening from the driver's side.
    this.engine = engine.connect(new BiquadFilterNode(ctx, { type: 'highpass', frequency: 320 }))
      .connect(new GainNode(ctx, { gain: 0 }));
    this.engine.connect(this.input);
  }

  update(open, town, wind, t) {
    if (open === this.open) return;
    this.open = open;
    const p = transmission(open);
    const set = (param, value) => param.setTargetAtTime(value, t, .045);
    set(this.input.frequency, Math.min(this.input.context.sampleRate * .48, p.cutoff));
    set(this.level.gain, p.level);
    set(this.pan.pan, p.pan);
    set(this.engine.gain, p.engine);
    set(town.filter.frequency, p.town);
    set(wind.filter.frequency, p.wind);
  }
}
