/*
 * SPDX-FileCopyrightText: 2026 GHYS Nathan
 * SPDX-License-Identifier: Apache-2.0
 *
 * ARES — lecteur WebGL2 des thèmes animés pour Wallpaper Engine (projets « web ») et navigateur.
 * Mêmes shaders que la ROM (assets AGSL d'AresEye, traduits en GLSL ES 3.00 par scripts/da/gen_we_wallpapers.py).
 * Comportements portés : AresBrain.kt (scènes) et EyeBrain (via nocta-eye, Python). Particules : canevas 2D.
 * Configuration injectée par la page : window.ARES = { id, brain, period, marks, fixed, spinKeep, gamma, expo,
 *   geom: [cx, cy, aw, bh], shaders: { direct, ascii }, palettes: { id: { accent, deep, metal, hot, ink } },
 *   defaults: { palette, ascii } }.
 * Propriétés utilisateur Wallpaper Engine : palette (combo), ascii (bool), fps (curseur).
 * Hors Wallpaper Engine : ?ascii=1&palette=thrace dans l'URL.
 */
(function () {
    'use strict';
    const A = window.ARES;
    const cv = document.getElementById('gl');
    const fxc = document.getElementById('fx');
    const g2 = fxc.getContext('2d');
    const dbg = new URLSearchParams(location.search).has('debug');
    const gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power', preserveDrawingBuffer: dbg });
    if (!gl) { document.body.innerHTML = '<p style="color:#ff4438;font:16px monospace">WebGL2 indisponible</p>'; return; }

    // ------------------------------------------------------------------ réglages
    const qs = new URLSearchParams(location.search);
    let ascii = qs.has('ascii') ? qs.get('ascii') === '1' : !!A.defaults.ascii;
    let palId = A.fixed || qs.get('palette') || A.defaults.palette || 'sang';
    let fpsCap = 60;
    let paused = false;

    const hex = (h) => [parseInt(h.substr(1, 2), 16) / 255, parseInt(h.substr(3, 2), 16) / 255, parseInt(h.substr(5, 2), 16) / 255];
    const css = (rgb, a) => `rgba(${Math.round(rgb[0] * 255)},${Math.round(rgb[1] * 255)},${Math.round(rgb[2] * 255)},${a})`;
    function pal() { return A.palettes[palId] || A.palettes.sang; }

    // ------------------------------------------------------------------ GL
    const VS = '#version 300 es\nconst vec2 P[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));\n' +
        'void main(){gl_Position=vec4(P[gl_VertexID],0,1);}';
    function compile(fs) {
        const mk = (t, s) => {
            const o = gl.createShader(t);
            gl.shaderSource(o, s);
            gl.compileShader(o);
            if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
            return o;
        };
        const p = gl.createProgram();
        gl.attachShader(p, mk(gl.VERTEX_SHADER, VS));
        gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
        return { p, loc: {} };
    }
    const progs = {};
    function prog() {
        const k = ascii ? 'ascii' : 'direct';
        if (!progs[k]) {
            try { progs[k] = compile(A.shaders[k]); } catch (e) {
                console.error('ARES shader', k, e); progs[k] = null;
                if (qs.has('debug')) { const d = document.createElement('pre'); d.style.cssText = 'position:fixed;top:0;color:#ff4438;z-index:9;white-space:pre-wrap'; d.textContent = String(e); document.body.appendChild(d); }
            }
        }
        return progs[k];
    }
    const vao = gl.createVertexArray();
    const tex = gl.createTexture();

    let P = null;
    function U(name, ...v) {
        if (!P) return;
        let l = P.loc[name];
        if (l === undefined) l = P.loc[name] = gl.getUniformLocation(P.p, name);
        if (l === null) return;
        switch (v.length) {
            case 1: gl.uniform1f(l, v[0]); break;
            case 2: gl.uniform2f(l, v[0], v[1]); break;
            case 3: gl.uniform3f(l, v[0], v[1], v[2]); break;
            default: gl.uniform4f(l, v[0], v[1], v[2], v[3]);
        }
    }

    // ------------------------------------------------------------------ atlas de glyphes (comme AresRenderer)
    const RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
    const DIRS = "-/|\\";
    const N_RAMP = 44;
    let cell = [9, 16], atlasFor = 0, nRamp = N_RAMP;
    function buildAtlas(H) {
        const cw = Math.max(7, Math.round(H / 150));
        const ch = Math.round(cw * 1.75);
        const font = `bold ${Math.round(ch * 0.78)}px "DejaVu Sans Mono", Consolas, "Liberation Mono", monospace`;
        const c1 = document.createElement('canvas');
        c1.width = cw; c1.height = ch;
        const x1 = c1.getContext('2d', { willReadFrequently: true });
        x1.font = font; x1.textAlign = 'center'; x1.textBaseline = 'middle'; x1.fillStyle = '#fff';
        const cov = (c) => {
            x1.clearRect(0, 0, cw, ch);
            x1.fillText(c, cw / 2, ch / 2);
            const d = x1.getImageData(0, 0, cw, ch).data;
            let s = 0;
            for (let i = 3; i < d.length; i += 4) s += d[i];
            return s;
        };
        const uniq = [...new Set(RAMP.split(''))];
        const all = uniq.map((c) => [cov(c), c]).sort((a, b) => a[0] - b[0]);
        const cmax = all[all.length - 1][0];
        const pool = all.slice(), ramp = [];
        for (let i = 0; i < N_RAMP; i++) {
            const t = cmax * i / (N_RAMP - 1);
            let bi = 0;
            for (let j = 1; j < pool.length; j++) if (Math.abs(pool[j][0] - t) < Math.abs(pool[bi][0] - t)) bi = j;
            ramp.push(pool.splice(bi, 1)[0]);
        }
        ramp.sort((a, b) => a[0] - b[0]);
        const chars = ramp.map((r) => r[1]).concat(DIRS.split(''));
        const at = document.createElement('canvas');
        at.width = cw * chars.length; at.height = ch;
        const xa = at.getContext('2d');
        xa.font = font; xa.textAlign = 'center'; xa.textBaseline = 'middle'; xa.fillStyle = '#fff';
        chars.forEach((c, i) => xa.fillText(c, i * cw + cw / 2, ch / 2));
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, at);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        cell = [cw, ch];
        nRamp = ramp.length;
        atlasFor = H;
        fx.unit = ch;
    }

    // ------------------------------------------------------------------ particules (Particles.kt)
    const fx = {
        list: [], unit: 16, MAX: 220,
        sparks(x, y, n, power) {
            const CH = "*+x'.`,:;";
            for (let i = 0; i < n && this.list.length < this.MAX; i++) {
                const a = Math.random() * 6.2832, sp = this.unit * (6 + Math.random() * 22) * power, life = 0.45 + Math.random() * 0.6;
                this.list.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - this.unit * 6, life, max: life, ch: CH[Math.floor(Math.random() * CH.length)], k: 0 });
            }
        },
        zzz(x, y) {
            if (this.list.length >= this.MAX) return;
            this.list.push({ x, y, vx: this.unit * 1.2, vy: -this.unit * 2.2, life: 3.2, max: 3.2, ch: Math.random() < 0.5 ? 'Z' : 'z', k: 1 });
        },
        glyph(x, y, ch, rgb) {
            if (this.list.length >= this.MAX) return;
            this.list.push({ x, y, vx: (Math.random() - 0.5) * this.unit * 2, vy: -this.unit * 3.2, life: 1.8, max: 1.8, ch, k: 2, rgb, ph: Math.random() * 6 });
        },
        active() { return this.list.length > 0; },
        update(dt) {
            for (let i = this.list.length - 1; i >= 0; i--) {
                const p = this.list[i];
                p.life -= dt;
                if (p.life <= 0) { this.list.splice(i, 1); continue; }
                if (p.k === 0) { p.vy += this.unit * 30 * dt; p.vx *= 1 - 1.8 * dt; p.vy *= 1 - 1.8 * dt; }
                p.x += p.vx * dt; p.y += p.vy * dt;
            }
        },
        draw() {
            g2.clearRect(0, 0, fxc.width, fxc.height);
            if (!this.list.length) return;
            const pl = pal(), acc = hex(pl.accent), hot = hex(pl.hot), deep = hex(pl.deep), ink = hex(pl.ink);
            const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
            g2.textAlign = 'center';
            for (const p of this.list) {
                const t = p.life / p.max;
                if (p.k === 0) {
                    const c = t > 0.5 ? mix(acc, hot, (t - 0.5) * 2) : mix(deep, acc, t * 2);
                    g2.fillStyle = css(c, t);
                    g2.font = `bold ${this.unit * (0.7 + 0.5 * t)}px monospace`;
                    g2.fillText(p.ch, p.x, p.y);
                } else if (p.k === 2) {
                    const a = t > 0.85 ? (1 - t) / 0.15 : t / 0.85;
                    g2.fillStyle = css(p.rgb === 'acc' ? acc : (p.rgb || ink), a);
                    g2.font = `bold ${this.unit * 1.5 * (1.2 - 0.2 * t)}px monospace`;
                    g2.fillText(p.ch, p.x + Math.sin((p.max - p.life) * 3 + p.ph) * this.unit * 0.5, p.y);
                } else {
                    const a = (t > 0.8 ? (1 - t) / 0.2 : t / 0.8) * 0.85;
                    g2.fillStyle = css(ink, a);
                    g2.font = `bold ${this.unit * (p.ch === 'Z' ? 1.6 : 1.1) * (1.4 - 0.4 * t)}px monospace`;
                    g2.fillText(p.ch, p.x, p.y);
                }
            }
        },
    };

    // ------------------------------------------------------------------ AresBrain (AresBrain.kt)
    function AresBrain() {
        const b = {
            time: 0, story: 0, look: [0, 0], v: [0, 0], tgt: [0, 0], energy: 0, spin: [0, 0], touch: [0, 0], press: 0, hold: 0,
            ripple: [0, 0, 9, 0], glitch: 0, glitchSpike: 0, heart: 0, scan: -1, seed: Math.random() * 50, night: false,
            touching: false, lastT: -100, lastD: [0, 0], lastMove: [0, 0], lastTouchT: -100, lastProvoke: -100,
        };
        b.aim = (x, y, w, h, g) => {
            b.tgt = [Math.max(-1, Math.min(1, (x - g[0]) / (w * 0.5))), Math.max(-1, Math.min(1, -(y - g[1]) / (h * 0.35)))];
        };
        b.hover = (x, y, w, h, g) => { b.aim(x, y, w, h, g); b.lastTouchT = b.time; b.touch[0] = x; b.touch[1] = y; };
        b.down = (x, y, w, h, g) => {
            const dbl = b.time - b.lastT < 0.32 && Math.hypot(x - b.lastD[0], y - b.lastD[1]) < w * 0.06;
            b.lastT = b.time; b.lastD = [x, y];
            b.touching = true; b.touch = [x, y]; b.lastMove = [x, y]; b.hold = 0;
            b.lastTouchT = b.lastProvoke = b.time;
            b.aim(x, y, w, h, g);
            if (dbl) { b.ripple = [x, y, 0, 1]; b.energy = Math.min(1, b.energy + 0.4); b.glitchSpike = 0.6; fx.sparks(x, y, 40, 1.4); }
            else { b.ripple = [x, y, 0, 0.75]; b.energy = Math.min(1, b.energy + 0.18); fx.sparks(x, y, 14, 0.8); }
            if (A.period > 0 && A.marks.length) {
                const t = b.story % A.period;
                const nx = A.marks.find((m) => m > t + 0.4);
                const next = nx !== undefined ? nx : A.marks[0] + A.period;
                b.story += (next - 0.15) - t;
            }
        };
        b.move = (x, y, w, h, g) => {
            if (!b.touching) { b.hover(x, y, w, h, g); return; }
            const dx = (x - b.lastMove[0]) / w, dy = (y - b.lastMove[1]) / h;
            b.lastMove = [x, y]; b.touch = [x, y]; b.lastTouchT = b.time;
            b.aim(x, y, w, h, g);
            b.spin[0] += dx * 3.2; b.spin[1] -= dy * 3.2;
            if (!A.spinKeep) {
                b.spin[0] = Math.max(-0.45, Math.min(0.45, b.spin[0]));
                b.spin[1] = Math.max(-0.45, Math.min(0.45, b.spin[1]));
            }
        };
        b.up = () => { b.touching = false; };
        b.busy = () => b.touching || b.press > 0.02 || b.ripple[3] > 0.01 || b.energy > 0.05 || b.glitch > 0.01 ||
            Math.abs(b.tgt[0] - b.look[0]) + Math.abs(b.tgt[1] - b.look[1]) > 0.02;
        b.update = (dtIn) => {
            const dt = Math.min(dtIn, 0.05);
            b.time += dt; b.story += dt;
            if (!b.touching && b.time - b.lastTouchT > 3) {
                b.tgt = [0.35 * Math.sin(b.time * 0.21 + b.seed), 0.20 * Math.sin(b.time * 0.17 + b.seed * 1.7)];
            }
            const k = 60, c = 2 * Math.sqrt(k);
            for (let i = 0; i < 2; i++) { b.v[i] += (k * (b.tgt[i] - b.look[i]) - c * b.v[i]) * dt; b.look[i] += b.v[i] * dt; }
            b.press += ((b.touching ? 1 : 0) - b.press) * Math.min(1, dt * 10);
            if (b.touching) { b.hold += dt; if (b.hold > 0.35) b.energy = Math.min(1, b.energy + dt * 0.45); b.lastProvoke = b.time; }
            if (b.time - b.lastProvoke > 1.5) b.energy = Math.max(0, b.energy - dt * 0.12);
            if (!A.spinKeep && !b.touching) { b.spin[0] *= Math.exp(-dt * 3); b.spin[1] *= Math.exp(-dt * 3); }
            else if (A.spinKeep && !b.touching) b.spin[1] *= Math.exp(-dt * 2);
            b.ripple[2] += dt;
            if (b.ripple[2] > 1.8) b.ripple[3] = 0;
            b.glitchSpike = Math.max(0, b.glitchSpike - dt * 1.5);
            b.glitch = Math.max(b.glitchSpike, b.energy > 0.85 ? (b.energy - 0.85) * 2 : 0);
        };
        return b;
    }

    // ------------------------------------------------------------------ EyeBrain (portage de nocta-eye / EyeBrain.kt)
    const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
    function EyeBrain() {
        const R = Math.random;
        const b = {
            time: 0, gaze: [0, 0], open: 0, squint: 0, pupil: 0.30, slit: 0, anger: 0, veins: 0, glow: 0, ember: 0, glitch: 0,
            shake: [0, 0], seed: R() * 50, asleep: false, ripple: [0, 0, 0, 0], spiral: 0, heart: 0, scan: -1, night: false,
            rg: [0, 0], gv: [0, 0], tg: [0, 0], lid: 0, nextGlance: 1, saccadic: true, blinkPhase: -1, blinkDur: 0.18, nextBlink: 2,
            idle: 0, sleepiness: 0, surprise: 0, lastProvoke: -100, rageTime: 0, erupted: false, glitchSpike: 0, flinch: 0, zTimer: 0,
            pressed: false, hoverOn: false, tx: 0, ty: 0, lastT: [0, 0], speed: 0, lastDown: [-100, 0, 0], orbit: 0, orbitLast: null,
            dizzy: 0, pet: 0, content: 0, contentShown: 0, nextFloat: 0,
        };
        b.hover = (x, y) => {
            if (!b.hoverOn) b.lastT = [x, y];
            b.hoverOn = true; b.tx = x; b.ty = y; b.idle = 0;
            if (b.asleep && !b.pressed) return;
            if (b.sleepiness > 0.3) b.sleepiness = Math.max(0, b.sleepiness - 0.02);
        };
        b.leave = () => { b.hoverOn = false; b.orbitLast = null; b.nextGlance = 0.9 + R() * 1.2; };
        b.startBlink = (d) => { if (b.blinkPhase < 0) { b.blinkPhase = 0; b.blinkDur = d; } };
        b.down = (x, y, cx, cy, r) => {
            b.pressed = true; b.tx = x; b.ty = y; b.lastT = [x, y]; b.speed = 0; b.idle = 0; b.pet = 0;
            const [t0, x0, y0] = b.lastDown;
            const dbl = b.time - t0 < 0.35 && Math.hypot(x - x0, y - y0) < r * 0.6;
            b.lastDown = [dbl ? -100 : b.time, x, y];
            if (dbl) {
                b.ripple = [x - cx, y - cy, 0, 1]; b.surprise = 1; b.glitchSpike = Math.max(b.glitchSpike, 0.2);
                if (!b.asleep) return;
            }
            if (b.asleep || b.sleepiness > 0.6) {
                b.asleep = false; b.sleepiness = 0; b.surprise = 1; b.lid = Math.max(b.lid, 0.2); b.glitchSpike = Math.max(b.glitchSpike, 0.25);
                return;
            }
            b.sleepiness = 0;
            const ex = (x - cx) / r, ey = -(y - cy) / r, ix = b.rg[0] * 0.97, iy = b.rg[1] * 0.97;
            const onEye = Math.abs(ex) < 1.1 && ey > -0.45 && ey < 0.6;
            if (Math.hypot(ex - ix, ey - iy) < 0.62 && b.lid > 0.3) {
                b.anger = Math.min(1, b.anger + 0.30); b.lastProvoke = b.time; b.flinch = 1;
                b.glitchSpike = Math.max(b.glitchSpike, 0.45); b.startBlink(0.12);
                fx.sparks(x, y, 18 + Math.floor(b.anger * 26), 0.6 + b.anger);
            } else if (onEye) {
                b.anger = Math.min(1, b.anger + 0.12); b.lastProvoke = b.time; b.flinch = 0.5; fx.sparks(x, y, 8, 0.5);
            } else b.surprise = Math.max(b.surprise, 0.25);
        };
        b.up = () => { b.pressed = false; };
        b.busy = () => b.pressed || b.hoverOn || b.blinkPhase >= 0 || b.anger > 0.02 || b.surprise > 0.05 || b.flinch > 0.02 ||
            Math.abs(b.gv[0]) + Math.abs(b.gv[1]) > 0.02 || b.glitch > 0.01 || (b.lid < 0.95 && !b.asleep) || b.ripple[3] > 0 ||
            b.dizzy > 0.02 || Math.abs(b.content - b.contentShown) > 0.02;
        b.update = (dtIn, cx, cy, r) => {
            const dt = Math.min(dtIn, 0.05);
            b.time += dt;
            const T = b.time;
            if (!(b.pressed || b.hoverOn)) b.idle += dt;
            const tracking = b.pressed || b.hoverOn;
            if (tracking) {
                const v = Math.hypot(b.tx - b.lastT[0], b.ty - b.lastT[1]) / r / Math.max(dt, 1e-3);
                b.speed += (v - b.speed) * Math.min(1, dt * 10);
                b.lastT = [b.tx, b.ty];
                const ex = (b.tx - cx) / r, ey = -(b.ty - cy) / r;
                const onEye = Math.abs(ex) < 1.1 && ey > -0.45 && ey < 0.6;
                const dr = Math.hypot(ex, ey);
                if (dr > 0.3 && dr < 3.5 && b.speed > 0.2) {
                    const a = Math.atan2(ey, ex);
                    if (b.orbitLast !== null) {
                        let d = a - b.orbitLast;
                        if (d > Math.PI) d -= 2 * Math.PI;
                        if (d < -Math.PI) d += 2 * Math.PI;
                        b.orbit += d;
                    }
                    b.orbitLast = a;
                    if (Math.abs(b.orbit) > 4 * Math.PI) {
                        b.orbit = 0;
                        if (b.dizzy < 0.3) for (let i = 0; i < 3; i++) fx.glyph(cx + (i - 1) * r * 0.45, cy - r * 0.9, '?', null);
                        b.dizzy = 1; b.anger = Math.max(0, b.anger - 0.3);
                    }
                } else if (dr >= 3.5) { b.orbitLast = null; b.orbit *= 0.98; }
                if (b.pressed) {
                    const onSkin = Math.abs(ex) < 1.5 && ((ey > 0.65 && ey < 1.5) || (ey > -1.1 && ey < -0.5));
                    if (onSkin && b.speed > 0.25 && b.speed < 2.5) {
                        b.pet += dt;
                        if (b.pet > 0.8) {
                            b.content = Math.min(1, b.content + dt * 0.7); b.anger = Math.max(0, b.anger - dt * 0.6);
                            b.nextFloat -= dt;
                            if (b.nextFloat <= 0) { b.nextFloat = 0.45; fx.glyph(b.tx, b.ty - r * 0.15, '♥', 'acc'); }
                        }
                    } else if (b.speed > 2.5) b.pet = 0;
                    if (onEye && b.speed > 1.5) {
                        b.anger = Math.min(1, b.anger + dt * 0.30); b.lastProvoke = T;
                        if (R() < dt * 6) fx.sparks(b.tx, b.ty, 3, 0.4);
                    } else if (b.speed > 5) { b.anger = Math.min(1, b.anger + dt * 0.10); b.lastProvoke = T; }
                }
            } else b.speed = 0;
            b.dizzy = Math.max(0, b.dizzy - dt / 4.5);
            b.spiral = smooth(0, 0.6, b.dizzy);
            if (!(b.pressed && b.pet > 0.8)) b.content = Math.max(0, b.content - dt * 0.12);
            b.contentShown += (b.content - b.contentShown) * Math.min(1, dt * 3);
            if (b.ripple[3] > 0) { b.ripple[2] += dt; if (b.ripple[2] > 1.6) b.ripple[3] = 0; }
            if (T - b.lastProvoke > 2.5) b.anger = Math.max(0, b.anger - dt * 0.085);
            if (b.anger > 0.97) {
                b.rageTime += dt;
                if (b.rageTime > 1 && !b.erupted) { b.erupted = true; b.glitchSpike = 1; fx.sparks(cx, cy, 90, 2.2); b.ripple = [0, 0, 0, 1]; }
            } else { b.rageTime = 0; if (b.anger < 0.6) b.erupted = false; }
            const sleepStart = b.night ? 10 : 25;
            if (!tracking && b.anger < 0.05 && b.idle > sleepStart) {
                b.sleepiness = Math.min(1, b.sleepiness + dt / 15);
                if (b.sleepiness >= 1 && b.idle > sleepStart + 20) b.asleep = true;
            } else if (tracking) {
                b.sleepiness = Math.max(0, b.sleepiness - dt);
                if (b.asleep && b.speed > 3) { b.asleep = false; b.surprise = 0.6; }
            }
            const sl = Math.max(b.sleepiness, b.night ? 0.15 : 0);
            if (b.asleep) { b.zTimer -= dt; if (b.zTimer <= 0) { b.zTimer = 1.6; fx.zzz(cx + r * 0.75, cy - r * 0.35); } }
            if (tracking && !b.asleep) {
                const dx = (b.tx - cx) / r, dy = -(b.ty - cy) / r, n = Math.sqrt(dx * dx + dy * dy + 2.3 * 2.3);
                b.tg = [dx / n * 1.05, dy / n * 1.05]; b.saccadic = false;
            } else {
                b.nextGlance -= dt;
                if (b.nextGlance <= 0) {
                    const far = R() < 0.25, a = R() * 2 * Math.PI, m = far ? 0.45 + R() * 0.2 : R() * 0.25;
                    b.tg = [Math.cos(a) * m, Math.sin(a) * m * 0.7 - (sl > 0.5 ? 0.15 * sl : 0)];
                    b.nextGlance = (far ? 0.8 : 1.6) + R() * 2.6; b.saccadic = true;
                }
            }
            if (b.dizzy > 0.05) { const m = 0.45 * smooth(0, 0.5, b.dizzy); b.tg = [Math.cos(T * 5.5) * m, Math.sin(T * 5.5) * m * 0.8]; b.saccadic = false; }
            const l = Math.hypot(b.tg[0], b.tg[1]);
            if (l > 0.72) b.tg = [b.tg[0] * 0.72 / l, b.tg[1] * 0.72 / l];
            const k = b.saccadic ? 900 : 160, c = 2 * Math.sqrt(k), h = dt / 3;
            for (let s = 0; s < 3; s++) for (let i = 0; i < 2; i++) { b.gv[i] += (k * (b.tg[i] - b.rg[i]) - c * b.gv[i]) * h; b.rg[i] += b.gv[i] * h; }
            const tr = 0.004 + 0.02 * b.anger;
            b.gaze = [b.rg[0] + (Math.sin(T * 37) * 0.5 + Math.sin(T * 23 + 1) * 0.5) * tr, b.rg[1] + (Math.sin(T * 31 + 2) * 0.5 + Math.sin(T * 19) * 0.5) * tr];
            b.nextBlink -= dt;
            if (b.nextBlink <= 0 && !b.asleep) {
                b.startBlink(0.16 + R() * 0.06);
                b.nextBlink = b.anger > 0.5 ? 5 + R() * 5 : 2.5 + R() * 3.5;
                if (R() < 0.12) b.nextBlink = 0.25;
                if (sl > 0.4) b.blinkDur *= 1 + 2 * sl;
            }
            let closure = 0;
            if (b.blinkPhase >= 0) {
                b.blinkPhase += dt / b.blinkDur;
                const p = b.blinkPhase;
                closure = Math.min(1, Math.max(0, p < 0.35 ? p / 0.35 : 1 - (p - 0.35) / 0.65));
                if (p >= 1) b.blinkPhase = -1;
            }
            b.surprise = Math.max(0, b.surprise - dt * 0.9);
            b.flinch = Math.max(0, b.flinch - dt * 2.5);
            let base = 1 - 0.30 * b.anger - 0.62 * sl + 0.18 * b.surprise - 0.35 * b.flinch - 0.25 * b.contentShown - 0.18 * b.dizzy;
            if (b.asleep) base = 0;
            base = Math.min(1.2, Math.max(0, base));
            b.lid += (base - b.lid) * Math.min(1, dt * (base > b.lid ? 3.5 : 6));
            b.open = b.lid * (1 - closure);
            let pt = 0.30 + 0.012 * Math.sin(T * 1.3);
            if (tracking) pt -= 0.06 * (1 - Math.min(1, Math.hypot((b.tx - cx) / r, (b.ty - cy) / r) / 1.6));
            pt += 0.16 * b.surprise + 0.08 * sl - 0.05 * b.anger + 0.07 * b.contentShown;
            b.pupil += (pt - b.pupil) * Math.min(1, dt * 5);
            const a = b.anger;
            b.squint = Math.max(0.55 * a, 0.50 * b.contentShown) + 0.10 * b.flinch;
            b.slit += (smooth(0.72, 0.95, a) - b.slit) * Math.min(1, dt * 3);
            const vt = smooth(0.12, 0.8, a);
            b.veins += (vt - b.veins) * Math.min(1, dt * (vt > b.veins ? 1.2 : 0.35));
            b.glow = a * a * (0.65 + 0.35 * (0.5 + 0.5 * Math.sin(T * 7.5)));
            b.ember = smooth(0.5, 0.9, a);
            b.glitchSpike = Math.max(0, b.glitchSpike - dt * 1.6);
            if (a > 0.85 && R() < dt * 3) b.glitchSpike = Math.max(b.glitchSpike, 0.35);
            b.glitch = Math.min(1, b.glitchSpike);
            const sh = Math.max(0, a - 0.6) * 0.03 + b.flinch * 0.012 + b.glitchSpike * 0.01;
            b.shake = [(R() - 0.5) * 2 * sh, (R() - 0.5) * 2 * sh];
        };
        return b;
    }

    const isEye = A.brain === 'eye';
    const brain = isEye ? EyeBrain() : AresBrain();

    // ------------------------------------------------------------------ taille, géométrie
    let W = 0, H = 0, dpr = 1;
    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = Math.round(innerWidth * dpr); H = Math.round(innerHeight * dpr);
        cv.width = fxc.width = W; cv.height = fxc.height = H;
    }
    function geom() {
        const [cx, cy, aw, bh] = A.geom;
        return [cx * W, cy * H, Math.min(aw * W, bh * H)];
    }
    addEventListener('resize', resize);
    resize();

    // ------------------------------------------------------------------ entrées (souris Wallpaper Engine / navigateur)
    const pos = (e) => [e.clientX * dpr, e.clientY * dpr];
    addEventListener('pointermove', (e) => {
        const [x, y] = pos(e), g = geom();
        if (isEye) brain.hover(x, y); else brain.move(x, y, W, H, g);
    });
    addEventListener('pointerdown', (e) => {
        const [x, y] = pos(e), g = geom();
        if (isEye) brain.down(x, y, g[0], g[1], g[2]); else brain.down(x, y, W, H, g);
    });
    addEventListener('pointerup', () => brain.up());
    document.addEventListener('pointerleave', () => { if (isEye) brain.leave(); brain.up(); });

    // ------------------------------------------------------------------ propriétés Wallpaper Engine
    window.wallpaperPropertyListener = {
        applyUserProperties(p) {
            if (p.palette && !A.fixed) palId = p.palette.value;
            if (p.ascii) { ascii = !!p.ascii.value; atlasFor = 0; }
            if (p.fps) fpsCap = Math.max(10, Math.min(144, p.fps.value | 0));
        },
        setPaused(v) { paused = v; if (!v) last = performance.now(); },
    };

    // ------------------------------------------------------------------ boucle
    let last = performance.now(), lastDraw = 0;
    function frame(now) {
        requestAnimationFrame(frame);
        if (paused) return;
        const dt = Math.max(0, (now - last) / 1000);
        last = now;
        const g = geom();
        if (isEye) brain.update(dt, g[0], g[1], g[2]); else brain.update(dt);
        fx.update(dt);
        const busy = brain.busy() || fx.active();
        const interval = 1 / (busy ? fpsCap : Math.min(fpsCap, isEye && brain.asleep ? 8 : 30));
        if ((now - lastDraw) / 1000 < interval * 0.9) return;
        lastDraw = now;
        P = prog();
        if (!P) return;
        if (ascii && atlasFor !== H) buildAtlas(H);
        if (!ascii && atlasFor !== -H) { cell = [Math.max(7, Math.round(H / 150)), Math.round(Math.max(7, Math.round(H / 150)) * 1.75)]; fx.unit = cell[1]; atlasFor = -H; }
        gl.viewport(0, 0, W, H);
        gl.useProgram(P.p);
        gl.bindVertexArray(vao);
        if (ascii) {
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, tex);
            const l = gl.getUniformLocation(P.p, 'glyphs');
            if (l) gl.uniform1i(l, 0);
            U('uGlyphs', nRamp); U('uGamma', A.gamma); U('uExpo', A.expo);
        }
        const pl = pal();
        U('uAcc', ...hex(pl.accent)); U('uDeep', ...hex(pl.deep)); U('uMetal', ...hex(pl.metal));
        U('uHot', ...hex(pl.hot)); U('uInk', ...hex(pl.ink));
        U('uRes', W, H); U('uCell', cell[0], cell[1]); U('uFade', 1); U('uSeed', brain.seed);
        U('uNight', brain.night ? 1 : 0);
        if (isEye) {
            const b = brain;
            U('uTime', b.time); U('uStory', b.time);
            U('uCenter', g[0] + b.shake[0] * g[2], g[1] + b.shake[1] * g[2]); U('uR', g[2]);
            U('uGaze', b.gaze[0], b.gaze[1]); U('uOpen', b.open); U('uSquint', b.squint); U('uPupil', b.pupil);
            U('uSlit', b.slit); U('uAnger', b.anger); U('uVeins', b.veins); U('uGlow', b.glow); U('uEmber', b.ember);
            U('uGlitch', b.glitch); U('uRipple', g[0] + b.ripple[0], g[1] + b.ripple[1], b.ripple[2], b.ripple[3]);
            U('uSpiral', b.spiral); U('uHeart', 0); U('uScan', -1); U('uLook', b.gaze[0], b.gaze[1]); U('uEnergy', b.anger);
        } else {
            const b = brain;
            U('uTime', b.time); U('uStory', b.story); U('uCenter', g[0], g[1]); U('uR', g[2]);
            U('uTouch', b.touch[0], b.touch[1], b.press, b.hold); U('uLook', b.look[0], b.look[1]);
            U('uEnergy', b.energy); U('uSpin', b.spin[0], b.spin[1]);
            U('uRipple', b.ripple[0], b.ripple[1], b.ripple[2], b.ripple[3]);
            U('uScan', -1); U('uGlitch', b.glitch); U('uHeart', 0);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        fx.draw();
        if (qs.has('debug') && !window.__aresDbg) {
            window.__aresDbg = true;
            const px = new Uint8Array(4 * 9);
            const out = [];
            for (let i = 0; i < 9; i++) {
                gl.readPixels(Math.floor(W * (0.1 + 0.1 * i)), Math.floor(H / 2), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px.subarray(i * 4, i * 4 + 4));
                out.push(px.subarray(i * 4, i * 4 + 3).join(','));
            }
            const blk = new Uint8Array(200 * 200 * 4);
            gl.readPixels(Math.floor(W / 2 - 100), Math.floor(H / 2 - 100), 200, 200, gl.RGBA, gl.UNSIGNED_BYTE, blk);
            let lit = 0;
            for (let i = 0; i < blk.length; i += 4) if (blk[i] + blk[i + 1] + blk[i + 2] > 30) lit++;
            out.push(`lit=${(lit / 400).toFixed(1)}% cell=${cell} ramp=${nRamp}`);
            const d = document.createElement('pre');
            d.style.cssText = 'position:fixed;bottom:0;left:0;color:#0f0;background:#000;z-index:9;font:14px monospace';
            d.textContent = `ARES ${A.id} ${ascii ? 'ascii' : 'direct'} ${W}x${H} ${gl.getParameter(gl.RENDERER)} err=${gl.getError()} px: ${out.join(' | ')}`;
            document.body.appendChild(d);
        }
    }
    setInterval(() => { const h = new Date().getHours(); brain.night = h >= 23 || h < 6; }, 30000);
    brain.night = (() => { const h = new Date().getHours(); return h >= 23 || h < 6; })();
    frame(performance.now());   // 1re image tout de suite (capture, démarrage sans attente)
})();
