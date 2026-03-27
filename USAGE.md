# Using LankaAI with MCP Server

## Quick Start Guide

Your LankaAI is now fully functional with web search capabilities! Here's how to use it:

## 1. Web Search in the Chat UI

The easiest way - **it's already working!**

### Automatic Web Search
Just ask questions naturally:
- "What's the latest news about AI?"
- "Search for Python tutorials"
- "Find information about quantum computing"
- "Who is the current president of USA?"
- "Explain what is happening in tech today"

The system automatically:
1. Detects search keywords
2. Searches the web via DuckDuckGo
3. Provides context to the AI
4. AI responds with up-to-date information

### Toggle Web Search
- Click the **"Web"** button in the header to enable/disable
- Blue = enabled, Grey = disabled
- When enabled, queries are automatically enhanced with web results

### Manual Search
- Click the 🔍 icon in the header
- Type your search query
- View results in a dropdown
- Click links to open in new tab

## 2. Using the MCP Server (Advanced)

### With Claude Desktop

Add to `claude_desktop_config.json`:
```json
{
  "mcpServers": {
    "lankaai-websearch": {
      "command": "node",
      "args": ["F:\\LLM\\mcp-server\\dist\\index.js"]
    }
  }
}
```

### With Other MCP Clients

The server exposes two tools:

**web_search**
```json
{
  "name": "web_search",
  "arguments": {
    "query": "your search query",
    "num_results": 5
  }
}
```

**fetch_webpage**
```json
{
  "name": "fetch_webpage",
  "arguments": {
    "url": "https://example.com"
  }
}
```

## 3. API Endpoints

You can also use the web search programmatically:

### Search Endpoint
```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -d '{"query": "AI news", "numResults": 5}'
```

### Fetch Webpage Endpoint
```bash
curl -X POST http://localhost:3000/api/fetch \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com"}'
```

## Example Queries to Try

1. **News & Current Events**
   - "What's happening in AI today?"
   - "Latest tech news"
   - "Current events in space exploration"

2. **Research & Learning**
   - "Explain quantum computing"
   - "How to learn React"
   - "Best practices for Python"

3. **Factual Information**
   - "Who invented the telephone?"
   - "When was JavaScript created?"
   - "What is the capital of France?"

4. **Comparisons**
   - "Compare React vs Vue"
   - "Python vs JavaScript performance"
   - "Best AI models 2024"

## Tips for Best Results

✅ **Do:**
- Use natural language
- Be specific with your questions
- Ask about current/latest information
- Use search keywords like "find", "search", "latest"

❌ **Don't:**
- Need to format queries specially
- Worry about exact syntax
- Disable web search for factual questions

## Troubleshooting

**Web search not working?**
1. Check the "Web" button is enabled (blue)
2. Make sure you're using search keywords
3. Check browser console for errors

**MCP server not starting?**
```bash
cd F:\LLM\mcp-server
npm run build
npm start
```

**Ollama not responding?**
```bash
ollama serve
ollama list  # Check models are loaded
```

## What's Happening Behind the Scenes

1. You type: "What's the latest AI news?"
2. System detects: "latest" keyword → triggers web search
3. Thinking: "Searching the web..." (grey text)
4. Searches DuckDuckGo for top 3 results
5. Adds results to Ollama prompt
6. AI generates response with current information
7. You get accurate, up-to-date answer!

## Architecture

```
User Input
    ↓
Query Analysis (detect keywords)
    ↓
Web Search API (/api/search) → DuckDuckGo
    ↓
Results → Add to Prompt Context
    ↓
Ollama Generate (with context)
    ↓
Stream Response → User
```

Enjoy your fully-featured local AI assistant with web search! 🚀
