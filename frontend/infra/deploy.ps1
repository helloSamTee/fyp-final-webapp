# =============================================================================
# Banjir Intelligence - S3 + CloudFront Deployment Script (PowerShell)
# =============================================================================
# This script:
# 1. Creates an S3 bucket (private, no public access)
# 2. Creates a CloudFront Origin Access Control (OAC)
# 3. Creates a CloudFront distribution with HTTPS and SPA 404 handling
# 4. Attaches a bucket policy allowing CloudFront to read from S3
# 5. Builds and uploads the frontend
#
# Prerequisites:
# - AWS CLI v2 configured with appropriate credentials
# - Node.js/npm installed
#
# Usage: powershell -ExecutionPolicy Bypass -File deploy.ps1
# =============================================================================

$ErrorActionPreference = "Stop"

# --- Configuration ---
$BUCKET_NAME = "banjir-intelligence-frontend"
$REGION = "us-east-1"
$OAC_NAME = "banjir-intelligence-oac"
$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "=== Banjir Intelligence Deployment ===" -ForegroundColor Cyan
Write-Host ""

# --- Step 1: Create S3 Bucket ---
Write-Host "[1/6] Creating S3 bucket: $BUCKET_NAME" -ForegroundColor Yellow
try {
    aws s3api head-bucket --bucket $BUCKET_NAME 2>$null
    Write-Host "  Bucket already exists, skipping creation."
} catch {
    aws s3api create-bucket --bucket $BUCKET_NAME --region $REGION
    Write-Host "  Bucket created."
}

# Block all public access
Write-Host "  Blocking public access..."
aws s3api put-public-access-block `
    --bucket $BUCKET_NAME `
    --public-access-block-configuration "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"

Write-Host ""

# --- Step 2: Create Origin Access Control ---
Write-Host "[2/6] Creating CloudFront Origin Access Control: $OAC_NAME" -ForegroundColor Yellow
$existingOac = aws cloudfront list-origin-access-controls --query "OriginAccessControlList.Items[?Name=='$OAC_NAME'].Id" --output text 2>$null

