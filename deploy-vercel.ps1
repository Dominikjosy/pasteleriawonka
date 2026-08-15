# Deploy the static site to Vercel from this folder.
# Run this from PowerShell in the project root.

Set-StrictMode -Version Latest
Push-Location $PSScriptRoot

$vercelCmd = Get-Command vercel -ErrorAction SilentlyContinue
if (-not $vercelCmd) {
  Write-Host "Vercel CLI not found. Using npx vercel..." -ForegroundColor Yellow
  npx vercel --prod --confirm
} else {
  Write-Host "Deploying with Vercel CLI..." -ForegroundColor Green
  vercel --prod --confirm
}

Pop-Location
