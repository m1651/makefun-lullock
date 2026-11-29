// Lullock — configuration: one slow turning, one quiet wind-down.
// Every number here is chosen for calm: nothing moves fast, nothing
// flashes, nothing counts down. The whole session is a single puzzle
// that ends in a breathing cue.
export const CONFIG = {
  // The dial: a wide ring the crescent moon piece travels around.
  dialRadius: 0.30, // fraction of the smaller canvas dimension
  pieceRadius: 0.075, // crescent piece radius, same units
  moteRadius: 0.030,

  // The three dream motes wait at these angles (radians, 0 = east,
  // measured clockwise because canvas y grows downwards).
  moteAngles: [Math.PI * 0.32, Math.PI * 0.98, Math.PI * 1.62],

  // How close the crescent's hollow must be to a mote to cradle it.
  cradleTolerance: 0.22, // radians

  // The piece never hurries: top speed and the ease that slows it.
  maxTurnSpeed: 0.45, // radians per second
  turnEase: 0.045, // lerp toward the dragged angle each frame
  keyTurnSpeed: 0.22, // radians per second while an arrow key is held

  // Dimming: the night deepens as motes are cradled.
  dimPerMote: 0.16, // overlay darkness added per cradled mote
  settleDim: 0.14, // extra darkness once the piece settles

  // The hum quiets as the session goes: master gain at each stage.
  gainStart: 0.16,
  gainPerMote: 0.035, // gain lost per cradled mote
  gainSettled: 0.03,
  gainBreathe: 0.02,

  // The closing breathing cue: three slow breaths, in and out.
  breaths: 3,
  breathSeconds: 7, // one full in-and-out breath
  breatheInFraction: 0.45, // share of a breath spent breathing in

  // Motes drift almost imperceptibly while they wait.
  moteDrift: 0.012, // radians per second, gentle sway
  moteSway: 0.05, // radians of sway around the home angle

  // Stars in the sky: count and how dim they may get.
  starCount: 90,
  starMinAlpha: 0.12,

  // Palette: a low-contrast night that stays readable as it darkens.
  colors: {
    skyTop: '#1b2342',
    skyBottom: '#0d1126',
    ring: '#3a4470',
    ringGlow: '#5a68a0',
    moon: '#f2d492',
    moonShadow: '#d9b96a',
    mote: '#cbb8ff',
    moteCore: '#efe8ff',
    text: '#e8e4f2',
    textSoft: '#a9a3c4',
    breathRing: '#8fa3d9',
  },
};
