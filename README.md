# 🔴 YT AI Studio - Autonomous YouTube Agent & Intelligence Workspace

Smart, AI-powered YouTube assistant that allows users to search YouTube, summarize video transcripts, extract detailed analytics & metadata, and download high-resolution thumbnails through an interactive dual-panel dark-mode dashboard.

## 🚀 Tech Stack
* **Backend:** Python, FastAPI, Uvicorn
* **Frontend:** Vanilla HTML5, Vanilla CSS3 (Custom Dark Mode System), JavaScript (ES6+)
* **AI/LLM:** LangChain, OpenRouter / OpenAI API (`gpt-4o-mini`)
* **YouTube Extraction:** `yt-dlp`, `youtube-transcript-api`

## ⚙️ Features
* 🧠 **Autonomous Agentic Chains:** Recursively plans and executes multi-step tool calls to search YouTube, fetch captions, and synthesize structured bulleted summaries.
* 🎬 **Embedded Workspace Player:** Automatically embeds and plays YouTube videos side-by-side with your chat conversation.
* 📜 **Transcript Extraction & Copy:** Retrieves full video captions with timestamps and one-click clipboard copying.
* 📊 **Rich Video Analytics:** Real-time visibility into video view counts, like counts, comment counts, duration, and channel metadata.
* 🖼️ **High-Res Thumbnail Gallery:** View and download video thumbnails across all native YouTube resolutions (1080p, 720p, etc.).
* 💬 **Context-Aware Memory:** Remembers the active video loaded in your workspace so you can ask follow-up questions like *"What is this video about?"* or *"Who made this?"* naturally.
* 🎨 **Refined Dark-Mode Aesthetic:** Sleek YouTube Crimson Red design theme with glassmorphic panels, responsive dual-pane layout, and micro-animations.

## 📋 Prerequisites
Make sure you have the following installed on your local machine:
* Python 3.9+
* Git

## 🛠️ Setup and Installation

Follow these steps to run YT AI Studio locally.

### 1. Clone the Repository
```bash
git clone https://github.com/harshmishra-1702/YT-AI-Studio.git
cd YT-AI-Studio
```

### 2. Configure Environment Variables (Crucial 🔒)
For security reasons, API keys are not included in this repository. You must configure your own environment key.

1. Create a file named `.env` in the root directory (this is ignored by Git).
2. Add your OpenRouter (or OpenAI) API key:
```env
OPENAI_API_KEY=your_api_key_here
```

### 3. Run the Application
It is highly recommended to run the project in an isolated Python environment.

```bash
python -m venv venv
```

* **Activate on Windows:**
```bash
venv\Scripts\activate
```

* **Activate on Mac/Linux:**
```bash
source venv/bin/activate
```

* **Install Dependencies:**
```bash
pip install -r requirements.txt
```

* **Start the Server:**
```bash
python main.py
```
*(Or start via Uvicorn: `uvicorn main:app --port 8000 --reload`)*

🌐 **Open your web browser and navigate to `http://127.0.0.1:8000` to start chatting with your YouTube AI Agent!**

---

## 🤝 Contributing
Contributions, issues, and feature requests are welcome! Feel free to check the issues page if you want to contribute.

## 📝 License
This project is open-source and available under the [MIT License](LICENSE).

---
Created with 💡 by [Harsh Mishra](https://www.linkedin.com/in/harshmishra1702/).
