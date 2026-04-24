#!/bin/bash

# Buffalo Startup Week App - GCP Deployment Automation Script
# Usage: chmod +x deploy.sh && ./deploy.sh

set -e  # Exit on error

echo "🚀 Buffalo Startup Week - GCP Deployment"
echo "=========================================="
echo ""

# Color codes
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Step 1: Project Setup
echo -e "${BLUE}[1/5] Setting up GCP Project...${NC}"
read -p "Enter GCP Project ID (e.g., bsw-app-2026): " PROJECT_ID

gcloud projects create $PROJECT_ID --name="Buffalo Startup Week" 2>/dev/null || true
gcloud config set project $PROJECT_ID

echo "Enabling required APIs..."
gcloud services enable cloudresourcemanager.googleapis.com compute.googleapis.com \
  run.googleapis.com storage.googleapis.com firestore.googleapis.com cloudbuild.googleapis.com

echo "Waiting for APIs to activate..."
sleep 5

gcloud config set run/region us-central1
gcloud config set compute/region us-central1

echo -e "${GREEN}✓ Project setup complete${NC}\n"

# Step 2: Deploy Backend
echo -e "${BLUE}[2/5] Deploying Backend to Cloud Run...${NC}"
cd bsw-connect/backend

echo "Building and deploying..."
gcloud run deploy bsw-backend \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --memory 256Mi \
  --timeout 60 \
  --quiet

# Get backend URL
BACKEND_URL=$(gcloud run services describe bsw-backend --region us-central1 --format='value(status.url)')
echo -e "${GREEN}✓ Backend deployed${NC}"
echo -e "Backend URL: ${YELLOW}$BACKEND_URL${NC}\n"

# Step 3: Build Frontend
echo -e "${BLUE}[3/5] Building Frontend...${NC}"
cd ../frontend

# Create .env.production
echo "VITE_API_URL=$BACKEND_URL" > .env.production
echo "Created .env.production with backend URL"

npm run build
echo -e "${GREEN}✓ Frontend built${NC}\n"

# Step 4: Deploy Frontend to Cloud Storage + CDN
echo -e "${BLUE}[4/5] Deploying Frontend to Cloud Storage...${NC}"

BUCKET_NAME="bsw-app-frontend-$(date +%s)"
echo "Creating bucket: $BUCKET_NAME"

gsutil mb -c STANDARD -l us-central1 gs://$BUCKET_NAME/

echo "Uploading files..."
gsutil -m cp -r dist/* gs://$BUCKET_NAME/

echo "Making files public..."
gsutil iam ch allUsers:objectViewer gs://$BUCKET_NAME

echo "Configuring as static website..."
gsutil web set -m index.html -e index.html gs://$BUCKET_NAME/

echo -e "${GREEN}✓ Frontend uploaded${NC}\n"

# Step 5: Setup CDN
echo -e "${BLUE}[5/5] Setting up Cloud CDN...${NC}"

echo "Creating backend bucket with CDN..."
gcloud compute backend-buckets create bsw-backend-bucket \
  --gcs-uri-prefix=gs://$BUCKET_NAME \
  --enable-cdn \
  --quiet 2>/dev/null || {
  echo "Backend bucket already exists, updating..."
  gcloud compute backend-buckets update bsw-backend-bucket \
    --gcs-uri-prefix=gs://$BUCKET_NAME \
    --quiet
}

echo "Creating load balancer..."
gcloud compute url-maps create bsw-url-map \
  --default-service=bsw-backend-bucket \
  --quiet 2>/dev/null || true

gcloud compute target-http-proxies create bsw-http-proxy \
  --url-map=bsw-url-map \
  --quiet 2>/dev/null || true

gcloud compute forwarding-rules create bsw-frontend \
  --global \
  --target-http-proxy=bsw-http-proxy \
  --ports=80 \
  --quiet 2>/dev/null || {
  echo "Forwarding rule already exists"
}

FRONTEND_IP=$(gcloud compute forwarding-rules describe bsw-frontend --global --format="value(IPAddress)")

echo -e "${GREEN}✓ CDN configured${NC}\n"

# Summary
echo ""
echo "=========================================="
echo -e "${GREEN}🎉 Deployment Complete!${NC}"
echo "=========================================="
echo ""
echo "Your app is live at:"
echo -e "${YELLOW}http://$FRONTEND_IP/${NC}"
echo ""
echo "Backend API:"
echo -e "${YELLOW}$BACKEND_URL${NC}"
echo ""
echo "GCP Project:"
echo -e "${YELLOW}$PROJECT_ID${NC}"
echo ""
echo "Storage Bucket:"
echo -e "${YELLOW}gs://$BUCKET_NAME/${NC}"
echo ""
echo "Next steps:"
echo "1. Open http://$FRONTEND_IP in your browser"
echo "2. Create a profile and test the app"
echo "3. Go to http://$FRONTEND_IP/#/admin to enable networking"
echo "4. Monitor costs at: https://console.cloud.google.com/billing"
echo ""
echo "To view logs:"
echo "  gcloud run logs read bsw-backend --limit 50"
echo ""
echo "To delete (free up credits):"
echo "  gcloud run services delete bsw-backend"
echo "  gsutil -m rm -r gs://$BUCKET_NAME"
echo ""
