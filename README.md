# User Profile Card Generator

A full-stack web application built with **Python Flask** and **HTML, CSS, and Vanilla JavaScript** that validates user profile inputs on the server and renders a clean, responsive, XSS-safe profile card preview.

## Features

- **Server-Side Validation (`POST /profile`)**: Validates `name`, `bio`, and `image_url` on the backend and returns structured JSON responses with per-field errors.
- **XSS-Safe Rendering**: Renders all user-provided text with `element.textContent` instead of HTML injection, preventing script execution.
- **Live Bio Character Counter**: Displays `0 / 200` in real time and highlights when the character count exceeds 200 (while still allowing submission so server-side validation can be tested).
- **Graceful Image Fallback**: Sets `referrerPolicy="no-referrer"` and `loading="lazy"`, and swaps in a clean inline SVG placeholder avatar with a notice if a remote `https://` image fails to load.
- **Accessible & Responsive UI**: Semantic HTML5, `aria-describedby` / `aria-invalid` / `aria-live` wiring, visible `:focus-visible` outlines, and a mobile-first CSS Grid layout down to `320px` width.
- **Zero External Frontend Dependencies**: No frameworks, no build tools, and no CDN links.

## Tech Stack

- **Backend**: Python 3.9+, Flask 3.0+
- **Frontend**: Semantic HTML5, CSS3 (CSS Variables, CSS Grid), Vanilla JavaScript (ES6+, Fetch API)

## Project Structure

```text
user-profile-card-generator/
├── app.py
├── requirements.txt
├── README.md
├── .gitignore
├── templates/
│   └── index.html
├── static/
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── app.js
└── screenshots/
    └── .gitkeep
```

## Prerequisites

- **Windows 10 / 11**
- **Python 3.9+** (verify with `python --version`)
- **Visual Studio Code** (recommended with the Microsoft Python extension)

## Setup and Run on Windows in VS Code

1. **Open the project folder in VS Code**
   - Launch VS Code and select **File > Open Folder...**, then choose `user-profile-card-generator`.
2. **Open the integrated terminal**
   - Press `Ctrl + `` ` `` (backtick) to open the terminal inside VS Code.
3. **Create a Python virtual environment**
   ```powershell
   python -m venv venv
   ```
4. **Activate the virtual environment**
   - In **PowerShell** or **Command Prompt (CMD)**:
     ```powershell
     venv\Scripts\activate
     ```
   - **Troubleshooting PowerShell script execution error**: If PowerShell shows *"running scripts is disabled on this system"*, run this once and then re-run `venv\Scripts\activate`:
     ```powershell
     Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
     ```
5. **Select the Python interpreter in VS Code**
   - Press `Ctrl + Shift + P`, type `Python: Select Interpreter`, and choose the interpreter inside `.\venv\`.
6. **Install dependencies**
   ```powershell
   pip install -r requirements.txt
   ```
7. **Start the Flask server**
   ```powershell
   python app.py
   ```
8. **Open the application**
   - Visit `http://127.0.0.1:5000` in your browser.
9. **Stop the server**
   - Press `Ctrl + C` in the VS Code terminal.

## How to Use the App

1. Fill in **Full Name** (1–100 characters), **Short Bio** (1–200 characters), and **Profile Image URL** (must begin with `https://` and include a hostname).
2. Click **Generate Profile Card** to send the form data as JSON to `POST /profile`.
3. If validation passes, the profile card appears in the preview panel using the trimmed values returned by the server.
4. If validation fails, field-level error messages appear under each invalid field and focus moves to the first invalid input.
5. Click **Reset** at any time to clear the form, errors, character counter, and preview card.

## API Documentation (`POST /profile`)

### Request Body (`application/json`)

```json
{
  "name": "Ada Lovelace",
  "bio": "Mathematician and writer, widely regarded as the first computer programmer.",
  "image_url": "https://example.com/ada.jpg"
}
```

### Success Response (`200 OK`)

```json
{
  "success": true,
  "message": "Profile created successfully.",
  "profile": {
    "name": "Ada Lovelace",
    "bio": "Mathematician and writer, widely regarded as the first computer programmer.",
    "image_url": "https://example.com/ada.jpg"
  }
}
```

### Validation Error Response (`400 Bad Request`)

```json
{
  "success": false,
  "message": "Validation failed.",
  "errors": {
    "name": "Name is required.",
    "bio": "Bio must be 200 characters or fewer.",
    "image_url": "Image URL must start with https://"
  }
}
```

