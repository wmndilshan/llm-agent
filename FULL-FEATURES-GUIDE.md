# LankaAI - Full Featured Guide

## 🎉 Complete Feature List

### ✅ Core Features
- **Modern ChatGPT-like UI** - Dark theme, smooth animations
- **Multiple Chat Management** - Create, switch, and delete chats
- **Real-time Streaming** - Live response generation
- **Thinking Display** - See AI thought process (grey text like DeepSeek)

### ✅ Advanced Features
- **PDF Upload & RAG** - Upload PDFs and query their content
- **Smart Model Routing** - Automatically selects best model:
  - `qwen2.5-coder:3b` for coding questions
  - `deepseek-r1:1.5b` for reasoning/analysis
  - Your selected model for general queries
- **Web Search Integration** - Auto-detects and searches when needed
- **Export to PDF/HTML** - Download conversations as formatted documents
- **Document Management** - Upload, view, and delete PDFs
- **Syntax Highlighting** - Beautiful code blocks with copy buttons
- **Markdown Support** - Full markdown rendering

## 📚 How to Use Each Feature

### 1. Basic Chat
```
Just type and chat normally!
```

### 2. PDF Upload & RAG (Document Q&A)

**Step 1:** Click the "PDF" button in the header

**Step 2:** Drag & drop a PDF or click to upload

**Step 3:** Select the document (it highlights in blue)

**Step 4:** Ask questions about the document:
- "Summarize this document"
- "What does section 3 say about...?"
- "Find information about X"

**How it works:**
- Document is split into chunks
- Your query searches relevant chunks using vector similarity
- Most relevant content is added to the prompt
- AI answers based on document content

### 3. Smart Model Selection

The system automatically picks the best model:

**For Code:**
```
"Write a Python function to sort an array"
"Debug this JavaScript code"
"Implement a binary search algorithm"
```
→ Uses `qwen2.5-coder:3b`

**For Reasoning:**
```
"Why does this happen?"
"Explain the difference between X and Y"
"Analyze this problem step by step"
"Compare these two approaches"
```
→ Uses `deepseek-r1:1.5b`

**Manual Override:**
Use the dropdown to force a specific model

### 4. Web Search

**Auto-triggered by keywords:**
- "Search for latest AI news"
- "Find information about..."
- "What's happening today in..."
- "Who is [person]?"
- "Explain what is..."

**Toggle:** Click the "Web" button to enable/disable

**Process:**
1. Detects search keywords
2. Searches DuckDuckGo
3. Adds top 3 results to context
4. AI responds with current information

### 5. Export Chat

**Click the download icon** in the header:
- Exports as beautifully formatted HTML
- Opens print dialog for PDF save
- Includes all messages with proper formatting
- Code blocks preserved with syntax highlighting

## 🎨 UI Components

### Header Bar
- **☰** - Toggle sidebar
- **🔍** - Manual web search
- **📄 PDF** - Toggle document panel
- **⬇** - Export chat
- **🌐 Web** - Toggle web search (blue = on)
- **Model Selector** - Choose AI model

### Sidebar (Left)
- **+ New Chat** - Start fresh conversation
- **Chat List** - All your conversations
- **Hover to Delete** - X appears on hover

### Document Panel (Right)
- **Upload Zone** - Drag & drop PDFs
- **Active Document** - Blue highlight shows which doc is being queried
- **Document List** - All uploaded PDFs
- **Click to Select/Deselect**

### Chat Area (Center)
- **Welcome Screen** - Shows features when empty
- **Messages** - User (green) and AI (blue) avatars
- **Thinking Display** - Grey italic text during generation
- **Code Blocks** - With language label and copy button

## 🚀 Example Workflows

### Workflow 1: Research Paper Analysis
1. Upload your research PDF
2. Select it (turns blue)
3. Ask: "Summarize the methodology section"
4. Ask: "What are the key findings?"
5. Export the conversation for notes

### Workflow 2: Code Development
1. Ask: "Write a React component for file upload"
2. System auto-uses qwen2.5-coder
3. Review code with syntax highlighting
4. Copy code with one click
5. Ask follow-up questions for improvements

