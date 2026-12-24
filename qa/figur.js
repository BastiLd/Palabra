// Prüft, ob die Figur beim Reden, Winken, Hüpfen und Drehen irgendwo an den Rand ihrer Zeichenfläche stößt (dann wäre sie abgeschnitten).
// Aufruf: node figur.js [aquarell|mono] [teil/teile]
const { open } = require('./lib'); const STYLE = process.argv[2] || 'aquarell';
// Bühnen: Name, Breite, Höhe, Figur
const STAGES = [['Heute PC', 430, 250, 'duo'], ['Heute iPad', 280, 250, 'duo'], ['Heute Handy', 430, 200, 'duo'], ['Heute Handy klein', 360, 200, 'duo'], ['Lektion', 118, 118, 'ladore'], ['Lektion S/W', 96, 96, 'ladore'], ['Pfad', 150, 150, 'ladore'], ['Anruf Handy', 390, 200, 'ladora'], ['Anruf läuft klein', 350, 110, 'ladora'], ['Anruf PC', 415, 340, 'ladora'], ['Ende', 340, 210, 'ladore'], ['Ende duo', 340, 200, 'duo'], ['Upload', 190, 170, 'ladore'], ['Scan', 150, 130, 'ladore'], ['Einführung', 540, 250, 'duo'], ['Einführung klein', 540, 132, 'ladore'], ['Einführung Handy', 430, 132, 'ladora'], ['Einführung Laptop', 540, 156, 'duo']];
const [PI, PN] = (process.argv[3] || '0/1').split('/').map(Number), LIST = STAGES.filter((_, i) => i % PN === PI);
(async () => {
  const { page, base, errors, close } = await open({ mobile: false, state: { 'palabra.v3': { seen: true, prefs: { style: 'mono', sound: false, course: 'es', t: 1 } } } }); await page.goto(base + 'icons/icon-192.png'); await page.setContent('<!DOCTYPE html><body></body>').catch(() => { });
  await page.goto(base + '#ich'); await page.waitForTimeout(1200); let bad = 0;
  await page.evaluate(async style => { const { Mascot } = await import('./mascot.js'); const m = window.__m = new Mascot(); m.pr = 1; m.r.setPixelRatio(1); m.setStyle(style); m.loop = () => { }; }, STYLE);
  for (const [name, w, h, mode] of LIST) {
    const r = await page.evaluate(([w, h, mode]) => {
      const m = window.__m; const el = document.createElement('div'); el.className = 'stage'; el.dataset.mascot = mode; el.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;z-index:99`; document.body.append(el); m.mount(el); cancelAnimationFrame(m.raf); m.raf = 1; m.resize();
      const gl = m.r.getContext(), W = m.canvas.width, H = m.canvas.height, buf = new Uint8Array(W * H * 4), hits = {}; let over = 0;
      const scenes = { ruhig: () => { }, 'redet': () => m.talk(true), 'redet und winkt': f => { m.talk(true); if (f % 50 === 0) m.react('wave'); }, 'freut sich': f => { if (f % 28 === 0) m.react('happy'); }, 'fünfmal getippt': f => { if (f < 40 && f % 6 === 0) m.react(['tap', 'happy', 'wave'][(f / 6) % 3]); }, traurig: f => { if (f === 0) m.react('sad'); } };
      const looks = [[0, 0], [1, 1], [-1, -1], [1, -1]];
      for (const [sn, act] of Object.entries(scenes)) for (const [lx, ly] of looks) { m.talk(false); for (const k in m.figs) { const f = m.figs[k]; f.look.tx = lx; f.look.ty = ly; } for (let f = 0; f < 66; f++) { act(f); m.t += 1 / 30; for (const k in m.figs) if (m.figs[k].holder.visible) m.figs[k].update(1 / 30, m.t); if (f % 3) continue; m.bubbles.forEach(b => b.visible = false); for (const k in m.figs) m.figs[k].shadow.visible = false; m.r.render(m.scene, m.cam);
            gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf); const on = (x, y) => buf[(y * W + x) * 4 + 3] > 90; let L = 0, R = 0, T = 0, B = 0; for (let x = 0; x < W; x++) { T += on(x, H - 1); B += on(x, 0); } for (let y = 0; y < H; y++) { L += on(0, y); R += on(W - 1, y); }
            for (let y = H - 1; y > h + over; y--) { let any = false; for (let x = 0; x < W && !any; x += 2) any = on(x, y); if (any) { over = y - h; break; } }
            for (const [k, v] of Object.entries({ oben: T, unten: B, links: L, rechts: R })) if (v) { const key = `${sn}: ${k}`; hits[key] = Math.max(hits[key] || 0, v); }
          } }
      el.remove(); return { W, H, hits, over };
    }, [w, h, mode]);
    const n = Object.entries(r.hits); bad += n.length; console.log(n.length ? '  BEFUND ' : '  ok     ', `${name} ${w}x${h} ${mode}, ragt beim Hüpfen ${r.over} px über die Bühne`, n.map(([k, v]) => `${k} (${v} px)`).join(', '));
  }
  console.log(`\n== Figur ${STYLE}: ${LIST.length} Bühnen, ${bad} Befunde, ${errors.length} JS-Fehler ${errors.slice(0, 2).join(' | ').slice(0, 300)}`); await close();
})();
