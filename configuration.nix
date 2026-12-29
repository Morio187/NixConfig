# System-wide NixOS configuration for host "lk"
{ config, pkgs, lib, inputs, pkgsUnstable, ... }:

let
  system = pkgs.stdenv.hostPlatform.system;
  # Boots Windows once, then NixOS again: sets the firmware's BootNext, so it works whatever the boot menu is.
  # The shell's "Windows" tile and Ctrl+Alt+Super+W run it through sudo (rule below).
  rebootWindows = pkgs.writeShellScriptBin "reboot-windows" ''
    set -eu
    n=$(${pkgs.efibootmgr}/bin/efibootmgr | ${pkgs.gnused}/bin/sed -n 's/^Boot\([0-9A-Fa-f]\{4\}\)\*\{0,1\} Windows Boot Manager.*/\1/p' | ${pkgs.coreutils}/bin/head -n 1)
    [ -n "$n" ] || { echo "reboot-windows: no Windows Boot Manager entry" >&2; exit 1; }
    ${pkgs.efibootmgr}/bin/efibootmgr --quiet --bootnext "$n"
    exec ${pkgs.systemd}/bin/systemctl reboot
  '';
  # Phone as webcam: loads or unloads the loopback module. The shell runs it through sudo (rule below), since
  # a pkexec prompt can't use face unlock (polkit's helper has no camera access) and fails without asking.
  phoneWebcam = pkgs.writeShellScriptBin "phone-webcam" ''
    set -eu
    m="${pkgs.kmod}/bin/modprobe"
    case "''${1:-}" in
      on) a="v4l2loopback exclusive_caps=1 card_label=DroidCam"; $m -d /run/current-system/kernel-modules $a || $m $a ;;
      off) $m -r v4l2loopback ;;
      *) echo "usage: phone-webcam on|off" >&2; exit 2 ;;
    esac
  '';