### Workflow 3: Current Events Research
1. Toggle Web search ON
2. Ask: "Latest developments in quantum computing"
3. System searches web automatically
4. Get response with current information
5. Sources included in response

### Workflow 4: Documentation Creation
1. Have a conversation about a topic
2. Ask for detailed explanations
3. Request code examples
4. Export as PDF when done
5. Share beautifully formatted document

## 🔧 Technical Details

### RAG Implementation
- **Chunking:** Documents split into 500-char chunks
- **Embedding:** Simple character-frequency vectors (fast, local)
- **Retrieval:** Cosine similarity for top 3 chunks
- **Context:** Added to prompt automatically

### Model Routing Logic
```javascript
Detects keywords:
- code|program|function → qwen2.5-coder
- why|explain|reason|analyze → deepseek-r1
- default → selected model
```

### Web Search
- **Provider:** DuckDuckGo (no API key needed)
- **Results:** Top 3 most relevant
- **Format:** Title + snippet + URL
- **Privacy:** No tracking

### Export Format
- Clean HTML with CSS
- Professional styling
- Print-optimized
- Includes timestamp

## 📁 File Structure

```
F:\LLM\
├── app/
│   ├── api/
│   │   ├── upload-pdf/      # PDF upload handler
│   │   ├── rag-search/      # Document search
│   │   ├── export-pdf/      # Export handler
│   │   ├── search/          # Web search
│   │   └── fetch/           # Webpage fetcher
│   ├── page.tsx             # Main app
│   └── layout.tsx           # Layout wrapper
├── components/
│   ├── ChatMessage.tsx      # Message display
│   ├── ChatInput.tsx        # Input area
│   ├── Header.tsx           # Top bar
│   ├── Sidebar.tsx          # Chat list
│   ├── FileUploader.tsx     # PDF upload UI
│   ├── DocumentList.tsx     # PDF manager
│   ├── ExportButton.tsx     # Export handler
│   └── WebSearch.tsx        # Search widget
└── mcp-server/              # Optional MCP integration
```

## 🎯 Pro Tips

1. **Multi-document RAG:** Upload multiple PDFs, select one at a time
2. **Context Reset:** Deselect document to chat normally
3. **Model Switching:** Try different models for same question
4. **Export Often:** Save important conversations
5. **Web + RAG:** Use both together for comprehensive answers
6. **Code Blocks:** Always specify language for better highlighting
7. **Long Conversations:** Export and start new chat to manage context

## ⚡ Performance Tips

- **Documents:** Keep PDFs under 10MB for fast processing
- **Chunks:** 500 chars is optimal for most content
- **Models:** Smaller models (1.5b-3b) are faster
- **Web Search:** Disable if not needed (saves time)
- **Streaming:** Response appears as it generates

## 🔐 Privacy & Security

- **100% Local:** All processing on your machine
- **No Cloud:** Documents never leave your computer
- **No Tracking:** DuckDuckGo doesn't track searches
- **No Storage:** PDFs stored in browser memory only
- **Open Source:** Inspect all code

## 🎨 Customization

**Colors:** Edit `tailwind.config.js`
```javascript
'lanka-dark': '#0F172A',      // Main background
'lanka-darker': '#0A0F1E',    // Darker elements
'lanka-accent': '#3B82F6',    // Accent color
```

**Models:** Add to Ollama and restart
```bash
ollama pull llama2
ollama pull mistral
```

**Chunk Size:** Modify in `/api/upload-pdf/route.ts`
```javascript
const chunkSize = 500  // Adjust as needed
```

## 🚀 Getting Started

1. **Start Ollama:**
```bash
ollama serve
```

2. **Run LankaAI:**
```bash
cd F:\LLM
npm run dev
```

3. **Open Browser:**
```
http://localhost:3000
```

4. **Upload a PDF** (optional)

5. **Start Chatting!**

## 🎊 You Now Have:

✅ ChatGPT-level UI
✅ PDF RAG capabilities  
✅ Smart model routing
✅ Web search integration
✅ Professional PDF export
✅ Real-time streaming
✅ Thinking visualization
✅ Code highlighting
✅ Document management
✅ Full privacy & local processing

**Enjoy your fully-featured local AI assistant!** 🚀
