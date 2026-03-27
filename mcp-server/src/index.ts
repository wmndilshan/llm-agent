#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import axios from 'axios';
import * as cheerio from 'cheerio';

interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

// Simple web search using DuckDuckGo HTML
async function webSearch(query: string, numResults: number = 5): Promise<SearchResult[]> {
  try {
    const response = await axios.get('https://html.duckduckgo.com/html/', {
      params: { q: query },
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });

    const $ = cheerio.load(response.data);
    const results: SearchResult[] = [];

    $('.result').each((i, element) => {
      if (i >= numResults) return false;
      
      const $element = $(element);
      const title = $element.find('.result__title').text().trim();
      const url = $element.find('.result__url').attr('href') || '';
      const snippet = $element.find('.result__snippet').text().trim();

      if (title && url) {
        results.push({ title, url, snippet });
      }
    });

    return results;
  } catch (error) {
    console.error('Search error:', error);
    return [];
  }
}

// Fetch and extract text content from a webpage
async function fetchWebContent(url: string): Promise<string> {
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      timeout: 10000,
    });

    const $ = cheerio.load(response.data);
    
    // Remove script, style, and other non-content elements
    $('script, style, nav, footer, header, iframe, noscript').remove();
    
    // Extract main content
    const mainContent = $('article, main, .content, #content, .post, .article')
      .first()
      .text() || $('body').text();
    
    // Clean up whitespace
    return mainContent
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 5000); // Limit to 5000 chars
  } catch (error) {
    throw new Error(`Failed to fetch content from ${url}: ${error}`);
  }
}

const server = new Server(
  {
    name: 'lankaai-websearch',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Define available tools
const tools: Tool[] = [
  {
    name: 'web_search',
    description: 'Search the web using DuckDuckGo and return relevant results',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'The search query',
        },
        num_results: {
          type: 'number',
          description: 'Number of results to return (default: 5, max: 10)',
          default: 5,
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'fetch_webpage',
    description: 'Fetch and extract text content from a webpage',
    inputSchema: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          description: 'The URL of the webpage to fetch',
        },
      },
      required: ['url'],
    },
  },
];

// Handle tool listing
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

// Handle tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (name === 'web_search') {
      const query = String(args?.query || '');
      const numResults = Math.min(Number(args?.num_results || 5), 10);
      
      const results = await webSearch(query, numResults);
      
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(results, null, 2),
          },
        ],
      };
    } else if (name === 'fetch_webpage') {
      const url = String(args?.url || '');
      
      if (!url) {
        throw new Error('URL is required');
      }
      
      const content = await fetchWebContent(url);
      
      return {
        content: [
          {
            type: 'text',
            text: content,
          },
        ],
      };
    } else {
      throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${errorMessage}`,
        },
      ],
      isError: true,
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('LankaAI Web Search MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});
