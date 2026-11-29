# Frontend Design Audit skill for Antigravity

Workspace skill for auditing and improving an existing React + Vite frontend.

## Install in one project (recommended)

Copy the entire `frontend-design-audit` folder into your project at:

```text
<your-react-vite-project>/
└── .agents/
    └── skills/
        └── frontend-design-audit/
            ├── SKILL.md
            ├── references/
            ├── scripts/
            └── templates/
```

Antigravity's current default workspace skill directory is `.agents/skills/`. The skill is project-specific and can be committed with the project. Restart the Antigravity conversation or refresh/reload skills if it does not appear. Check the Agent panel's Customizations/Skills area to confirm discovery.

## Install globally (all projects)

Copy the folder to:

```text
~/.gemini/config/skills/frontend-design-audit/
```

On Windows, `~` means your user profile directory, usually `C:\Users\<username>`. Create the folders if needed.

## Run it

In Antigravity, invoke it explicitly:

```text
/frontend-design-audit
```

Then send a task such as:

> Audit seluruh frontend project React + Vite ini. Temukan pola AI slop, lalu langsung perbaiki masalah yang nyata. Pertahankan fitur, data flow, dan identitas produk. Audit semua route yang bisa diakses, cek desktop dan mobile, jalankan build/test, ambil screenshot, dan lakukan visual QA. Jangan berhenti di laporan; implementasikan perbaikannya.

The skill may also be selected automatically when a request matches its description.

## Optional visual screenshot script

The included script uses Playwright and is optional. First check whether Playwright is already installed. If it is not installed, prefer Antigravity's built-in browser. Only add Playwright after deciding that the dependency is acceptable for the project.

Start the Vite app in one terminal using the existing project script. In another terminal:

```bash
BASE_URL=http://127.0.0.1:5173 ROUTES=/,/login,/dashboard node .agents/skills/frontend-design-audit/scripts/visual-test.mjs
```

PowerShell:

```powershell
$env:BASE_URL = 'http://127.0.0.1:5173'
$env:ROUTES = '/,/login,/dashboard'
node .agents/skills/frontend-design-audit/scripts/visual-test.mjs
```

Screenshots and smoke-test output are written to `artifacts/frontend-visual-audit/`. The script checks HTTP status, browser console errors, failed requests, and horizontal overflow. It does not understand whether a design is aesthetically good; the agent must inspect the screenshots.

## Important behavior

- The skill directs the agent to audit first and directly implement ordinary, reversible UI fixes.
- It does not authorize destructive changes, bypassing authentication, modifying APIs/databases, or exposing secrets.
- Route discovery is project-specific. The helper script only finds likely files; the actual router is authoritative.
- Browser screenshots and a successful build do not guarantee full accessibility or usability. Use the checklist and test real interactions.