in
{
  imports = [
    ./hardware-configuration.nix
    ./settings.nix  # written by the Nix Settings app
  ];

  # ==========================================================================
  # Nix & Flakes
  # ==========================================================================
  nix = {
    settings.experimental-features = [ "nix-command" "flakes" ];

    # Make `nix run nixpkgs#package` use the same nixpkgs as this flake
    registry.nixpkgs.flake = inputs.nixpkgs;

    # Drop nix-channel tooling, flakes are used instead
    channel.enable = false;

    # hard-link identical store files once a week (store is ~120G)
    optimise.automatic = true;

    # rebuilds run at batch/idle priority, so the desktop stays smooth while one compiles
    daemonCPUSchedPolicy = "batch";
    daemonIOSchedClass = "idle";
    # more parallel downloads from the binary cache; the bigger buffer stops "download buffer is full" stalls
    settings.max-substitution-jobs = 32;
    settings.http-connections = 50;
    settings.download-buffer-size = 268435456;
    # prebuilt CachyOS kernels (nix-cachyos-kernel flake), so the kernel downloads instead of compiling
    settings.extra-substituters = [ "https://cache.lantian.pub/lantian" ];
    settings.extra-trusted-public-keys = [ "lantian:WVGO7vsRMSEN+h7Lp7kv6SAmrkEXgUGbbXm7jMDjBuQ=" ];


    # Keep NIX_PATH so non-flake tools (e.g. nix-shell) still find nixpkgs
    nixPath = lib.mkDefault [ "nixpkgs=${inputs.nixpkgs}" ];
  };

  nixpkgs.config.allowUnfree = true;
  security.sudo.extraRules = [{
    users = [ "lk" ];
    commands = [{
      command = "/run/current-system/sw/bin/nixos-rebuild";
      options = [ "NOPASSWD" ];
    } {
      command = "/run/current-system/sw/bin/reboot-windows";
      options = [ "NOPASSWD" ];
    } {
      command = "/run/current-system/sw/bin/phone-webcam";
      options = [ "NOPASSWD" ];
    }];
  }];
  # VSCode 1.144 moved rg from @vscode/ripgrep to @vscode/ripgrep-universal; nixpkgs' postPatch still rm's the old path.
  # Remove once nixpkgs fixes it (the replace then simply stops matching).
  nixpkgs.overlays = [
    inputs.nix-cachyos-kernel.overlays.pinned # pkgs.cachyosKernels, built from the nixpkgs its binary cache used
    (final: prev: {
      vscode = prev.vscode.overrideAttrs (old: {
        postPatch = builtins.replaceStrings
          [ "@vscode/ripgrep/bin/rg" ]
          [ "@vscode/ripgrep-universal/bin/linux-x64/rg" ]
          old.postPatch
        + ''
          ln -sf ${final.ripgrep}/bin/rg resources/app/node_modules.asar.unpacked/@vscode/ripgrep-universal/bin/linux-x64/rg
        '';
      });
    })
  ];
  services.flatpak.enable = true;
  services.flatpak.packages = [
    { appId = "com.brave.Browser"; origin = "flathub";  }
    "com.obsproject.Studio"
    "org.zotero.Zotero" # paper references; the nixpkgs build compiles Firefox ESR from source (not cached)
  ];
  # a weekly timer keeps the flatpaks current; not on activation, so a rebuild never waits on Flathub
  services.flatpak.update.auto = { enable = true; onCalendar = "weekly"; };

  # ==========================================================================
  # Boot & Kernel
  # ==========================================================================
  # Limine, themed like the shell: espresso dark, crema accents, the splash's glass behind the menu.
  # Secure Boot: Limine signs itself with sbctl (keys in /var/lib/sbctl). Rollback: the old systemd-boot
  # entry ("Linux Boot Manager") stays on the ESP, reachable from the F12 firmware menu.
  boot.loader.limine = {
    enable = true;
    secureBoot.enable = true;
    maxGenerations = 5; # enough to roll back a few switches without a long menu
    style = {
      wallpapers = [
        (pkgs.runCommand "limine-crema.png" { nativeBuildInputs = [ pkgs.python3 pkgs.librsvg ]; } ''
          python3 ${./plymouth-crema/build.py} --wallpaper $out
        '')
      ];
      wallpaperStyle = "stretched";
      backdrop = "1c1410";
      interface = {
        resolution = "1920x1200";
        branding = "crema";
        brandingColor = "d9a877";
        helpColor = "9a8068";
        helpColorBright = "d9a877";
      };
      graphicalTerminal = {
        font.scale = "2x2";
        foreground = "ebdfcc";
        background = "a01c1410"; # TTRRGGBB: the menu sits on a see-through espresso panel
        brightForeground = "e8cfa8";
        brightBackground = "30231b";
        palette = "1c1410;e8796b;a8bf7e;c9a26b;9a8068;d9a877;cdb9a0;ebdfcc";
        brightPalette = "5a3a1c;e8796b;a8bf7e;d9a877;cdb9a0;e8cfa8;e8cfa8;fbf6ee";
        margin = 120;
        marginGradient = 24;
      };
    };
    extraEntries = ''
      /Windows
        protocol: efi
        path: boot():/EFI/Microsoft/Boot/bootmgfw.efi
    '';
  };
  boot.loader.efi.canTouchEfiVariables = true;
  boot.loader.timeout = 3; # Limine's default 5 s was a third of the boot
  # CachyOS kernel: BORE scheduler and desktop latency patches, sched_ext for scx_lavd below.
  # Fallback: pick an older generation in the Limine menu, or set this back to pkgs.linuxPackages_latest.
  boot.kernelPackages = pkgs.cachyosKernels.linuxPackages-cachyos-latest;

  # crema boot splash (./plymouth-crema): a shot pulled into a glass while the system boots, drawn in code
  boot.plymouth = {
    enable = true;
    theme = "crema";
    themePackages = [
      (pkgs.runCommand "plymouth-theme-crema" { nativeBuildInputs = [ pkgs.python3 pkgs.librsvg ]; } ''
        python3 ${./plymouth-crema/build.py} $out/share/plymouth/themes/crema
      '')
    ];
  };
  boot.initrd.kernelModules = [ "amdgpu" ]; # the splash comes up at full resolution straight away
  # a quiet boot, so the splash is not covered in kernel messages
  boot.consoleLogLevel = 3;
  boot.kernelParams = [ "quiet" "udev.log_level=3" ];

  # Windows dual-boot partition (nofail: boots fine if Windows is hibernated)
  boot.supportedFilesystems = [ "ntfs" ];
  fileSystems."/mnt/windows" = {
    device = "/dev/disk/by-uuid/8A0E90AA0E909135";
    fsType = "ntfs3";
    options = [ "nofail" "uid=1000" "gid=100" "windows_names" ];
  };

  # Compressed swap in RAM
  zramSwap.enable = true;
  # zram is cheap to swap to: swap early, and read one page at a time
  boot.kernel.sysctl = {
    "vm.swappiness" = 180;
    "vm.page-cluster" = 0;
    # BBR with fq paces uploads on Wi-Fi better than cubic
    "net.core.default_qdisc" = "fq";
    "net.ipv4.tcp_congestion_control" = "bbr";
  };
  fileSystems."/".options = [ "noatime" ]; # no disk write for every file read
  services.resolved.enable = true; # caches DNS answers; NetworkManager hands it the network's servers
  documentation.man.cache.enable = false; # the apropos index fish turns on adds ~20 s to every rebuild
  services.journald.settings.Journal.SystemMaxUse = "500M";
  services.fwupd.enable = true; # firmware updates: fwupdmgr refresh && fwupdmgr update

  # ==========================================================================
  # Hardware
  # ==========================================================================
  hardware.enableRedistributableFirmware = true;

  # GPU (AMD)
  hardware.graphics = {
    enable = true;
    enable32Bit = true; # needed for gaming (Steam/Wine)
  };
  services.xserver.videoDrivers = [ "amdgpu" ];

  # Bluetooth
  hardware.bluetooth.enable = true;
  hardware.bluetooth.powerOnBoot = true;

  # Accelerometer / screen rotation sensor (crema tablet mode reads it via monitor-sensor)
  hardware.sensor.iio.enable = true;

  # KDE Connect: the phone's battery and notifications in crema, files sent to it (opens ports 1714-1764)
  programs.kdeconnect.enable = true;

  # Power management
  services.upower.enable = true;
  services.power-profiles-daemon.enable = true;
  # crema: USB sticks show up as a ticket and can be ejected from the bar
  services.udisks2.enable = true;

  # Ignore the laptop power button so it can't shut down the system by accident
  services.logind.settings.Login = {
    HandlePowerKey = "ignore";
    HandlePowerKeyLongPress = "ignore";
    InhibitDelayMaxSec = "0";
  };
  boot.blacklistedKernelModules = [ "tiny_power_button" ];

  # ==========================================================================
  # Networking
  # ==========================================================================
  networking.hostName = "lk";
  networking.networkmanager.enable = true;
  # The RTL8922AE (rtw89) loses beacons and drops off in power save: keep the radio and its PCIe link awake.
  # Costs a little battery; drop these if a newer kernel fixes the driver.
  networking.networkmanager.wifi.powersave = false;
  # iwd instead of wpa_supplicant: faster scans and reconnects after suspend. NetworkManager still owns the
  # saved networks, IP setup and nmcli (crema's Wi-Fi page); power save stays off through the rtw89 options below.
  networking.networkmanager.wifi.backend = "iwd";
  boot.extraModprobeConfig = ''
    options rtw89_core disable_ps_mode=Y
    options rtw89_pci disable_aspm_l1=Y disable_aspm_l1ss=Y
  '';
  # crema: notice a café Wi-Fi login page (captive portal); asks GNOME's check server every 5 minutes
  networking.networkmanager.settings.connectivity = {
    uri = "http://nmcheck.gnome.org/check_network_status.txt";
    response = "NetworkManager is online";
    interval = 300;
  };
  programs.nm-applet.enable = true;

  # HPI root certificate for the university Wi-Fi (available at /etc/hpiroot.cer)
  environment.etc."hpiroot.cer".source = ./Wifi_Cert/hpiroot2026.cer;

  # ==========================================================================
  # Locale, Time & Keyboard
  # ==========================================================================
  time.timeZone = "Europe/Berlin";

  # English UI, German formats (dates, units, currency, ...)
  i18n.defaultLocale = "en_US.UTF-8";
  i18n.extraLocaleSettings = {
    LC_ADDRESS = "de_DE.UTF-8";
    LC_IDENTIFICATION = "de_DE.UTF-8";
    LC_MEASUREMENT = "de_DE.UTF-8";
    LC_MONETARY = "de_DE.UTF-8";
    LC_NAME = "de_DE.UTF-8";
    LC_NUMERIC = "de_DE.UTF-8";
    LC_PAPER = "de_DE.UTF-8";
    LC_TELEPHONE = "de_DE.UTF-8";
    LC_TIME = "de_DE.UTF-8";
  };

  # German keyboard layout (graphical session and TTY)
  services.xserver.xkb.layout = "de";
  console.keyMap = "de";

  # ==========================================================================
  # User
  # ==========================================================================
  users.users.lk = {
    isNormalUser = true;
    description = "Leonard Kagerer";
    extraGroups = [ "networkmanager" "wheel" "ydotool" "dialout" "lp" "scanner" ]; # ydotool: "type the last copy" (CTRL+SHIFT+ALT+V); dialout: flash the ESP32 boards over USB serial
  };

  # ==========================================================================
  # Desktop: Hyprland + crema (Quickshell)
  # ==========================================================================
  services.xserver.enable = true;

  programs.hyprland = {
    enable = true;
    package = inputs.hyprland.packages.${system}.hyprland;
    portalPackage = inputs.hyprland.packages.${system}.xdg-desktop-portal-hyprland;
  };

  # Login screen: SDDM with the crema theme from ./sddm-crema (installed below)
  services.displayManager.sddm = {
    enable = true;
    wayland.enable = true;
    theme = "crema";
    # Qt modules and fonts the theme needs
    extraPackages = with pkgs; [
      qt6.qtdeclarative
      besley
      literata
    ];
  };
  # bonfire.gif is third-party art kept out of the public repo (.gitignore), so the flake can't
  # see it: copy the local file to where the sddm user can read it (Main.qml loads it from there).
  system.activationScripts.sddm-crema-background = ''
    if [ -f /home/lk/NixConfig/sddm-crema/bonfire.gif ]; then
      install -Dm644 /home/lk/NixConfig/sddm-crema/bonfire.gif /var/lib/sddm-crema/bonfire.gif
    fi
  '';

  # Qt apps: theme comes from Caelestia via qtengine (QT_QPA_PLATFORMTHEME set in hypr env.lua)
  qt.enable = true;

  # Chrome: theme colour policy is rendered by Caelestia (~/.config/caelestia/templates/chrome-policy.json),
  # linked here so scheme changes reach Chrome without sudo
  systemd.tmpfiles.rules = [
    "d /etc/opt/chrome/policies/managed 0755 root root -"
    "L+ /etc/opt/chrome/policies/managed/caelestia.json - - - - /home/lk/.local/state/caelestia/theme/chrome-policy.json"
  ];

  # Portals: needed for file pickers and opening links in apps
  xdg.portal.extraPortals = [ pkgs.xdg-desktop-portal-gtk pkgs.xdg-desktop-portal-luminous ];
  # Claude Desktop's computer use on Wayland needs the RemoteDesktop and Clipboard portals, which Hyprland's
  # portal lacks; luminous has both (through Hyprland's virtual pointer/keyboard and data-control protocols).
  # ScreenCast moves with them: a remote-desktop session picks its screen through the same backend.
  # The rest (screenshots, global shortcuts, file pickers) stays as Hyprland's own portal file had it.
  xdg.portal.config.hyprland = {
    default = [ "hyprland" "gtk" ];
    "org.freedesktop.impl.portal.ScreenCast" = [ "luminous" ];
    "org.freedesktop.impl.portal.RemoteDesktop" = [ "luminous" ];
    "org.freedesktop.impl.portal.Clipboard" = [ "luminous" ];
  };

  # Let systemd user services (started by the desktop) find installed programs
  systemd.user.settings.Manager.DefaultEnvironment = "PATH=/run/current-system/sw/bin:/etc/profiles/per-user/%u/bin";

  # Keyring for stored passwords, unlocked at SDDM login
  services.gnome.gnome-keyring.enable = true;
  security.pam.services.sddm.enableGnomeKeyring = true;
  programs.seahorse.enable = true; # GUI for the keyring

  # ==========================================================================
  # Fonts
  # ==========================================================================
  fonts = {
    enableDefaultPackages = true;
    fontDir.enable = true;
    packages = with pkgs; [
      material-symbols
      nerd-fonts.caskaydia-cove
      nerd-fonts.jetbrains-mono
      jetbrains-mono # plain "JetBrains Mono", the name VS Code, foot, Qt and GTK ask for
      besley   # crema shell: display serif (clock, headings)
      literata # crema shell: UI serif
      departure-mono # crema theme Falling blocks: pixel face (OFL)
      vt323          # crema theme Green rain: terminal face (OFL)
      # crema theme worlds: one face per café theme world, all open licences (OFL/MIT/BSD/PD)
      ark-pixel-font pixel-code cozette kanit-font orbitron cinzel shrikhand sniglet
      courier-prime tt2020 knewave major-mono-display b612 _7-segment-font ocr-a
      goudy-bookletter-1911 dancing-script fraunces comfortaa shantell-sans league-gothic
      the-neue-black _3270font cormorant linden-hill bodoni-moda nunito antonio-font jost
      eb-garamond junicode ibm-plex oswald barlow lexend spectral
    ];
    fontconfig.antialias = true;
    fontconfig.hinting.enable = true;
  };

  # crema: GTK/libadwaita apps use the shell's UI serif; terminals and code stay JetBrains Mono.
  # These are dconf defaults: a value set in the user's own dconf still wins.
  programs.dconf.profiles.user.databases = [{
    settings."org/gnome/desktop/interface" = {
      font-name = "Literata 11";
      document-font-name = "Literata 11";
      monospace-font-name = "JetBrains Mono 11";
      cursor-theme = "crema-latte"; # crema switches it to crema-espresso at night
    };
  }];

  # ==========================================================================
  # Programs with NixOS modules
  # ==========================================================================
  programs.fish.enable = true;
  # `, cowsay` runs a program you don't have; a mistyped or missing command names the package that has it
  programs.nix-index-database.comma.enable = true;
  programs.nh = {
    enable = true; # `nh os switch`: rebuild with a diff of what changed
    flake = "/home/lk/NixConfig";
    clean = { enable = true; extraArgs = "--keep-since 14d --keep 10"; }; # weekly GC of old generations
  };
  programs.gamemode.enable = true; # gamemoderun %command% in Steam's launch options
  # PDFs, pictures and videos open in Papers, Loupe and mpv (/etc/xdg; ~/.config/mimeapps.list still wins)
  xdg.mime.defaultApplications = {
    "application/pdf" = "org.gnome.Papers.desktop";
  } // lib.genAttrs [ "image/png" "image/jpeg" "image/gif" "image/webp" "image/svg+xml" "image/bmp" "image/tiff" "image/avif" ]
    (_: "org.gnome.Loupe.desktop")
    // lib.genAttrs [ "video/mp4" "video/x-matroska" "video/webm" "video/quicktime" "video/x-msvideo" "audio/mpeg" "audio/flac" "audio/ogg" "audio/x-wav" ]
    (_: "mpv.desktop")
    // lib.genAttrs [ "text/plain" "text/markdown" "text/x-c" "text/x-csrc" "text/x-chdr" "text/x-c++src" "text/x-c++hdr"
      "text/x-python" "text/x-java" "text/x-lua" "text/x-nix" "text/x-csharp" "text/x-cmake" "text/x-log" "text/csv"
      "application/json" "application/xml" "application/toml" "application/x-yaml" "application/x-shellscript" ]
    (_: "dev.zed.Zed.desktop")
    // lib.genAttrs [ "application/zip" "application/x-7z-compressed" "application/x-tar" "application/x-compressed-tar"
      "application/x-xz-compressed-tar" "application/zstd" "application/x-rar" "application/gzip" ]
    (_: "org.kde.ark.desktop")
    // {
      "inode/directory" = "org.kde.dolphin.desktop";
      "model/stl" = "OrcaSlicer.desktop";
      "model/3mf" = "OrcaSlicer.desktop";
    };
  # Dolphin (KService) finds apps only through a menu file, which only Plasma ships: without it double-click asks every time
  environment.etc."xdg/menus/applications.menu".text = ''
    <!DOCTYPE Menu PUBLIC "-//freedesktop//DTD Menu 1.0//EN" "http://www.freedesktop.org/standards/menu-spec/menu-1.0.dtd">
    <Menu>
      <Name>Applications</Name>
      <DefaultAppDirs/>
      <DefaultDirectoryDirs/>
      <Include><All/></Include>
    </Menu>
  '';
  # "open a terminal here" from Dolphin and .desktop files with Terminal=true use foot
  xdg.terminal-exec = { enable = true; settings.default = [ "foot.desktop" ]; };
  environment.pathsToLink = [ "/libexec" ]; # polkit-gnome's agent, started by Hyprland
  programs.direnv.enable = true; # auto-load per-project dev environments
  programs.localsend.enable = true; # AirDrop-style file transfer to phones and PCs (opens its port 53317)
  programs.nix-ld.enable = true; # run unpatched, non-Nix binaries
  programs.gpu-screen-recorder.enable = true; # `caelestia record` (CTRL+ALT+R and friends)
  programs.ydotool.enable = true; # `caelestia clipboard` pastes the last copy through it
  programs.java.enable = true;
  # Stable JDK 25 path for REA's Ghidra 12.2 (system JAVA_HOME stays on 21); same JDK the Ghidra package uses
  environment.etc."jdk25".source = pkgsUnstable.jdk25;

  # Gaming
  programs.steam = {
    enable = true;
    remotePlay.openFirewall = true;               # Steam Remote Play
    dedicatedServer.openFirewall = true;          # Source Dedicated Server
    localNetworkGameTransfers.openFirewall = true; # Local network game transfers
    gamescopeSession.enable = true;
    extraPackages = [ pkgs.jdk ];
    extraCompatPackages = [ pkgs.proton-ge-bin ]; # Wallpaper Engine's UI crashes on Proton Experimental
  };

  # npm global installs go to a writable dir in $HOME (Nix store is read-only)
  environment.sessionVariables = {
    NPM_CONFIG_PREFIX = "$HOME/.npm-global";
    PATH = [ "$HOME/.npm-global/bin" ];
  };

  # ==========================================================================
  # System packages
  # ==========================================================================
  environment.systemPackages = with pkgs; [
    rebootWindows
    phoneWebcam
    sbctl # Secure Boot keys: sudo sbctl status / verify
    # --- crema shell (./crema, run by Hyprland) & its dependencies ---
    inputs.quickshell.packages.${system}.default # Quickshell (`qs`)
    brightnessctl # crema brightness slider and keys
    fuzzel # `caelestia emoji` and clipboard delete (SUPER+., SUPER+ALT+V)
    pkgsUnstable.cider-2 # Apple Music, SUPER+M (unfree: Cider is paid)
    planify # to-do list, SUPER+R
    # `caelestia` CLI on PATH (keybinds, scheme), plus our own schemes from ./caelestia-schemes
    (inputs.caelestia-cli.packages.${system}.default.overrideAttrs (old: {
      postInstall = (old.postInstall or "") + "\n" + ''
        cp -r --no-preserve=mode ${./caelestia-schemes}/. $out/lib/python3*/site-packages/caelestia/data/schemes/
        # crema: Qt apps (qtengine) get Literata for UI text and JetBrains Mono for fixed-width text
        sed -i -e 's/"Sans Serif"/"Literata"/' -e 's/"Monospace"/"JetBrains Mono"/' -e 's/"size": 12/"size": 11/' \
          $out/lib/python3*/site-packages/caelestia/data/templates/qtengine.json
      '';
    }))
    # crema cursors from ./cursors-crema, drawn in code: crema-latte and crema-espresso
    (runCommand "crema-cursors" { nativeBuildInputs = [ python3 librsvg ]; } ''
      python3 ${./cursors-crema/build.py} $out/share/icons
    '')
    bibata-cursors # "Bibata-Original-Amber": the crema cursors fall back to it for shapes they lack
    foot          # default terminal in Caelestia
    starship      # prompt used by the Caelestia fish config
    fastfetch     # system info
    btop          # system monitor
    wl-clipboard  # clipboard utilities
    cliphist
    grim          # screenshot utilities
    slurp
    swappy
    fd            # crema launcher: "/" file search
    hyprpicker    # crema colour picker
    (tesseract.override { enableLanguages = [ "eng" "deu" ]; }) # crema: copy text from a screen area
    zbar          # crema: read a QR code from a screen area
    cava          # crema: steam rising from the bar's music note
    libqalculate  # crema launcher: unit and currency conversions (qalc)
    wvkbd         # crema tablet mode: the on-screen keyboard
    iio-hyprland  # auto screen rotation
    xdg-utils
    qrencode        # crema: the Wi-Fi password as a QR code
    ffmpeg-headless # crema: record a screen area
    poppler-utils   # crema: the launcher's taste spoon shows a PDF's first page (pdftoppm)
    bat             # cat with colours (dotfiles/bat follows the terminal palette)
    lazygit         # git in the terminal (dotfiles/lazygit, same palette)

    # crema SDDM theme
    (runCommand "sddm-theme-crema" { } ''
      mkdir -p $out/share/sddm/themes
      cp -r ${./sddm-crema} $out/share/sddm/themes/crema
    '')

    # --- Icons & theming ---
    # Recolours installed apps' icons to the current Caelestia scheme (run by the postHook in ~/.config/caelestia/cli.json)
    (writers.writePython3Bin "caelestia-icons" {
      libraries = [ python3Packages.pillow ];
      flakeIgnore = [ "E501" ];
    } (builtins.readFile ./caelestia-icons.py))
    papirus-icon-theme
    adw-gtk3      # GTK3 base theme Caelestia's gtk.css colours build on
    qtengine      # Qt platform theme Caelestia writes colours for
    darkly        # Qt widget style used by Caelestia's qtengine config
    adwaita-icon-theme
    hicolor-icon-theme
    librsvg           # renders SVG theme icons in Qt/Quickshell
    gdk-pixbuf        # icon loader backend
    kdePackages.qtsvg

    # --- CLI tools ---
    neovim
    wget
    git
    jq
    p7zip
    ripgrep       # rg: fast search
    fzf           # fuzzy finder
    tealdeer      # tldr: short man pages
    dust          # disk usage tree
    desktop-file-utils

    # --- Development ---
    vscode
    zed-editor
    ripes         # RISC-V processor simulator
    pkgsUnstable.ghidra  # reverse-engineering suite; REA needs >= 12.2, stable has 12.0.4
    linux-wallpaperengine  # plays Wallpaper Engine backgrounds (assets from Steam)
    github-desktop
    pkgsUnstable.clion
    pkgsUnstable.rider
    pkgsUnstable.intellij-idea
    pkgsUnstable.pycharm
    gcc
    cmake
    cargo         # Rust toolchain
    rustc
    rust-analyzer
    clippy
    rustfmt
    # Launcher for Nix Shelf (built from ~/Projects/NixShelf with `cargo build --release`);
    # the app quits on its own ~2 min after its window is closed
    (makeDesktopItem {
      name = "nix-shelf";
      desktopName = "Nix Shelf";
      comment = "Browse, test and install nixpkgs";
      icon = "nix-shelf"; # ~/.local/share/icons/hicolor/scalable/apps/nix-shelf.svg links to the project's assets/icon.svg
      exec = "/home/lk/Projects/NixShelf/target/release/nix-shelf";
      categories = [ "System" "PackageManager" ];
    })
    # Launcher for Nix Settings (built from ~/Projects/NixSettings); it writes ./settings.nix
    (makeDesktopItem {
      name = "nix-settings";
      desktopName = "Nix Settings";
      comment = "Browse and change NixOS options";
      icon = "nix-settings"; # linked the same way as nix-shelf
      exec = "/home/lk/Projects/NixSettings/target/release/nix-settings";
      categories = [ "System" "Settings" ];
    })
    dotnet-sdk
    python3
    jdk17
    jdk21
    gradle
    platformio    # `pio` for the ESP32 projects (toolchains already in ~/.platformio)
    tio           # serial monitor for the boards
    nixd          # Nix language server (VS Code nix-ide, Zed)
    alejandra     # Nix formatter, the one Zed's nixd config already calls
    # qmlls + qmlformat for crema's QML in Zed: only the two binaries. The whole package would put nixpkgs' QtQuick
    # (another Qt version) on every app's QML import path, and the shell's Quickshell crashed loading it
    (runCommand "qml-tools" { } ''
      mkdir -p $out/bin
      ln -s ${kdePackages.qtdeclarative}/bin/qmlls ${kdePackages.qtdeclarative}/bin/qmlformat $out/bin/
    '')
    lua-language-server # Hyprland's Lua config (Zed's downloaded copy can't run on NixOS)
    texlab        # LaTeX language server
    pandoc        # Obsidian's Pandoc plugin
    typst         # write-ups and homework
    tinymist      # Typst language server and preview
    texliveMedium # LaTeX for VS Code's LaTeX Workshop
    pkgsUnstable.claude-code
    nodejs        # Node.js + npm (needed by novamira CLI)
    # shortcut: poeck's flake stalled at 2.9939.4 (its hourly updater stopped after 2026-09-29), so the newer
    # official .deb is pinned here; drop this override once the flake passes 19.39161.7.
    (inputs.claude-desktop.packages.${system}.default.overrideAttrs (old: rec {
      version = "19.39161.7";
      src = fetchurl {
        url = "https://downloads.claude.ai/claude-desktop/apt/stable/pool/main/c/claude-desktop/claude-desktop_${version}_amd64.deb";
        hash = "sha256-4W42fbkU4pdvYxxobY+usFcvwfeDgtEPM1Jog3MMbbo=";
      };
      buildInputs = old.buildInputs ++ [ pipewire ]; # 6.x's native binding links libpipewire
      # Hyprland isn't a desktop Chromium recognises, so name the keyring or secrets are stored unencrypted
      preFixup = old.preFixup + ''
        gappsWrapperArgs+=(--add-flags "--password-store=gnome-libsecret")
      '';
    }))
    # Nimbalyst: not in nixpkgs, so wrap the upstream AppImage
    (let
      nimbalyst = rec {
        pname = "nimbalyst";
        version = "0.83.0";
        src = fetchurl {
          url = "https://github.com/nimbalyst/nimbalyst/releases/download/v${version}/Nimbalyst-Linux.AppImage";
          hash = "sha256-j1YU0CFfjir3YcBPgbCYRU+ItxEQRmeVN9Q6X+US3C8=";
        };
      };
      contents = appimageTools.extract nimbalyst;
    in appimageTools.wrapType2 (nimbalyst // {
      extraInstallCommands = ''
        install -Dm444 ${contents}/nimbalyst.desktop -t $out/share/applications
        substituteInPlace $out/share/applications/nimbalyst.desktop \
          --replace-fail "Exec=AppRun" "Exec=nimbalyst"
        cp -r ${contents}/usr/share/icons $out/share/
      '';
    }))

    # --- Browsers & communication ---
    # crema new tab (./startpage): a café menu card; the autoconfig needs its sandbox off to reach AboutNewTab
    (pkgsUnstable.firefox.override {
      extraAutoConfig = ''pref("general.config.sandbox_enabled", false);'';
      extraPrefs = ''
        try {
          ChromeUtils.importESModule("resource:///modules/AboutNewTab.sys.mjs")
            .AboutNewTab.newTabURL = "file:///home/lk/NixConfig/startpage/index.html";
        } catch (e) { Components.utils.reportError(e); }
      '';
    })
    google-chrome
    pkgsUnstable.thunderbird
    signal-desktop
    whatsapp-electron

    # --- Productivity ---
    kdePackages.dolphin
    kdePackages.ark # archives
    polkit_gnome  # password prompts for GUI apps (Hyprland starts the agent)
    gammastep     # night light
    trash-cli     # trash-empty (Hyprland clears 30-day-old trash at login)
    zoxide        # fish: z <dir>
    eza           # fish: ls replacement its config already uses
    pkgsUnstable.obsidian
    pkgsUnstable.fetch
    papers        # PDF viewer
    loupe         # image viewer
    mpv           # video player
    anki          # flashcards for exams
    rnote         # handwriting with the pen (Wayland-native)
    libreoffice # .docx/.xlsx/.pptx
    bitwarden-desktop # passwords (Hyprland floats its window)
    mission-center # graphical task manager
    pwvucontrol   # per-app volume
    easyeffects   # speaker equaliser
    gparted       # partitions (Windows shares the disk)
    bleachbit     # clear caches and leftovers
    # Xournal++ forced to X11 (runs under XWayland)
    (symlinkJoin {
      name = "xournalpp-x11";
      paths = [ xournalpp ];
      buildInputs = [ makeWrapper ];
      postBuild = ''
        wrapProgram $out/bin/xournalpp \
          --set GDK_BACKEND x11
      '';
    })

    # --- Media & gaming ---
    pkgsUnstable.heroic   # Epic/GOG launcher
    mangohud      # FPS overlay: MANGOHUD=1 %command% in Steam's launch options
    protonplus    # installs Proton-GE for Steam and Heroic
    orca-slicer   # slicer for the Bambu printer
    digital  # added by nix-shelf
    thonny # 5.x no longer imports distutils, so the old patch is gone
    openscad  # added by nix-shelf
    github-cli  # added by nix-shelf
    discord  # added by nix-shelf
    gimp  # added by nix-shelf
    drawio  # added by nix-shelf
    gnome-network-displays # cast to TV
    wayvnc # remote desktop
    droidcam # phone webcam
    krename imagemagick # Dolphin bulk rename / image resize
    qpdf # PDF tools: merge, split, rotate
    simple-scan # scanner app
    whisper-cpp-vulkan
    keyd # installed, no daemon: its service exits without a config; add services.keyd.keyboards to remap # offline dictation + live captions (iGPU)
    translatelocally # offline translator (Bergamot, de <-> en), crema's launcher "="; models are a setup step. Replaced argostranslate: 14 MiB instead of 665
    rclip # crema photo search by content (CLIP); its model is a setup step
    wtype # crema dictation types the words into the focused window
  ];

  # ==========================================================================
  # Laptop extras, rebuild 2: face unlock, scheduler, memory pressure, key remapping, Storage Sense
  # Face unlock (Windows Hello style) with the IR camera. One-time after the switch:
  #   sudo linux-enable-ir-emitter configure   then   sudo howdy add
  services.howdy = {
    enable = true;
    control = "sufficient"; # the face is enough; if it fails the password prompt follows
    settings.video.device_path = "/dev/video2";
  };
  services.linux-enable-ir-emitter = { enable = true; device = "video2"; };
  security.pam.services = {
    sudo.howdy.enable = true;
    polkit-1.howdy.enable = true;
    sddm.howdy.enable = true;
    crema-lock.howdy.enable = true; # /etc/pam.d/crema-lock: face, then password; the shell switches to it once it exists
  };
  services.scx-loader = { enable = true; config.default_sched = "scx_lavd"; }; # latency-first scheduler made for handhelds and laptops
  services.ananicy = { enable = true; package = pkgs.ananicy-cpp; rulesProvider = pkgs.ananicy-rules-cachyos; };
  systemd.oomd.enableUserSlices = true; # a runaway app is killed before the desktop freezes
  # A kernel OOM kill of one child (the Android emulator, a build) must not stop the whole Claude app and its terminals.
  systemd.user.units."app-com.anthropic.Claude-.scope" = { overrideStrategy = "asDropin"; text = "[Scope]\nOOMPolicy=continue\n"; };
  # Storage Sense: once a week, trash older than 30 days and caches untouched for 30 days. Model caches stay.
  systemd.user.services.storage-sense = {
    description = "Empty old trash and caches";
    serviceConfig.Type = "oneshot";
    path = [ pkgs.trash-cli pkgs.findutils ];
    script = ''
      trash-empty -f 30
      find "$HOME/.cache" -mindepth 1 \( -name huggingface -o -name ollama -o -name whisper -o -name quickshell \) -prune \
        -o -type f -atime +30 -delete
    '';
  };
  systemd.user.timers.storage-sense = {
    wantedBy = [ "timers.target" ];
    timerConfig = { OnCalendar = "weekly"; Persistent = true; RandomizedDelaySec = "1h"; };
  };
  # crema's club, cat and prefs in step with the phone (end-to-end encrypted, via crema-sync on Cloudflare);
  # waits for the pairing key from `node crema/sync/laptop.mjs pair`
  systemd.user.services.crema-sync = {
    description = "crema sync with the phone";
    wantedBy = [ "default.target" ];
    unitConfig.ConditionPathExists = "%h/.config/crema/sync.key";
    serviceConfig = { ExecStart = "${pkgs.nodejs}/bin/node /home/lk/NixConfig/crema/sync/laptop.mjs"; Restart = "always"; RestartSec = 30; };
  };

  # Laptop extras, rebuild 1 (low risk): printing, scanning, power, Vantage, safety, casting, local AI
  # ==========================================================================
  # Printers and scanners found on the network (IPP Everywhere / AirScan), no vendor drivers needed
  services.printing.enable = true;
  services.avahi = { enable = true; nssmdns4 = true; openFirewall = true; };
  hardware.sane = { enable = true; extraBackends = [ pkgs.sane-airscan ]; };

  # Auto power mode: performance when plugged in, power saver on battery (a pick in crema lasts until the next plug)
  services.udev.extraRules = ''
    SUBSYSTEM=="power_supply", KERNEL=="ACAD", ATTR{online}=="1", RUN+="${pkgs.power-profiles-daemon}/bin/powerprofilesctl set performance"
    SUBSYSTEM=="power_supply", KERNEL=="ACAD", ATTR{online}=="0", RUN+="${pkgs.power-profiles-daemon}/bin/powerprofilesctl set power-saver"
  '';

  # At boot and on every switch: crema's Vantage panel may write the charge limit, fan mode, Fn lock and camera
  # switch, and the power profile matches the charger (the udev rules above only fire when it is plugged or pulled).
  systemd.services.ideapad-desktop = {
    wantedBy = [ "graphical.target" ]; # power-profiles-daemon 0.30 starts after multi-user.target
    after = [ "power-profiles-daemon.service" ];
    wants = [ "power-profiles-daemon.service" ];
    serviceConfig = { Type = "oneshot"; RemainAfterExit = true; };
    script = ''
      d=/sys/bus/platform/devices/VPC2004:00
      for f in conservation_mode fan_mode fn_lock camera_power; do
        [ -e "$d/$f" ] && chgrp users "$d/$f" && chmod g+w "$d/$f"
      done
      [ "$(cat /sys/class/power_supply/ACAD/online)" = 1 ] && p=performance || p=power-saver
      ${pkgs.power-profiles-daemon}/bin/powerprofilesctl set "$p"
    '';
  };

  # realtime priority for PipeWire's audio threads (without it every boot logs RTKit errors and audio can crackle under load)
  security.rtkit.enable = true;

  # Bluetooth: battery levels of headsets, faster reconnects (LDAC/aptX + headset-mic switching come with PipeWire)
  hardware.bluetooth.settings.General = { Experimental = true; FastConnectable = true; };

  # Safety: ad/malware hosts blocklist, disk health warnings as desktop notifications
  networking.stevenblack.enable = true;
  services.smartd = { enable = true; notifications.systembus-notify.enable = true; };

  # Cast to TV (Miracast) and remote desktop (wayvnc, only runs when started from crema)
  networking.firewall.allowedTCPPorts = [ 7236 7250 5900 ];
  networking.firewall.allowedUDPPorts = [ 7236 ];

  # Phone as webcam: the loopback module is only loaded on demand (crema button), since Howdy breaks if it loads at boot
  boot.extraModulePackages = [ config.boot.kernelPackages.v4l2loopback ];

  # Local AI for the Copilot key (crema chat panel); runs on the Radeon iGPU through Vulkan
  services.ollama = { enable = true; package = pkgs.ollama-vulkan; };

  # Text expander (snippets live in ~/.config/espanso, never in this repo)
  services.espanso.enable = true;

  # ==========================================================================
  # Don't change this, it's the NixOS release this system was first installed with
  # ==========================================================================
  system.stateVersion = "26.05";
}
