# Git Setup Instructions

## Option 1: Install Git for Windows

1. Download Git from: https://git-scm.com/download/win
2. Run the installer (use default settings)
3. Restart your terminal/PowerShell
4. Then run these commands:

```bash
# Initialize git repository
git init

# Add all files
git add .

# Create initial commit
git commit -m "Initial commit: FugiClone Discord voice channel viewer"

# Add remote repository (if you have one on GitHub/GitLab)
git remote add origin YOUR_REPO_URL

# Push to remote
git push -u origin main
```

## Option 2: Use GitHub Desktop

1. Download from: https://desktop.github.com/
2. Install and sign in
3. Click "File" → "Add Local Repository"
4. Select your `fugiclone` folder
5. Click "Publish repository" to create a new GitHub repo

## Option 3: Manual Upload

If you prefer not to use Git, you can:
- Use FileZilla/WinSCP to upload files directly to your server
- Use a cloud storage service
- Zip the files and transfer them

## Important Notes

- The `.gitignore` file is already configured to exclude:
  - `node_modules/`
  - `.env` files (sensitive credentials)
  - `dist/` (build output)
  
- **Never commit your `.env` file** - it contains your Discord secrets!

