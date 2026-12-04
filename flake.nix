{
  description = "NixOS configuration for lk";

  # ==========================================================================
  # Inputs: everything this config is built from
  # ==========================================================================
  inputs = {
    # --- Package sets ---
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-26.05";            # stable base system
    nixpkgs-unstable.url = "github:nixos/nixpkgs/nixos-unstable"; # newer versions of selected apps
    nix-flatpak.url = "github:gmodena/nix-flatpak/?ref=latest";

    # --- User environment ---
    home-manager = {
      url = "github:nix-community/home-manager/release-26.05";
      inputs.nixpkgs.follows = "nixpkgs";
    };

    # --- Desktop (Hyprland + crema) ---
    hyprland.url = "github:hyprwm/Hyprland";
    quickshell = { # `qs`, the runtime crema runs on
      url = "git+https://git.outfoxxed.me/outfoxxed/quickshell";
      inputs.nixpkgs.follows = "nixpkgs-unstable";
    };
    caelestia-cli = { # `caelestia` CLI: applies the colour scheme to GTK, Qt, terminals and Chrome
      url = "github:caelestia-dots/cli";
      inputs.nixpkgs.follows = "nixpkgs-unstable";
      inputs.caelestia-shell.follows = ""; # the Caelestia shell itself is not used (only its with-shell build needs it)
    };

    # --- Secure Boot (Windows dual boot: Riot Vanguard needs it on) ---
    lanzaboote = {
      url = "github:nix-community/lanzaboote/v1.2.0";
      inputs.nixpkgs.follows = "nixpkgs";
    };

    # --- Apps not in nixpkgs ---
    claude-desktop.url = "github:poeck/claude-desktop-nix-flake";
  };

  # ==========================================================================
  # Outputs: the actual system definition
  # ==========================================================================
  outputs = { nixpkgs, nixpkgs-unstable, home-manager, nix-flatpak, lanzaboote, ...}@inputs: {
    nixosConfigurations.lk = nixpkgs.lib.nixosSystem {
      # Makes `inputs` available as a module argument (inputs.hyprland, ...)
      specialArgs = { inherit inputs; };

      modules = [
        ./configuration.nix
        nix-flatpak.nixosModules.nix-flatpak
        lanzaboote.nixosModules.lanzaboote

        # Unstable package set, usable as `pkgsUnstable.<name>` in modules
        {
          _module.args.pkgsUnstable = import nixpkgs-unstable {
            system = "x86_64-linux";
            config.allowUnfree = true;
            # shortcut: CVEs in nixpkgs#590447; drop once CLion/Rider 2026.3 land (the exact versions stop matching anyway)
            config.permittedInsecurePackages = [ "clion-2026.2.4.1" "rider-2026.2.4" ];
          };
        }

        # Home Manager, configured per user in ./home.nix
        home-manager.nixosModules.home-manager
        {
          home-manager = {
            useGlobalPkgs = true;        # share nixpkgs (and allowUnfree) with the system
            useUserPackages = true;      # install user packages into /etc/profiles
            backupFileExtension = "backup"; # rename conflicting files instead of failing
            users.lk = import ./home.nix;
          };
        }
      ];
    };
  };
}
