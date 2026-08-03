# Install/test on a local NTFS path (pCloud cannot create npm workspace symlinks).
$ErrorActionPreference = "Stop"
$src = Split-Path -Parent $PSScriptRoot
if (-not (Test-Path (Join-Path $src "package.json"))) { $src = Get-Location }
$dst = Join-Path $env:LOCALAPPDATA "skyrim-forge-build"
New-Item -ItemType Directory -Force -Path $dst | Out-Null
robocopy "$src\apps" "$dst\apps" /MIR /XD node_modules dist /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
robocopy "$src\clients" "$dst\clients" /MIR /XD node_modules dist /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
robocopy "$src\packages" "$dst\packages" /MIR /XD node_modules dist /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
robocopy "$src\scripts" "$dst\scripts" /MIR /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
Copy-Item "$src\package.json" "$dst\package.json" -Force
if (Test-Path "$src\package-lock.json") { Copy-Item "$src\package-lock.json" "$dst\package-lock.json" -Force }
if (Test-Path "$src\.npmrc") { Copy-Item "$src\.npmrc" "$dst\.npmrc" -Force }
if (Test-Path "$src\tsconfig.base.json") { Copy-Item "$src\tsconfig.base.json" "$dst\tsconfig.base.json" -Force }
Set-Location $dst
npm install --no-fund --no-audit
Write-Host "Build mirror ready at $dst"
Write-Host "Run tests: npm test"
Write-Host "Dev a service: npm run dev -w @skyrim-forge/accounts"