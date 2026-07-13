# AuraReview - Task-Aware AI Code Reviewer

AuraReview is a professional, developer-focused static web application designed to automate code quality checks before human review. By evaluating code directly against specific developer goals, custom repository guidelines (such as project-scoped configuration files), and potential regression hazards, it provides a comprehensive assessment beyond standard static analysis.

## Features

- **Contextual Goal Integration**: Evaluates source modifications specifically against the developer's declared task description.
- **Custom Rules Engine**: Validates code structures against user-defined guidelines, simulating repository-level lint rules or local workflow constraints.
- **Regression and Dependency Diagnostics**: Identifies risks associated with backward compatibility, resource locks, threads, and side-effects, generating a detailed verification test plan.
- **Side-by-Side Comparative Diff**: Renders before/after syntax layouts mapping original inputs alongside recommended improvements.
- **Inline Annotation Viewer**: Highlights exact rule warnings and errors inline with floating detail cards.
- **AI Pair Chat Interface**: Supports direct follow-up queries, allowing developers to generate specific test suites or request alternative implementations.

## Technology Stack

- **Core**: HTML5, Vanilla JavaScript (ES6 Modules)
- **Styles**: Vanilla CSS (Modern monochromatic grid/flex system, fully responsive)
- **Build Tool**: Vite 5
- **API Integration**: Direct client-side fetch integration with Google Gemini 1.5 APIs

---

## Getting Started

### Local Setup

To run and edit the application locally:

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Start the Development Server**:
   ```bash
   npm run dev
   ```

3. **Open the Application**:
   Navigate to the local port displayed in the terminal (usually `http://localhost:5173/`).

### Configuration

By default, the application runs in **Demo Mode**, which allows testing of three pre-built, realistic code vulnerabilities.

To enable live code reviews on custom inputs, click the **Settings icon** in the top-right header and configure:
- **Gemini API Key**: Your personal API token (stored securely in browser `localStorage`).
- **Model Selection**: Choose between Gemini 1.5 Flash (faster execution) or Gemini 1.5 Pro (deeper reasoning).
- **Temperature**: Fine-tune strictness vs. creativity of reviews.

---

## Deploying to GitHub Pages

AuraReview is fully optimized for zero-cost static hosting on GitHub Pages. Follow these steps to set up and deploy the repository:

### 1. Repository Setup

1. Create a new public repository on GitHub (e.g., named `aurareview`).
2. Initialize your local Git directory in the project root:
   ```bash
   git init
   git branch -M main
   ```
3. Add your remote repository origin:
   ```bash
   git remote add origin https://github.com/<your-username>/aurareview.git
   ```

### 2. Git Ignored Files

A standard `.gitignore` is provided to ensure local caches and environment variables are not checked into version control. Ensure the following files remain ignored:
- `node_modules/` (Local dependencies)
- `dist/` (Production build outputs)
- `.env` and `*.local` configurations

To commit and push the repository:
```bash
git add .
git commit -m "Initial commit: task-aware code reviewer prototype"
git push -u origin main
```

### 3. Deployment Configuration

Vite relative routing is pre-configured via `vite.config.js` (`base: './'`). This enables assets to resolve correctly regardless of subfolder paths, meaning no manual repository name matching is required in the configuration files.

#### Option A: Automatic Deployment via GitHub Actions (Recommended)

1. Create a workflow file in the directory `.github/workflows/deploy.yml`:
   ```yaml
   name: Deploy to GitHub Pages

   on:
     push:
       branches:
         - main

   permissions:
     contents: read
     pages: write
     id-token: write

   concurrency:
     group: 'pages'
     cancel-in-progress: true

   jobs:
     deploy:
       environment:
         name: github-pages
         url: ${{ steps.deployment.outputs.page_url }}
       runs-on: ubuntu-latest
       steps:
         - name: Checkout Source
           uses: actions/checkout@v4

         - name: Set up Node.js
           uses: actions/setup-node@v4
           with:
             node-version: 20
             cache: 'npm'

         - name: Install Dependencies
           run: npm ci

         - name: Build Application
           run: npm run build

         - name: Setup Pages
           uses: actions/configure-pages@v4

         - name: Upload Build Artifacts
           uses: actions/upload-pages-artifact@v3
           with:
             path: './dist'

         - name: Deploy to Pages
           id: deployment
           uses: actions/deploy-pages@v4
   ```
2. Push this file to your `main` branch. GitHub Actions will build and deploy the app automatically.
3. In your repository settings on GitHub, navigate to **Pages** and verify that **Build and deployment source** is set to **GitHub Actions**.

#### Option B: Manual Build and Deployment

If you prefer deploying from a dedicated `gh-pages` branch:
1. Build the production package locally:
   ```bash
   npm run build
   ```
   This generates the build folder `dist/`.
2. Push the contents of the `dist/` directory directly to a new `gh-pages` branch using helpers like the `gh-pages` npm package:
   ```bash
   npx gh-pages -d dist
   ```