### Validation Rules

| Field | Required | Type | Rules |
| :--- | :--- | :--- | :--- |
| `name` | Yes | String | Trimmed; cannot be empty; maximum `100` characters |
| `bio` | Yes | String | Trimmed; cannot be empty; maximum `200` characters |
| `image_url` | Yes | String | Trimmed; cannot be empty; must start with `https://` (case-insensitive prefix) with a hostname after `https://`; maximum `2048` characters |

Non-JSON bodies or non-object JSON payloads return HTTP `400` with:

```json
{
  "success": false,
  "message": "Request body must be valid JSON.",
  "errors": {
    "body": "Request body must be a valid JSON object."
  }
}
```

## Testing the API from Windows PowerShell

### Valid Request (`Invoke-RestMethod`)

```powershell
$body = @{
    name = "Ada Lovelace"
    bio = "Mathematician and pioneer of computing."
    image_url = "https://example.com/ada.jpg"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://127.0.0.1:5000/profile" -Method Post -ContentType "application/json" -Body $body
```

### Invalid Request (`curl.exe` showing HTTP 400)

```powershell
curl.exe -i -X POST http://127.0.0.1:5000/profile -H "Content-Type: application/json" -d "{\"name\":\"\",\"bio\":\"Hello\",\"image_url\":\"http://example.com/photo.jpg\"}"
```

### Malformed JSON Request (`curl.exe` showing HTTP 400 JSON)

```powershell
curl.exe -i -X POST http://127.0.0.1:5000/profile -H "Content-Type: application/json" -d "not-valid-json"
```

## Security Notes (XSS Prevention)

- The backend intentionally does **not** HTML-escape user input (it only trims whitespace) so data stays clean and uncorrupted.
- In `static/js/app.js`, every DOM element for user-provided text is created with `document.createElement(...)` and populated exclusively using `element.textContent`. `innerHTML` is never used anywhere in the codebase.
- **Test inputs to verify safety**:
  - Name: `<script>alert(1)</script>`
  - Bio: `<b>bold</b> <img src=x onerror=alert(1)>`
  - Both values must render literally as plain text inside the profile card with no script execution or HTML formatting.

## Screenshots

Save screenshots inside the `screenshots/` folder using the recommended filenames below:

- `01-empty-form.png` — Initial page load with empty form and preview placeholder
- `02-validation-errors.png` — HTTP 400 validation errors displayed beneath fields
- `03-profile-card.png` — Generated profile card on desktop
- `04-mobile-view.png` — Responsive layout at `320px`–`375px` width
- `05-xss-safe-text.png` — HTML/script payloads safely displayed as literal text

**How to capture on Windows**:
- Press `Win + Shift + S` to capture a region using the Windows Snipping Tool and save it into `screenshots/`.
- For mobile view, open browser DevTools (`F12`), toggle the Device Toolbar (`Ctrl + Shift + M`), select a mobile width (e.g., `320px` or `375px`), and take a screenshot.

Once saved, the images will render below:

![Empty form](screenshots/01-empty-form.png)
![Validation errors](screenshots/02-validation-errors.png)
![Profile card](screenshots/03-profile-card.png)
![Mobile view](screenshots/04-mobile-view.png)
![XSS safe text](screenshots/05-xss-safe-text.png)

## Troubleshooting

- **Port 5000 is already in use**: Stop any existing Python/Flask process using port 5000 (`netstat -ano | findstr :5000`, then close that terminal or stop the PID) before running `python app.py`.
- **`ModuleNotFoundError: No module named 'flask'`**: Ensure your virtual environment is activated (`venv\Scripts\activate`) and run `pip install -r requirements.txt`.
- **Virtual environment not activated**: Confirm `(venv)` appears at the start of your terminal prompt. If not, run `venv\Scripts\activate`.
- **Profile image does not load**: Verify the URL uses `https://`, points directly to an image file, and is publicly reachable. Broken or blocked URLs automatically fall back to the placeholder silhouette avatar.
- **`python` is not recognized**: Reinstall Python from [python.org](https://www.python.org/downloads/) and check **"Add python.exe to PATH"** during installation, or restart VS Code after installing.

## Possible Future Improvements

- Persist generated profiles in SQLite or JSON storage with shareable profile URLs.
- Support optional social links (GitHub, LinkedIn, website) with URL validation.
- Allow users to choose a card theme or export the generated card as a PNG image.
