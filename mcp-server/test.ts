import { spawn } from 'child_process';
import * as readline from 'readline';

// Test the MCP server
async function testMCPServer() {
  console.log('Testing LankaAI Web Search MCP Server...\n');

  const server = spawn('npm', ['run', 'dev'], {
    cwd: process.cwd(),
    stdio: ['pipe', 'pipe', 'inherit'],
  });

  const rl = readline.createInterface({
    input: server.stdout,
    crlfDelay: Infinity,
  });

  // Test 1: List tools
  console.log('Test 1: Listing available tools...');
  const listToolsRequest = {
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/list',
  };
  server.stdin.write(JSON.stringify(listToolsRequest) + '\n');

  // Wait for response
  await new Promise((resolve) => setTimeout(resolve, 1000));

  // Test 2: Web search
  console.log('\nTest 2: Performing web search for "AI news"...');
  const searchRequest = {
    jsonrpc: '2.0',
    id: 2,
    method: 'tools/call',
    params: {
      name: 'web_search',
      arguments: {
        query: 'latest AI developments',
        num_results: 3,
      },
    },
  };
  server.stdin.write(JSON.stringify(searchRequest) + '\n');

  // Wait for response
  await new Promise((resolve) => setTimeout(resolve, 3000));

  rl.on('line', (line) => {
    try {
      const response = JSON.parse(line);
      console.log('Response:', JSON.stringify(response, null, 2));
    } catch (e) {
      console.log('Output:', line);
    }
  });

  // Close after 5 seconds
  setTimeout(() => {
    server.kill();
    console.log('\nTest completed!');
    process.exit(0);
  }, 5000);
}

testMCPServer().catch(console.error);
