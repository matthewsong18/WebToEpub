{
  pkgs,
  lib,
  config,
  inputs,
  ...
}:

let
  enableBrowserMcp = pkgs.stdenv.hostPlatform.isLinux;
  browserTools = import ./nix/browser-tools.nix { inherit pkgs; };
  browserEnvironment = [
    "DISPLAY"
    "WAYLAND_DISPLAY"
    "XDG_RUNTIME_DIR"
    "DBUS_SESSION_BUS_ADDRESS"
    "XAUTHORITY"
    "WEBTOEPUB_EXPLORATION_PORT"
  ];
in

{
  packages = [
    pkgs.cacert
    pkgs.git
    pkgs.biome
    pkgs.unzip
  ]
  ++ lib.optionals enableBrowserMcp [
    pkgs.chromium
    browserTools.explore
    browserTools.playwright
  ];

  scripts = lib.optionalAttrs enableBrowserMcp {
    webtoepub-browser-mcp = {
      description = "Run Chrome DevTools MCP with the project's Chromium and a dedicated profile";
      exec = ''
        export PATH="${pkgs.nodejs_24}/bin:$PATH"
        browser_profile=${lib.escapeShellArg "${config.devenv.state}/agent-chromium"}
        browser_profile="''${WEBTOEPUB_BROWSER_PROFILE:-$browser_profile}"
        browser_args=(--executablePath=${pkgs.chromium}/bin/chromium --userDataDir="$browser_profile")
        if [[ "''${1:-}" == "--exploration" ]]; then
          shift
          browser_args=(--browserUrl="http://127.0.0.1:''${WEBTOEPUB_EXPLORATION_PORT:-9223}")
        fi
        exec ${pkgs.nodejs_24}/bin/npx --yes chrome-devtools-mcp@1.12.0 \
          "''${browser_args[@]}" \
          --filesystemRoot=${lib.escapeShellArg config.devenv.root} \
          --categoryExtensions \
          --no-usage-statistics \
          --no-performance-crux \
          "$@"
      '';
    };
  };

  files.".codex/config.toml".toml = {
    model = "gpt-6.1-sol";
    model_reasoning_effort = "medium";
    agents = {
      default_subagent_model = "gpt-6-luna";
      default_subagent_reasoning_effort = "high";
    };
  }
  // lib.optionalAttrs enableBrowserMcp {
    mcp_servers.webtoepub_browser = {
      command = "${config.scripts.webtoepub-browser-mcp.scriptPackage}/bin/webtoepub-browser-mcp";
      cwd = config.devenv.root;
      startup_timeout_sec = 120;
      tool_timeout_sec = 120;
      env_vars = browserEnvironment;
    };
    mcp_servers.webtoepub_exploration = {
      command = "${config.scripts.webtoepub-browser-mcp.scriptPackage}/bin/webtoepub-browser-mcp";
      args = [ "--exploration" ];
      cwd = config.devenv.root;
      startup_timeout_sec = 120;
      tool_timeout_sec = 120;
      env_vars = browserEnvironment;
    };
  };

  languages.javascript = {
    enable = true;
    lsp.enable = true;
    nodejs.enable = true;
    npm.enable = true;
  };

  languages.typescript = {
    enable = true;
  };

  env = lib.optionalAttrs enableBrowserMcp {
    PLAYWRIGHT_BROWSERS_PATH = "${browserTools.browsers}";
    PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD = "1";
    PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = "true";
  };
}
