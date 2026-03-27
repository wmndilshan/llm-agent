# LankaAI Web Search MCP Server

Model Context Protocol (MCP) server that provides web search capabilities to LankaAI.

## Features

- **Web Search**: Search the web using DuckDuckGo
- **Web Scraping**: Fetch and extract content from any webpage
- **MCP Compatible**: Works with any MCP-compatible client

## Installation

```bash
cd mcp-server
npm install
```

## Build

```bash
npm run build
```

## Run

```bash
npm start
```

## Development

```bash
npm run dev
```

## Available Tools

### 1. web_search

Search the web using DuckDuckGo.

**Parameters:**
- `query` (string, required): The search query
- `num_results` (number, optional): Number of results to return (default: 5, max: 10)

**Example:**
```json
{
  "query": "latest AI developments",
  "num_results": 5
}
```

### 2. fetch_webpage

Fetch and extract text content from a webpage.

**Parameters:**
- `url` (string, required): The URL of the webpage to fetch

**Example:**
```json
{
  "url": "https://example.com/article"
}
```

## Usage with Claude Desktop

Add to your Claude Desktop config (`claude_desktop_config.json`):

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

## Integration with LankaAI

The main LankaAI app has built-in web search API routes at:
- `/api/search` - Web search endpoint
- `/api/fetch` - Webpage content fetching endpoint

These are used by the WebSearch component in the UI.

## License

MIT
