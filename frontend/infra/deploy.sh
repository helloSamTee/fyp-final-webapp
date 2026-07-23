#!/bin/bash
# =============================================================================
# Banjir Intelligence - S3 + CloudFront Deployment Script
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
# - jq installed (for JSON parsing)
#
# Usage: bash deploy.sh
# =============================================================================

set -e

# --- Configuration ---
BUCKET_NAME="banjir-intelligence-frontend"
REGION="us-east-1"
OAC_NAME="banjir-intelligence-oac"

echo "=== Banjir Intelligence Deployment ==="
echo ""

# --- Step 1: Create S3 Bucket ---
echo "[1/6] Creating S3 bucket: $BUCKET_NAME"
if aws s3api head-bucket --bucket "$BUCKET_NAME" 2>/dev/null; then
  echo "  Bucket already exists, skipping creation."
else
  aws s3api create-bucket \
    --bucket "$BUCKET_NAME" \
    --region "$REGION"
  echo "  Bucket created."
fi

# Block all public access (we serve via CloudFront only)
echo "  Blocking public access..."
aws s3api put-public-access-block \
  --bucket "$BUCKET_NAME" \
  --public-access-block-configuration \
    BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true

echo ""

# --- Step 2: Create Origin Access Control ---
echo "[2/6] Creating CloudFront Origin Access Control: $OAC_NAME"
OAC_ID=$(aws cloudfront list-origin-access-controls --query "OriginAccessControlList.Items[?Name=='$OAC_NAME'].Id" --output text)

if [ -n "$OAC_ID" ] && [ "$OAC_ID" != "None" ]; then
  echo "  OAC already exists: $OAC_ID"
else
  OAC_RESULT=$(aws cloudfront create-origin-access-control \
    --origin-access-control-config \
      "Name=$OAC_NAME,Description=OAC for Banjir Intelligence frontend,SigningProtocol=sigv4,SigningBehavior=always,OriginAccessControlOriginType=s3")
  OAC_ID=$(echo "$OAC_RESULT" | jq -r '.OriginAccessControl.Id')
  echo "  OAC created: $OAC_ID"
fi

echo ""

# --- Step 3: Create CloudFront Distribution ---
echo "[3/6] Creating CloudFront distribution..."

# Update the config with the OAC ID
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CONFIG_FILE="$SCRIPT_DIR/cf-distribution-config.json"

# Replace the OAC placeholder
DIST_CONFIG=$(cat "$CONFIG_FILE" | sed "s/REPLACE_WITH_OAC_ID/$OAC_ID/g")

# Check if distribution already exists
EXISTING_DIST=$(aws cloudfront list-distributions \
  --query "DistributionList.Items[?Comment=='Banjir Intelligence Frontend Distribution'].{Id:Id,Domain:DomainName}" \
  --output json)

DIST_COUNT=$(echo "$EXISTING_DIST" | jq 'length')

if [ "$DIST_COUNT" -gt "0" ]; then
  DISTRIBUTION_ID=$(echo "$EXISTING_DIST" | jq -r '.[0].Id')
  DOMAIN_NAME=$(echo "$EXISTING_DIST" | jq -r '.[0].Domain')
  echo "  Distribution already exists: $DISTRIBUTION_ID"
  echo "  Domain: $DOMAIN_NAME"
else
  # Remove ForwardedValues since we're using a CachePolicyId (they conflict)
  CLEAN_CONFIG=$(echo "$DIST_CONFIG" | jq 'del(.DefaultCacheBehavior.ForwardedValues, .DefaultCacheBehavior.MinTTL, .DefaultCacheBehavior.DefaultTTL, .DefaultCacheBehavior.MaxTTL)')
  
  DIST_RESULT=$(echo "$CLEAN_CONFIG" | aws cloudfront create-distribution --distribution-config file:///dev/stdin)
  DISTRIBUTION_ID=$(echo "$DIST_RESULT" | jq -r '.Distribution.Id')
  DOMAIN_NAME=$(echo "$DIST_RESULT" | jq -r '.Distribution.DomainName')
  echo "  Distribution created: $DISTRIBUTION_ID"
  echo "  Domain: https://$DOMAIN_NAME"
fi

echo ""

# --- Step 4: Attach Bucket Policy ---
echo "[4/6] Attaching bucket policy for CloudFront access..."
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)

POLICY=$(cat "$SCRIPT_DIR/s3-bucket-policy.json" | \
  sed "s/REPLACE_WITH_ACCOUNT_ID/$ACCOUNT_ID/g" | \
  sed "s/REPLACE_WITH_DISTRIBUTION_ID/$DISTRIBUTION_ID/g")

echo "$POLICY" | aws s3api put-bucket-policy --bucket "$BUCKET_NAME" --policy file:///dev/stdin
echo "  Bucket policy attached."

echo ""

# --- Step 5: Build Frontend ---
echo "[5/6] Building frontend..."
FRONTEND_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$FRONTEND_DIR"
npm run build
echo "  Build complete."

echo ""

# --- Step 6: Upload to S3 ---
echo "[6/6] Uploading to S3..."
aws s3 sync dist/ "s3://$BUCKET_NAME" --delete \
  --cache-control "public, max-age=31536000, immutable" \
  --exclude "index.html" \
  --exclude "manifest.webmanifest"

# Upload index.html and manifest with short cache (so updates propagate quickly)
aws s3 cp dist/index.html "s3://$BUCKET_NAME/index.html" \
  --cache-control "public, max-age=0, must-revalidate" \
  --content-type "text/html"

if [ -f dist/manifest.webmanifest ]; then
  aws s3 cp dist/manifest.webmanifest "s3://$BUCKET_NAME/manifest.webmanifest" \
    --cache-control "public, max-age=0, must-revalidate" \
    --content-type "application/manifest+json"
fi

echo "  Upload complete."

echo ""
echo "=== Deployment Complete ==="
echo ""
echo "CloudFront URL: https://$DOMAIN_NAME"
echo "Distribution ID: $DISTRIBUTION_ID"
echo ""
echo "=== NEXT STEPS ==="
echo "1. Wait for CloudFront distribution to deploy (Status: Deployed) — can take 5-15 minutes"
echo "2. Update Cognito App Client callback URLs:"
echo "   - Allowed callback URL: https://$DOMAIN_NAME/auth/callback"
echo "   - Allowed sign-out URL: https://$DOMAIN_NAME"
echo "3. (Optional) To invalidate cache after future deploys:"
echo "   aws cloudfront create-invalidation --distribution-id $DISTRIBUTION_ID --paths '/*'"
echo ""
