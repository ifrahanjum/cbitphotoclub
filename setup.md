# 🛠️ CPC Photography Club Website - Setup Guide

This guide explains how to set up the project locally for development and deploy it to production.

---

## 📋 Prerequisites

Make sure you have the following installed locally:
* **Node.js** (v18.x or later)
* **npm** (v9.x or later)
* A **Supabase** account (Free tier works perfectly)
* A **Google Cloud Console** account (to set up the Google Drive API service account)

---

## 🚀 1. Local Environment Variables Setup

1. In the `cpc-app` directory, copy the template file to create your local variables:
   ```bash
   cp .env.example .env
   ```
2. Open `.env` and fill in the values described in the sections below.

---

## 🗄️ 2. Supabase Database Setup

1. Create a new project in your **Supabase Dashboard**.
2. Retrieve your credentials from your Supabase Project Settings (under **API**):
   * `NEXT_PUBLIC_SUPABASE_URL`: Your Project URL.
   * `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your project `anon` / `public` API key.
   * `SUPABASE_SERVICE_ROLE_KEY`: Your project `service_role` secret key (keep this safe!).
3. Navigate to the **SQL Editor** in your Supabase Dashboard.
4. Execute the migration scripts located in the `db/migrations/` directory in order:
   * **`0001_init.sql`**: Configures tables (`members`, `events`, `photos`, junctions), triggers, and Row Level Security (RLS) policies.
   * **`0002_analytics_views.sql`**: Creates database views for dashboard analytics.
   * **`0003_counter_rpcs.sql`**: Installs stored functions to increment view/download counts.
   * **`0004_tags_rpc.sql`**: Registers category and event tag querying helpers.
   * **`0005_drop_member_analytics.sql`**: Cleans up unused views.
   * **`0006_gallery_filters_and_team_public.sql`**: Adds roles and coordinator indexing capabilities.
   * **`0007_viewer_rls_policies.sql`**: Configures access permissions for anonymous public visitors.
   * **`0008_linter_fixes.sql`**: Applies optimization updates.

---

## 📁 3. Google Drive API Service Account Setup

Since photo binaries are stored in Google Drive, the app uses a **Google Service Account** (which acts as a bot) to read the folders and photos.

### A. Create the Service Account
1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project (e.g. `cpc-sync`).
3. Search for and enable the **Google Drive API**.
4. Navigate to **IAM & Admin > Service Accounts** and click **Create Service Account**.
5. Give it a name, click **Create and Continue**, and skip the optional roles (just click **Done**).
6. Copy the generated **Service Account Email** (e.g., `sync-bot@cpc-sync.iam.gserviceaccount.com`).
7. Paste this email value into your `.env` file under `GOOGLE_DRIVE_CLIENT_EMAIL`.

### B. Generate Key File
1. In the Service Accounts list, click on the email of the account you just created.
2. Go to the **Keys** tab, click **Add Key > Create New Key**, select **JSON**, and click **Create**.
3. A JSON credentials file will download. Open this file and find the `"private_key"` property.
4. Paste the private key string (including the `\n` linebreaks) into your `.env` file under `GOOGLE_DRIVE_PRIVATE_KEY`.

### C. Share Your Google Drive Folder
1. Create a root folder in your Google Drive (e.g., `CPC Galleries`).
2. Right-click the folder, select **Share**, and invite the **Service Account Email** you copied in Step A. Give it **Viewer** or **Editor** permission.
3. Open the folder in your browser. Look at the URL and copy the long string of characters at the end (after `/folders/`):
   * Example URL: `https://drive.google.com/drive/folders/1a2b3c4d5e6f...`
   * Root Folder ID: `1a2b3c4d5e6f...`
4. Paste this ID value into your `.env` file under `GOOGLE_DRIVE_ROOT_FOLDER_ID`.

---

## 💻 4. Running the Application Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the local Next.js development server:
   ```bash
   npm run dev
   ```
3. Open your browser and navigate to `http://localhost:3000`.

---

## 🌐 5. Deploying to Production (Vercel)

1. Push your `cpc-app` folder contents to a new repository on **GitHub**.
2. Import the repository in your **Vercel Dashboard**.
3. Under **Build & Development Settings**, if `cpc-app` is a subfolder, set the **Root Directory** to `cpc-app` (if it's already the root of your repository, leave it as is).
4. Add all the environment variables from your local `.env` file into the **Environment Variables** panel in Vercel settings.
5. Click **Deploy**. Vercel will automatically build and serve the application!
