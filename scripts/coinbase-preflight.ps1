# Read-only Coinbase for Agents preflight check (zero trades, zero secrets printed).
# Set COINBASE_ENV, COINBASE_KEY_ID, and COINBASE_KEY_SECRET in your shell before running.

$ErrorActionPreference = "Stop"

if (-not (Get-Command coinbase -ErrorAction SilentlyContinue)) {
  Write-Error "coinbase CLI not found. Install with: npm install -g @coinbase/coinbase-cli"
  exit 1
}

Write-Host "=== Coinbase CLI Environment ==="
coinbase env

if (-not $env:COINBASE_KEY_ID -or -not $env:COINBASE_KEY_SECRET) {
  Write-Host ""
  Write-Host "No runtime CDP API key detected in this shell." -ForegroundColor Yellow
  Write-Host "Set them locally (never paste secrets in chat):"
  Write-Host '  $env:COINBASE_ENV="live"'
  Write-Host '  $env:COINBASE_KEY_ID="organizations/.../apiKeys/..."'
  Write-Host '  $env:COINBASE_KEY_SECRET="-----BEGIN EC PRIVATE KEY-----..."'
  exit 0
}

Write-Host ""
Write-Host "=== Portfolios (Isolated Agent Portfolio Check) ==="
coinbase portfolios list

Write-Host ""
Write-Host "=== Balances ==="
coinbase balance

Write-Host ""
Write-Host "=== Active Fee Tier ==="
coinbase fees

Write-Host ""
Write-Host "=== x402 Free Discovery (Base) ==="
coinbase x402 resources q==base
