{
  # Android build shell for the crema launcher. Kept out of configuration.nix on purpose.
  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-26.11";
  outputs = { nixpkgs, ... }:
    let
      pkgs = import nixpkgs {
        system = "x86_64-linux";
        config = { allowUnfree = true; android_sdk.accept_license = true; };
      };
      sdk = pkgs.androidenv.composeAndroidPackages {
        platformVersions = [ "36" ];
        buildToolsVersions = [ "36.0.0" ];
        includeEmulator = true;
        includeSystemImages = true;
        systemImageTypes = [ "google_apis" ];
        abiVersions = [ "x86_64" ];
      };
    in {
      devShells.x86_64-linux.default = pkgs.mkShell {
        packages = [ sdk.androidsdk pkgs.jdk17 pkgs.gradle ];
        ANDROID_HOME = "${sdk.androidsdk}/libexec/android-sdk";
        ANDROID_SDK_ROOT = "${sdk.androidsdk}/libexec/android-sdk";
        GRADLE_OPTS = "-Dorg.gradle.project.android.aapt2FromMavenOverride=${sdk.androidsdk}/libexec/android-sdk/build-tools/36.0.0/aapt2";
      };
    };
}
