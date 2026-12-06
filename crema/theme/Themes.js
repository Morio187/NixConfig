.pragma library

// Café themes, bought with beans in the café club: the whole shell in other colours, by day and by night.
// A key a theme leaves out keeps the house colour; the glass is its surface, see-through. Apps keep coffee.
function glassOf(p, dark) {
    const s = p.surface;
    return s ? Object.assign({ glass: "#" + (dark ? "b8" : "c8") + s.slice(1), glassStrong: "#" + (dark ? "e6" : "eb") + s.slice(1) }, p) : p;
}
const list = [
    { id: "matcha", name: "Matcha bar", price: 800, about: "Whisked green, bamboo and milk.",
      latte: { surface: "#e9eedc", raised: "#dbe3c8", sunken: "#c9d4b0", ink: "#26321a", inkSoft: "#46563a", inkFaint: "#4e5e3e",
               accent: "#4e6a2a", accentInk: "#f2f6e8", accentSoft: "#bccb98", liquid: "#6f8f3a", foam: "#f2f6e4", sage: "#3c5a1c" },
      espresso: { surface: "#151a10", raised: "#232b1b", sunken: "#0e120a", ink: "#e2ead0", inkSoft: "#c2cfa8", inkFaint: "#8e9c74",
               accent: "#b4cc7c", accentInk: "#18200e", accentSoft: "#3e4e22", liquid: "#53702a", foam: "#d8e6b0" } },
    { id: "earlgrey", name: "Earl Grey", price: 1100, about: "Bergamot blue, porcelain and slate.",
      latte: { surface: "#e8ebef", raised: "#d8dde4", sunken: "#c4ccd6", ink: "#1e2732", inkSoft: "#3e4a58", inkFaint: "#4a5664",
               accent: "#3a5a7e", accentInk: "#eef2f6", accentSoft: "#b2c2d6", liquid: "#5c7a9a", foam: "#f2f4f7" },
      espresso: { surface: "#11151b", raised: "#1e242d", sunken: "#0b0e12", ink: "#dde4ec", inkSoft: "#b6c2d0", inkFaint: "#83909e",
               accent: "#9bbbe0", accentInk: "#0f1a28", accentSoft: "#2c3e56", liquid: "#3e5a7a", foam: "#c8d8ea" } },
    { id: "strawberry", name: "Strawberry milk", price: 1400, about: "Pink milk, cream and a cherry on top.",
      latte: { surface: "#f6e6e6", raised: "#eed4d6", sunken: "#e2bec2", ink: "#3a1c22", inkSoft: "#5e3a42", inkFaint: "#6a464e",
               accent: "#a83a52", accentInk: "#fbeff1", accentSoft: "#e6b0bc", liquid: "#d27a8c", foam: "#fbf1f1" },
      espresso: { surface: "#1c1013", raised: "#2e1b20", sunken: "#13090c", ink: "#f0dde0", inkSoft: "#d6b6bc", inkFaint: "#a07e86",
               accent: "#f09aae", accentInk: "#2a0e16", accentSoft: "#5a2434", liquid: "#8a3c50", foam: "#f4ccd4" } },
    { id: "lavender", name: "Lavender latte", price: 1800, about: "Lavender syrup, oat milk, dusk.",
      latte: { surface: "#ece8f2", raised: "#ddd6e8", sunken: "#cbc1dc", ink: "#2a2238", inkSoft: "#4a4060", inkFaint: "#564c6c",
               accent: "#5e4590", accentInk: "#f3f0f8", accentSoft: "#c4b4e0", liquid: "#8a70b8", foam: "#f5f2f9" },
      espresso: { surface: "#15121c", raised: "#241f30", sunken: "#0e0c13", ink: "#e6e0f0", inkSoft: "#c4bad8", inkFaint: "#8e84a6",
               accent: "#c0a8f0", accentInk: "#1a1230", accentSoft: "#3c2e5e", liquid: "#5a4486", foam: "#dcd0f4" } },
    { id: "diner", name: "Midnight diner", price: 2400, about: "Navy booths, chrome and a red neon sign.",
      latte: { surface: "#e6ebf0", raised: "#d2dbe4", sunken: "#bccad8", ink: "#141e2c", inkSoft: "#34445a", inkFaint: "#425066",
               accent: "#b8282e", accentInk: "#f8eeee", accentSoft: "#e4b0b2", liquid: "#2a4a6e", foam: "#f0f4f8", cherry: "#b8282e" },
      espresso: { surface: "#0c1220", raised: "#172036", sunken: "#070b14", ink: "#e0e8f4", inkSoft: "#b4c2d8", inkFaint: "#7c8ca6",
               accent: "#ff5a64", accentInk: "#2a0608", accentSoft: "#5a1c24", liquid: "#22406a", foam: "#c8dcf4", cherry: "#ff7a80" } },
    { id: "gold", name: "Black & gold", price: 3000, about: "Lacquer, brass and gold leaf. The good china.",
      latte: { surface: "#f2ecdc", raised: "#e6dcc2", sunken: "#d4c6a2", ink: "#1a160c", inkSoft: "#3c3420", inkFaint: "#5a4e32",
               accent: "#7a5c08", accentInk: "#fbf6e6", accentSoft: "#dcc68a", liquid: "#b08a2a", foam: "#faf4e2", brass: "#c8b07a30" },
      espresso: { surface: "#0e0d0a", raised: "#1c1a14", sunken: "#070604", ink: "#efe6cc", inkSoft: "#d0c296", inkFaint: "#9a8c64",
               accent: "#e6c25a", accentInk: "#1c1404", accentSoft: "#4e3e12", liquid: "#8a6a1a", foam: "#f0dc9a", brass: "#80e6c25a" } }
].map(t => Object.assign(t, { latte: glassOf(t.latte, false), espresso: glassOf(t.espresso, true) }));
const byId = {};
list.forEach(t => byId[t.id] = t);
