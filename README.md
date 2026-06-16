# BigQuery Release Notes Tracker & Social Composer

A modern, responsive web application that fetches the latest official Google Cloud BigQuery release notes, parses them into atomic updates, and offers an interactive dashboard to filter, search, and instantly compose character-safe drafts to share on X (Twitter).

---

## 🌟 Features

*   **Granular Release Extraction**: Parses Google's daily lumped Atom RSS feed block into individual feature, change, announcement, or bug cards.
*   **Intuitive UI Filter & Search**: Instantly filters updates by category (Features, Issues, Changes, Announcements, Breaking Changes) and searches via a responsive search bar.
*   **Responsive Glassmorphism Design**: Premium dark mode UI featuring glowing accent states, color-coded status badges, and layout skeleton loaders.
*   **X (Twitter) Draft Composer**:
    *   Generates length-safe pre-formatted tweet drafts containing relevant emojis and links.
    *   Features an SVG circular progress indicator that maps out the 280-character limit.
    *   Highlights overflow states and links directly to X's Web Intent page.

---

## 🛠️ Tech Stack

*   **Backend**: Python 3.10+, Flask
*   **Parser**: BeautifulSoup4, XML ElementTree
*   **Frontend**: Vanilla HTML5, CSS3, ES6 JavaScript
*   **Icons & Fonts**: FontAwesome 6, Google Fonts (Outfit & Inter)

---

## 📂 Project Structure

```text
├── app.py                 # Flask server and XML/HTML parsing logic
├── templates/
│   └── index.html         # Main dashboard container and skeleton templates
├── static/
│   ├── css/
│   │   └── style.css      # Custom HSL variables, glassmorphism, and animations
│   └── js/
│   │   └── app.js         # State machine, filters, composer, and Twitter intent
└── .gitignore             # Standard Python and IDE ignores
```

---

## 🚀 Getting Started

### Prerequisites
*   Python 3.10 or higher installed on your system.

### 1. Clone & Navigate
Initialize or clone the repository and navigate into the project directory:
```bash
cd D:/travail/Sesame/ia/agy-cli-projects
```

### 2. Setup Virtual Environment (Optional but Recommended)
```bash
python -m venv venv
# On Windows (Command Prompt)
venv\Scripts\activate
# On Windows (PowerShell)
.\venv\Scripts\Activate.ps1
# On macOS/Linux
source venv/bin/activate
```

### 3. Install Dependencies
```bash
pip install flask requests beautifulsoup4
```

### 4. Run the Application
Start the Flask development server:
```bash
python app.py
```

### 5. Access in Browser
Open your browser and navigate to:
**[http://127.0.0.1:5000](http://127.0.0.1:5000)**

---

## 📝 Parsing Mechanism

Google Cloud's feed packages a full day's release log within a single Atom `<entry>` inside a CDATA HTML payload. 
The backend parses this XML file and recursively splits the internal HTML block using the `<h3>` headers as logical separator boundaries:

```python
# app.py snippet
for child in soup.contents:
    if hasattr(child, 'name') and child.name == 'h3':
        # Split and record new update type (Feature, Issue, etc.)
```
This converts complex nested release logs into isolated, manageable update elements displayed individually in the client-side feed.
