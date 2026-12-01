# Home Manager config for user "lk" (per-user settings and dotfiles)
{ config, pkgs, lib, ... }:

{
  # ==========================================================================
  # Basics
  # ==========================================================================
  home.username = "lk";
  home.homeDirectory = "/home/lk";
  home.stateVersion = "25.05"; # Don't change this, it isn't the HM version you're on
  home.sessionPath = [ "${config.home.homeDirectory}/.local/bin" ];

  # ==========================================================================
  # Packages
  # ==========================================================================
  home.packages = [ pkgs.slack ];

  # ==========================================================================
  # Desktop config (Hyprland, caelestia CLI, foot, fastfetch, fish)
  # ==========================================================================
  # Every file under ./dotfiles is linked to ~/.config/<same path>. The links point at the
  # repo checkout, not the Nix store, so edits apply live without a rebuild (like ./crema).
  # Files tools write themselves (hypr/scheme/current.lua, fish_variables) stay unmanaged.
  xdg.configFile = lib.listToAttrs (map (file:
    let rel = lib.removePrefix "${toString ./dotfiles}/" (toString file);
    in lib.nameValuePair rel {
      source = config.lib.file.mkOutOfStoreSymlink "${config.home.homeDirectory}/NixConfig/dotfiles/${rel}";
    }) (lib.filesystem.listFilesRecursive ./dotfiles));

  # ==========================================================================
  # Default applications
  # ==========================================================================
  xdg.mime.enable = true;
  xdg.mimeApps.defaultApplications = {
    "x-scheme-handler/slack" = "slack.desktop"; # open slack:// login links in Slack
  };

  # ==========================================================================
  # Shell
  # ==========================================================================
  programs.bash = {
    enable = true;
    shellAliases = {
      btw = "echo i use hyprland btw";
    };
    # Start Hyprland automatically when logging in on TTY1
    profileExtra = ''
      if [ -z "$WAYLAND_DISPLAY" ] && [ "$XDG_VTNR" = 1 ]; then
        exec start-hyprland
      fi
    '';
  };
}
