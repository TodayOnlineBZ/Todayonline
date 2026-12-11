/* Scene ledger: one entry per chapter of the home journey.
   Values are chapter ENDPOINTS; the world interpolates between neighbours with the smoothed scroll progress.
   Units: 1 = one 64px grid cell of the werkblad. Camera: position / target / vertical fov, plus a portrait override. */
export const GREEN = { bg: "#083422", grid: "#1C4A37", panel: "#06281A", wire: "#DCE6DF", fill: "#3E5A4C" };

export const CHAPTERS = [
  { id: "werkblad", tone: "light",
    cam: { pos: [-11, 30, 12], tgt: [-11, 0, 1], fov: 38 }, mob: { pos: [0, 64, 2], tgt: [0, 0, -17], fov: 44 },
    world: { measure: 1, s1Rise: 0, s1Wire: 0, alts: 0, select: 0, lift: 0, buddy: 0, kinnie: 0, reben: 0, live: 0 } },
  { id: "schets", tone: "dark",
    cam: { pos: [-8.5, 21, 13], tgt: [-8.5, 0, 0.8], fov: 38 }, mob: { pos: [0, 42, 26], tgt: [0, 0, 7], fov: 44 },
    world: { measure: 0, s1Rise: 1, s1Wire: 1, alts: 0, select: 0, lift: 0, buddy: 0, kinnie: 0, reben: 0, live: 0 } },
  { id: "richting", tone: "dark",
    cam: { pos: [1, 46, 40], tgt: [13.5, 0, -9.5], fov: 38 }, mob: { pos: [17, 92, 62], tgt: [17, 0, 4], fov: 44 },
    world: { measure: 0, s1Rise: 1, s1Wire: 1, alts: 1, select: 1, lift: 0, buddy: 0, kinnie: 0, reben: 0, live: 0 } },
  { id: "opbouw", tone: "dark",
    cam: { pos: [-23, 15, 24], tgt: [-8, 3, -0.5], fov: 38 }, mob: { pos: [-20, 30, 40], tgt: [0, 4, 6], fov: 46 },
    world: { measure: 0, s1Rise: 1, s1Wire: 1, alts: 0, select: 0, lift: 1, buddy: 0, kinnie: 0, reben: 0, live: 0 } },
  { id: "case-1", tone: "dark",
    cam: { pos: [-10, 18, 18], tgt: [-7, 0, 0.8], fov: 38 }, mob: { pos: [1, 36, 30], tgt: [1, 0, 8], fov: 44 },
    world: { measure: 0, s1Rise: 1, s1Wire: 1, alts: 0, select: 0, lift: 0, buddy: 1, kinnie: 0, reben: 0, live: 0 } },
  { id: "case-2", tone: "dark",
    cam: { pos: [26, 18, 18], tgt: [29, 0, 0.8], fov: 38 }, mob: { pos: [37, 36, 30], tgt: [37, 0, 8], fov: 44 },
    world: { measure: 0, s1Rise: 1, s1Wire: 1, alts: 0, select: 0, lift: 0, buddy: 1, kinnie: 1, reben: 0, live: 0 } },
  { id: "case-3", tone: "dark",
    cam: { pos: [62, 18, 18], tgt: [65, 0, 0.8], fov: 38 }, mob: { pos: [73, 36, 30], tgt: [73, 0, 8], fov: 44 },
    world: { measure: 0, s1Rise: 1, s1Wire: 1, alts: 0, select: 0, lift: 0, buddy: 1, kinnie: 1, reben: 1, live: 0 } },
  { id: "live", tone: "dark",
    cam: { pos: [61, 54, 44], tgt: [65, 0, 0], fov: 38 }, mob: { pos: [78, 120, 75], tgt: [78, 0, 14], fov: 44 },
    world: { measure: 0, s1Rise: 1, s1Wire: 1, alts: 0, select: 0, lift: 0, buddy: 1, kinnie: 1, reben: 1, live: 1 } }
];

/* Where each finished case lies on the table (x of its desktop sheet centre). */
export const SETS_X = [0, 36, 72];
/* In the last chapter the three finished sets glide together into one overview (x, z). */
export const GATHER = [[68, -7], [78, 8], [88, -7]];
/* Positions of the alternative directions in chapter 02 (x, z). */
export const ALTS = [[19, -11], [38, -22]];
