// On trial: the cab as Paris Apostolopoulos would have it steer, lean, brake and sound (PR 544), as fast as today's and with the same pull. Nobody downloads this but who opens the game with ?drive=octavia.
// When it is decided this file goes: either his changes take the place of what they replace here, or nothing does.
import { Engine } from '../game/engine.js';
import { Car, clamp, DRY, G, lockAt, PARTS, WET, WHEELBASE } from './drive.js';

const OVER = 1.05; // times the grip that full lock asks for: just enough to hear the tyres. With more the cab turns no tighter and only runs wide
const SHORT = 0.35; // seconds: whoever turns the wheel for less than that has only corrected the way, and has it back at once. Or the shortest press of a key turns the cab by ten degrees
/** The seven gears of a Škoda Octavia 1.6 TDI: km/h at 5,000 turns. */
const GEARS = [29, 54, 81, 112, 146, 188, 235];
const BODY = { pitch: [170, 21, 0.55], roll: [160, 20, 0.58] }; // under two degrees on the hardest brake and about two in a hard turn, and hardly any swing after it
const SPRINGS = { heave: [52, 8], nod: [66, 10], sway: [100, 13] }; // the body gives way once and has settled

export class Octavia extends Car {
  get body() { return BODY; }

  step(dt, input, wet, movers) {
    const c = Math.cos(this.h), s = Math.sin(this.h);
    const mu = DRY - WET * wet * (this.tyres ? PARTS.tyres : 1), T = this.tune, bite = this.brakes ? PARTS.brakes : T.brake;
    const speed = Math.abs(this.v);

    // full lock shrinks with speed, and to what the tyres can hold unless the handbrake is to let them go
    const loose = input.hand && this.v > 5, grip = mu * G * T.grip * (loose ? 0.62 : 1);
    const want = input.steer * (loose ? lockAt(speed) : Math.min(lockAt(speed), Math.atan((OVER * grip * WHEELBASE) / speed ** 2)));
    // the wheel has some weight: hands turn it, and faster still against where it is. Let go, it runs back by itself, as the road pulls the front wheels straight: lazily at a walk, briskly at speed
    if (input.steer) (this.held = this.turning ? this.held + dt : dt), (this.turning = true);
    else (this.held = Math.min(this.held, SHORT)), (this.turning = false);
    if (!input.steer && this.wheeling * this.steer > 0) this.wheeling = 0;
    const against = want * this.steer < 0, pull = !input.steer ? 4.5 + Math.min(speed, 16) * 0.6 + 16 * (1 - this.held / SHORT) : against ? 13 : 17, most = against ? 4.2 : 3;
    this.wheeling = clamp(this.wheeling + ((want - this.steer) * pull ** 2 - this.wheeling * pull * (input.steer ? 2 : 1.7)) * dt, -most, most);
    this.steer += this.wheeling * dt;

    // engine, drag and hill are today's
    const grade = (this.road(this.x + c, this.z + s) - this.road(this.x - c, this.z - s)) / 2;
    let a = -G * grade * 0.85 - 0.0011 * T.drag * this.v * speed - Math.sign(this.v) * 0.14;
    if (input.gas > 0) {
      if (this.v < -0.4) a += 7;
      else a += input.gas * T.pull * Math.min(3.7, 46 / (speed + 3)) * (this.v > T.most ? 0 : 1);
    }
    let brake = 0, abs = false;
    if (input.brake > 0) {
      if (this.v > 0.4) {
        // the pedal asks for the same on any road. What a wet one cannot hold the ABS lets go and takes back, nine times a second: the wheels never lock, and it still steers
        const asks = input.brake * 9.2 * DRY * bite, holds = 9.2 * mu * bite;
        (abs = asks > holds * 1.05 && this.v > 2), (brake = Math.min(asks, holds)), (this.hold = 1.2);
        if (abs) {
          const was = this.beat;
          this.beat = (was + dt * 9) % 1;
          if (this.beat < was) this.pulse?.();
          brake *= 1 + 0.15 * Math.sin(this.beat * 2 * Math.PI);
        }
      } else if (input.stay || (this.hold -= dt) > 0) brake = 9;
      else if (this.v > -7) a -= input.brake * 2.6;
    } else this.hold = 0;
    if (input.hand) brake = Math.max(brake, 5.2 * mu * (1 - 0.8 * Math.abs(input.steer)));
    if (!input.gas && !input.brake && speed < 0.35) brake = Math.max(brake, 2.5);
    if (brake) {
      const dv = brake * dt;
      if (speed <= dv) (this.v = 0), (a = 0);
      else this.v -= Math.sign(this.v) * dv;
    }
    this.v += a * dt;
    this.braking = brake > 1 || (input.brake > 0 && this.v > 0.4);

    // cornering limited by grip; beyond it the car runs wide
    this.drift += ((loose ? 1 : 0) - this.drift) * Math.min(1, dt * (loose ? 8 : 2.5));
    let yaw = (this.v * Math.tan(this.steer)) / WHEELBASE;
    const latAcc = yaw * this.v;
    if (Math.abs(latAcc) > grip) yaw *= grip / Math.abs(latAcc);
    yaw += this.drift * (input.steer - Math.atan2(-this.side, speed + 1) * 2) * Math.min(1, speed / 9);
    this.yaw += (yaw - this.yaw) * Math.min(1, dt * 16);
    const slip = Math.abs(latAcc) > grip * 0.92 ? clamp((Math.abs(latAcc) - grip * 0.92) * 0.18, 0, 2.6) : 0;
    this.side += (-Math.sign(this.steer * this.v) * slip - this.side) * Math.min(1, dt * (5 - 3.4 * this.drift));
    this.slip = Math.abs(this.side) + clamp((Math.abs(latAcc) / grip - 0.92) * 6, 0, 1) + (!abs && brake > 7.5 * mu * bite && speed > 7 ? 0.82 : 0); // on the brakes the tyres are only just heard
    this.go(dt, a, brake, speed, c, s, movers);

    // automatic gearbox, only heard and seen here: with a light foot it changes up early, at full gas it lets the engine pull to 4,100 turns and goes back down for more
    if (speed < 1 || this.gear < 1) this.gear = 1;
    else if ((this.changing -= dt) < -0.25) {
      const now = (speed * 18) / GEARS[this.gear - 1], to = now > 2.6 + 1.5 * input.gas && this.gear < 7 ? 1 : now < 1.2 + 0.8 * input.gas && this.gear > 1 ? -1 : 0;
      if (to) (this.gear += to), (this.changing = 0.2);
    }
    const target = Math.max(0.82 + (this.gear === 1 ? input.gas * 0.8 : 0), ((speed * 18) / GEARS[this.gear - 1]) * T.revs);
    this.rpm += (Math.min(target, 6.2) - this.rpm) * Math.min(1, dt * 8);
  }
}

