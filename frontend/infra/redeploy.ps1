# =============================================================================
# Banjir Intelligence - Quick Redeploy (build, upload, invalidate cache)
# =============================================================================
# Use this after the initial deploy.ps1 has been run successfully.
# Usage: powershell -ExecutionPolicy Bypass -File redeploy.ps1
# =============================================================================

$ErrorActionPreference = "Stop"

$BUCKET_NAME = "banjir-intelligence-frontend"
$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$frontendDir = Split-Path -Parent $SCRIPT_DIR

# Get distribution ID
$DISTRIBUTION_ID = aws cloudfront list-distributions `
    --query "DistributionList.Items[?Comment=='Banjir Intelligence Frontend Distribution'].Id" `
    --output text

if (-not $DISTRIBUTION_ID -or $DISTRIBUTION_ID -eq "None") {
    Write-Host "ERROR: No CloudFront distribution found. Run deploy.ps1 first." -ForegroundColor Red
    exit 1
}

Write-Host "=== Quick Redeploy ===" -ForegroundColor Cyan
Write-Host "Distribution: $DISTRIBUTION_ID"
Write-Host ""

# Build
Write-Host "[1/3] Building..." -ForegroundColor Yellow
Push-Location $frontendDir
npm run build
Pop-Location

# Upload
Write-Host "[2/3] Uploading to S3..." -ForegroundColor Yellow
$distDir = Join-Path $frontendDir "dist"

aws s3 sync $distDir "s3://$BUCKET_NAME" --delete `
    --cache-control "public, max-age=31536000, immutable" `
    --exclude "index.html" `
    --exclude "manifest.webmanifest"

aws s3 cp "$distDir\index.html" "s3://$BUCKET_NAME/index.html" `
    --cache-control "public, max-age=0, must-revalidate" `
    --content-type "text/html"

if (Test-Path "$distDir\manifest.webmanifest") {
    aws s3 cp "$distDir\manifest.webmanifest" "s3://$BUCKET_NAME/manifest.webmanifest" `
        --cache-control "public, max-age=0, must-revalidate" `
        --content-type "application/manifest+json"
}

# Invalidate CloudFront cache
Write-Host "[3/3] Invalidating CloudFront cache..." -ForegroundColor Yellow
aws cloudfront create-invalidation --distribution-id $DISTRIBUTION_ID --paths "/*" | Out-Null

Write-Host ""
Write-Host "=== Done! Changes will propagate in ~30 seconds ===" -ForegroundColor Green
