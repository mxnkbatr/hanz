# Puts the five secrets the iOS GitHub build (.github/workflows/ios.yml) needs
# into the repository, straight from local files, so nothing is pasted by hand.
#   powershell -ExecutionPolicy Bypass -File scripts\set-ios-secrets.ps1
# Needs: gh logged in (gh auth login), the App Store Connect key downloaded
# to Downloads as AuthKey_<KeyId>.p8, and mobile\.env.local.

param(
  [string]$KeyId = "KP29VW43UG",
  [string]$IssuerId = "250361b9-1123-45b8-9b4f-c2e44ddffc72",
  [string]$Repo = "mxnkbatr/hanz"
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

gh auth status *> $null
if ($LASTEXITCODE -ne 0) { Write-Host "Logging in to GitHub first..."; gh auth login --web --git-protocol https }

$p8 = Join-Path $env:USERPROFILE "Downloads\AuthKey_$KeyId.p8"
if (-not (Test-Path $p8)) { throw "Key file not found: $p8 (download it from App Store Connect -> Integrations -> hanz-ci -> Download)" }

$envFile = Join-Path $root "mobile\.env.local"
$vars = @{}
foreach ($line in Get-Content $envFile) {
  if ($line -match '^\s*([A-Z_]+)\s*=\s*(.*)\s*$') { $vars[$Matches[1]] = $Matches[2].Trim('"', "'") }
}
foreach ($k in "EXPO_PUBLIC_SUPABASE_URL", "EXPO_PUBLIC_SUPABASE_ANON_KEY") {
  if (-not $vars[$k]) { throw "$k missing in mobile\.env.local" }
}

function Set-RepoSecret($name, $value) {
  $value | gh secret set $name --repo $Repo
  if ($LASTEXITCODE -ne 0) { throw "Could not set $name" }
  Write-Host "  set $name"
}

Write-Host "Setting secrets on $Repo"
Set-RepoSecret "ASC_KEY_ID" $KeyId
Set-RepoSecret "ASC_ISSUER_ID" $IssuerId
Set-RepoSecret "ASC_KEY_P8" (Get-Content $p8 -Raw)
Set-RepoSecret "SUPABASE_URL" $vars["EXPO_PUBLIC_SUPABASE_URL"]
Set-RepoSecret "SUPABASE_ANON_KEY" $vars["EXPO_PUBLIC_SUPABASE_ANON_KEY"]
Write-Host "Done. Keep $p8 somewhere safe (Apple lets you download it only once)."
