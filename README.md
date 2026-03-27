# LankaAI

A modern AI chat interface that uses Ollama when available and can fall back to online providers (via `.env` keys), featuring a ChatGPT/Claude-like UI with code syntax highlighting, markdown support, and chat management.

## Features

- 🎨 **Modern UI** - Clean, dark theme inspired by ChatGPT and Claude
- 💬 **Multiple Chats** - Create and manage multiple conversation threads
- 🤖 **Model Selection** - Switch between your Ollama models on the fly
- 📝 **Markdown Support** - Full markdown rendering with syntax highlighting
- 💻 **Code Highlighting** - Beautiful code blocks with copy functionality
- ⚡ **Real-time Streaming** - Live response streaming from Ollama
- 🧠 **Thinking Display** - Shows AI thinking process in real-time (like DeepSeek)
- 🔍 **Web Search** - Automatic web search integration for up-to-date information
- 🌐 **MCP Server** - Model Context Protocol server for web search capabilities
- 💾 **Chat History** - Persistent chat management with sidebar navigation
- 🎯 **Local & Private** - All processing happens on your machine via Ollama

## Prerequisites

- [Node.js](https://nodejs.org/) 18+ installed
- Either:
	- [Ollama](https://ollama.ai/) installed and running (recommended), plus models pulled (e.g., `qwen2.5-coder:3b`)
	- Or an online provider API key configured in `.env.local` (DeepSeek/Gemini)

## Installation

1. Install dependencies:
```bash
npm install
```

2. Make sure Ollama is running:
```bash
ollama serve
```

Optional: Configure provider fallback (recommended if you want online fallback when Ollama is down):
- Copy `.env.example` to `.env.local` and set `DEEPSEEK_API_KEY` and/or `GEMINI_API_KEY`.

3. Start the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

## Usage

- **Start a new chat**: Click the "New Chat" button in the sidebar
- **Send a message**: Type your message and press Enter (Shift+Enter for new line)
- **Switch models**: Use the dropdown in the header to select different Ollama models
- **Web search**: Toggle the "Web" button in the header to enable/disable automatic web search
- **Manual search**: Click the search icon to manually search the web
- **Thinking display**: Watch the AI's thinking process in grey text before responses
- **Code blocks**: Code is automatically formatted with syntax highlighting and copy buttons
- **Manage chats**: Hover over chats in the sidebar to delete them

## Web Search

LankaAI automatically detects when your query needs web search and fetches relevant information:
- Queries containing: "search", "find", "latest", "current", "news", "today", "what is", "who is", "explain", etc.
- Toggle the web search button in the header to enable/disable this feature
- Results are integrated into the AI's response for accurate, up-to-date information

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Technology Stack

- **Next.js 14** - React framework with App Router
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **React Markdown** - Markdown rendering
- **React Syntax Highlighter** - Code syntax highlighting
- **Ollama API** - Local LLM inference

## Ollama Setup

Make sure Ollama is installed and running:

```bash
# Check if Ollama is running
ollama list

# Pull models if needed
ollama pull qwen2.5-coder:3b
ollama pull deepseek-r1:1.5b
```

## Customization

- **Colors**: Edit `tailwind.config.js` to customize the color scheme
- **Models**: The app auto-detects your Ollama models
- **Styling**: Modify `app/globals.css` for global styles

## Troubleshooting

**Models not showing up?**
- If using Ollama: make sure it's reachable (default `http://localhost:11434`) and check `ollama list`
- If using online fallback: add keys in `.env.local` (see `.env.example`)

**Can't connect to Ollama?**
- Ensure Ollama service is running, or configure an online fallback provider in `.env.local`
- Check if port 11434 is not blocked by firewall (if using Ollama)

**Slow responses?**
- Smaller models (1.5b-3b) are faster
- Check your system resources

## License

MIT

---

Built with ❤️ for local AI enthusiasts
