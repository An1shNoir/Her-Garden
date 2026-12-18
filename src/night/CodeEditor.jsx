import '@fontsource/jetbrains-mono/400.css'
import { SCENE_H } from './tod'

// the code that types itself under the scene, each file timed to what is on screen

const KW = /^(const|let|for|of|return|float|vec2|vec3|vec4|if|else|new|true)$/
function tokenize(src) {
  const out = []; let i = 0
  while (i < src.length) {
    const r = src.slice(i); let m
    if ((m = r.match(/^\/\/[^\n]*/))) out.push(['c', m[0]])
    else if ((m = r.match(/^"[^"\n]*"/))) out.push(['s', m[0]])
    else if ((m = r.match(/^\d+(\.\d+)?/))) out.push(['nu', m[0]])
    else if ((m = r.match(/^[A-Za-z_][A-Za-z0-9_]*/))) out.push([KW.test(m[0]) ? 'k' : (src[i + m[0].length] === '(' ? 'f' : ''), m[0]])
    else if ((m = r.match(/^[{}()\[\];,.=+\-*\/<>]/))) out.push(['p', m[0]])
    else out.push(['', r[0]])
    i += out[out.length - 1][1].length
  }
  return out
}
const esc = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const SNIPS = [
  { file: 'camera.js', t0: 0.2, t1: 4.3, code: `// spiral down from the sky into her garden
const k = 1 - ease(t / 4.6);
const angle = 1.35 * k * k;
const back = fwd.clone().multiplyScalar(-30 * k)
  .applyAxisAngle(UP, angle);
camera.position.copy(walk).add(back)
  .setY(eye + 19 * k);
camera.lookAt(mix(farAhead, flowers, ease(t)));` },
  { file: 'meadow.js', t0: 4.5, t1: 7.4, code: `// 200,000 blades of grass, grown in tufts
for (const tuft of tufts(200000)) {
  blade.height = tuft.h * rand(0.55, 1.15);
  blade.lean   = rand(0.15, 0.7);     // curls over
  blade.colour = pick(fresh, yellowGreen, straw);
}
// orbit the bouquet: the camera circles it
camera.position.copy(bouquet).add(r.applyAxisAngle(UP, a));` },
  { file: 'flowers.glsl', t0: 7.6, t1: 11.2, code: `// 950 real flowers, each with a glowing night twin
vec4 day   = texture2D(atlas, uvDay);
vec4 night = texture2D(atlas, uvNight);
// every flower changes at its own moment
float k = smoothstep(0.0, 1.0,
          (uNight - 0.15 - seed * 0.45) / 0.3);
vec3 col = mix(day.rgb * goldenHour,
             night.rgb * (1.0 + 2.2 * uNight), k);` },
  { file: 'sky.glsl', t0: 11.4, t1: 14.0, code: `// sunset -> night: stars and a rising moon
vec3 sky = mix(goldenSky, sunsetSky, uDusk);
sky = mix(sky, nightSky, uNight);
float star = step(0.9965, hash(floor(dir * 320.0)));
float moon = smoothstep(0.99955, 0.99962, dot(dir, uMoon));
sky += star * 4.0 + moon * moonColour;` },
  { file: 'fireflies.js', t0: 14.2, t1: 17.6, code: `// fireflies fly in and write it in the air
const pts = sampleText("for you", "220px Great Vibes");
pts.forEach((p, i) => firefly[i].target = p);
hearts.forEach(h => h.points = heartCurve(64));
// shader: wander -> curl -> land, leaving a trail
pos = mix(wander(t), target, g) + curl * sin(g * PI);` },
  { file: 'for-her.js', t0: 17.8, t1: 19.4, code: `garden.neverWilts = true; // the garden is forever hers
// the camera flies up and away, leaving her behind
camera.position.copy(walk).add(r.applyAxisAngle(UP, a));
camera.lookAt(mix(farAhead, flowers, ease(t)));` },
]

export function CodeEditor({ t = 0.2 } = {}) {
  const snip = SNIPS.find(s => t >= s.t0 && t <= s.t1)
  const code = snip ? tokenize(snip.code).map(([cls, txt]) => `<span class="${cls}">${esc(txt)}</span>`).join('') : ''
  return (
    <div className="code-editor" style={{ top: SCENE_H + 20 }}>
      <div className="code-file">{snip?.file || ''}</div>
      <pre className="code" dangerouslySetInnerHTML={{ __html: code }} />
    </div>
  )
}

// The reel advances this display imperatively each frame; update only when the
// active snippet changes, so the animation does not rewrite the DOM at 60 fps.
export function updateEditor(t) {
  const fileEl = document.querySelector('.code-editor .code-file')
  const codeEl = document.querySelector('.code-editor .code')
  if (!fileEl || !codeEl) return

  const snip = SNIPS.find(s => t >= s.t0 && t <= s.t1)
  const key = snip?.file || ''
  if (codeEl.dataset.snippet === key) return

  fileEl.textContent = key
  codeEl.innerHTML = snip
    ? tokenize(snip.code).map(([cls, txt]) => `<span class="${cls}">${esc(txt)}</span>`).join('')
    : ''
  codeEl.dataset.snippet = key
}

export default CodeEditor 