if ($existingOac -and $existingOac -ne "None" -and $existingOac.Trim() -ne "") {
    $OAC_ID = $existingOac.Trim()
    Write-Host "  OAC already exists: $OAC_ID"
} else {
    $oacResult = aws cloudfront create-origin-access-control `
        --origin-access-control-config "Name=$OAC_NAME,Description=OAC for Banjir Intelligence frontend,SigningProtocol=sigv4,SigningBehavior=always,OriginAccessControlOriginType=s3" | ConvertFrom-Json
    $OAC_ID = $oacResult.OriginAccessControl.Id
    Write-Host "  OAC created: $OAC_ID"
}

Write-Host ""

# --- Step 3: Create CloudFront Distribution ---
Write-Host "[3/6] Creating CloudFront distribution..." -ForegroundColor Yellow

# Check if distribution already exists
$existingDists = aws cloudfront list-distributions `
    --query "DistributionList.Items[?Comment=='Banjir Intelligence Frontend Distribution'].{Id:Id,DomainName:DomainName}" `
    --output json | ConvertFrom-Json

if ($existingDists -and $existingDists.Count -gt 0) {
    $DISTRIBUTION_ID = $existingDists[0].Id
    $DOMAIN_NAME = $existingDists[0].DomainName
    Write-Host "  Distribution already exists: $DISTRIBUTION_ID"
    Write-Host "  Domain: https://$DOMAIN_NAME"
} else {
    # Read and prepare the config
    $configContent = Get-Content "$SCRIPT_DIR\cf-distribution-config.json" -Raw
    $configContent = $configContent -replace "REPLACE_WITH_OAC_ID", $OAC_ID

    # Parse, remove conflicting fields, and save to temp file
    $configObj = $configContent | ConvertFrom-Json
    $configObj.DefaultCacheBehavior.PSObject.Properties.Remove("ForwardedValues")
    $configObj.DefaultCacheBehavior.PSObject.Properties.Remove("MinTTL")
    $configObj.DefaultCacheBehavior.PSObject.Properties.Remove("DefaultTTL")
    $configObj.DefaultCacheBehavior.PSObject.Properties.Remove("MaxTTL")

    $tempConfig = "$env:TEMP\cf-config-temp.json"
    $configObj | ConvertTo-Json -Depth 10 | Set-Content $tempConfig -Encoding UTF8

    $distResult = aws cloudfront create-distribution --distribution-config "file://$tempConfig" | ConvertFrom-Json
    $DISTRIBUTION_ID = $distResult.Distribution.Id
    $DOMAIN_NAME = $distResult.Distribution.DomainName

    Remove-Item $tempConfig -ErrorAction SilentlyContinue
    Write-Host "  Distribution created: $DISTRIBUTION_ID"
    Write-Host "  Domain: https://$DOMAIN_NAME"
}

Write-Host ""

# --- Step 4: Attach Bucket Policy ---
Write-Host "[4/6] Attaching bucket policy for CloudFront access..." -ForegroundColor Yellow
$ACCOUNT_ID = aws sts get-caller-identity --query Account --output text

$policyContent = Get-Content "$SCRIPT_DIR\s3-bucket-policy.json" -Raw
$policyContent = $policyContent -replace "REPLACE_WITH_ACCOUNT_ID", $ACCOUNT_ID
$policyContent = $policyContent -replace "REPLACE_WITH_DISTRIBUTION_ID", $DISTRIBUTION_ID

$tempPolicy = "$env:TEMP\s3-policy-temp.json"
$policyContent | Set-Content $tempPolicy -Encoding UTF8

aws s3api put-bucket-policy --bucket $BUCKET_NAME --policy "file://$tempPolicy"
Remove-Item $tempPolicy -ErrorAction SilentlyContinue
Write-Host "  Bucket policy attached."

Write-Host ""

# --- Step 5: Build Frontend ---
Write-Host "[5/6] Building frontend..." -ForegroundColor Yellow
$frontendDir = Split-Path -Parent $SCRIPT_DIR
Push-Location $frontendDir
npm run build
Pop-Location
Write-Host "  Build complete."

Write-Host ""

# --- Step 6: Upload to S3 ---
Write-Host "[6/6] Uploading to S3..." -ForegroundColor Yellow
$distDir = Join-Path $frontendDir "dist"

# Upload all assets with long cache (immutable hashed files)
aws s3 sync $distDir "s3://$BUCKET_NAME" --delete `
    --cache-control "public, max-age=31536000, immutable" `
    --exclude "index.html" `
    --exclude "manifest.webmanifest"

# Upload index.html with no-cache (so updates propagate immediately)
aws s3 cp "$distDir\index.html" "s3://$BUCKET_NAME/index.html" `
    --cache-control "public, max-age=0, must-revalidate" `
    --content-type "text/html"

# Upload manifest if exists
if (Test-Path "$distDir\manifest.webmanifest") {
    aws s3 cp "$distDir\manifest.webmanifest" "s3://$BUCKET_NAME/manifest.webmanifest" `
        --cache-control "public, max-age=0, must-revalidate" `
        --content-type "application/manifest+json"
}

Write-Host "  Upload complete."

Write-Host ""
Write-Host "=== Deployment Complete ===" -ForegroundColor Green
Write-Host ""
Write-Host "CloudFront URL: https://$DOMAIN_NAME" -ForegroundColor Cyan
Write-Host "Distribution ID: $DISTRIBUTION_ID"
Write-Host ""
Write-Host "=== NEXT STEPS ===" -ForegroundColor Yellow
Write-Host "1. Wait for CloudFront distribution to deploy (Status: Deployed) - takes 5-15 minutes"
Write-Host "2. Update Cognito App Client callback URLs:"
Write-Host "   - Allowed callback URL: https://$DOMAIN_NAME/auth/callback"
Write-Host "   - Allowed sign-out URL: https://$DOMAIN_NAME"
Write-Host "3. (Optional) To invalidate cache after future deploys:"
Write-Host "   aws cloudfront create-invalidation --distribution-id $DISTRIBUTION_ID --paths '/*'"
Write-Host ""