/** What one hears of it in place of today's engine, road and wind. */
function hum(car, gas, rain, wet) {
  this.constructor.prototype.update.call(this, car, gas, rain, wet);
  if (!this.ctx) return;
  this.engine ??= new Engine(this.ctx, this.out);
  const t = this.now, set = (p, v, slow = 0.06) => p.setTargetAtTime(v, t, slow), sp = Math.abs(car.v), air = this.open || 0; // of two that begin at the same moment the later one counts
  this.road.filter.type = 'lowpass';
  set(this.road.filter.Q, 0.3), set(this.wind.filter.frequency, 300);
  this.engine.update(set, car.rpm, gas, car.tune.noise);
  set(this.eng.gain, 0);
  set(this.road.gain, Math.min(0.055, sp * 0.0026) * (1 + air * 0.7));
  set(this.road.filter.frequency, 220 + sp * 4 + wet * 160);
  set(this.wind.gain, Math.min(0.05, sp * sp * 0.00008) * (1 + air * 0.9) + air * Math.min(0.03, sp * 0.002));
}

/** Changes a cab from today's to this one and back, also while it drives. pad: the controller. head: how far the driver's head goes with the car, for main.js. Returns what does it, and says which one it is then. */
export function trial(car, sound, pad, head) {
  /** The ABS has let go once more: a dull knock under the foot, never twice the same. */
  const felt = () => (sound.burst(110 + Math.random() * 50, 0.7, 0.07, 0.05 + Math.random() * 0.03, 'lowpass', 60), pad.shake(0.12, 50));
  const usual = { springs: car.springs.k, head: { ...head } };
  return (on = !(car instanceof Octavia)) => {
    Object.setPrototypeOf(car, on ? Octavia.prototype : Car.prototype);
    Object.assign(car, { held: SHORT, turning: false, wheeling: 0, changing: 0, beat: 0, gear: Math.min(car.gear, 5), pulse: felt });
    car.springs.k = on ? SPRINGS : usual.springs;
    Object.assign(head, on ? { nod: 0.0015, tilt: 0.0018 } : usual.head);
    if (on) sound.update = hum;
    else {
      delete sound.update;
      if (sound.engine) {
        sound.engine.loud.gain.setTargetAtTime(0, sound.now, 0.06);
        sound.road.filter.type = 'bandpass';
        sound.road.filter.Q.setTargetAtTime(0.6, sound.now, 0.06), sound.wind.filter.frequency.setTargetAtTime(500, sound.now, 0.06);
      }
    }
    return on;
  };
}
