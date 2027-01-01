# The tools and fonts tools/export.js needs, the same ones the laptop has: fonts come from the system's own list.
let
  c = (builtins.getFlake "git+file://${toString ../..}").nixosConfigurations.lk;
  p = c.pkgs;
in p.mkShell {
  packages = [ p.nodejs p.ffmpeg p.librsvg p.imagemagick p.fontconfig ];
  FONTCONFIG_FILE = p.makeFontsConf { fontDirectories = c.config.fonts.packages; };
}
