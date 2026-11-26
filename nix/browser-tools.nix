{ pkgs }:

let
  browsers = pkgs.playwright-driver.selectBrowsers {
    withChromium = true;
    withFirefox = true;
    withWebkit = false;
    withChromiumHeadlessShell = false;
  };
  browserEnvironment = ''
    export PLAYWRIGHT_BROWSERS_PATH=${browsers}
    export PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
    export PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=true
  '';
in
{
  inherit browsers;

  explore = pkgs.writeShellApplication {
    name = "webtoepub-explore";
    derivationArgs.preCheck = ''
      ${pkgs.nodejs_24}/bin/node --check ${../tools/explore.cjs}
    '';
    text = browserEnvironment + ''
      export WEBTOEPUB_PLAYWRIGHT_MODULE=${pkgs.playwright-driver}
      exec ${pkgs.nodejs_24}/bin/node ${../tools/explore.cjs} "$@"
    '';
  };

  playwright = pkgs.writeShellApplication {
    name = "playwright";
    text = browserEnvironment + ''
      exec ${pkgs.nodejs_24}/bin/node ${pkgs.playwright-driver}/cli.js "$@"
    '';
  };
}
