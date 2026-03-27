import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'
import * as cheerio from 'cheerio'

interface SearchResult {
  title: string
  url: string
  snippet: string
  content?: string
}

// Fetch and extract main content from a URL
async function fetchPageContent(url: string): Promise<string> {
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
      timeout: 8000,
      maxRedirects: 5,
    })

    const $ = cheerio.load(response.data)
    
    // Remove scripts, styles, and navigation
    $('script, style, nav, header, footer, iframe, noscript').remove()
    
    // Try to find main content
    const mainContent = 
      $('article').first().text() ||
      $('main').first().text() ||
      $('.content').first().text() ||
      $('.article-body').first().text() ||
      $('body').text()
    
    // Clean and limit content
    return mainContent
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 2000) // Limit to 2000 chars
  } catch (error) {
    return ''
  }
}

export async function POST(request: NextRequest) {
  try {
    const { query, numResults = 5 } = await request.json()

    if (!query) {
      return NextResponse.json({ error: 'Query is required' }, { status: 400 })
    }

    // Use DuckDuckGo HTML search
    const response = await axios.get('https://html.duckduckgo.com/html/', {
      params: { q: query },
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
      timeout: 15000,
    })

    const $ = cheerio.load(response.data)
    const results: SearchResult[] = []

    // Extract search results
    $('.result').each((i, element) => {
      if (i >= numResults) return false

      const $element = $(element)
      const title = $element.find('.result__title').text().trim()
      let url = $element.find('.result__url').attr('href') || ''
      const snippet = $element.find('.result__snippet').text().trim()

      // Clean DuckDuckGo redirect URL
      if (url.includes('duckduckgo.com')) {
        const match = url.match(/uddg=([^&]+)/)
        if (match) {
          url = decodeURIComponent(match[1])
        }
      }

      if (title && url && snippet) {
        results.push({ title, url, snippet })
      }
    })

    // Fetch detailed content from top 2 results in parallel
    const contentPromises = results.slice(0, 2).map(async (result) => {
      const content = await fetchPageContent(result.url)
      return { ...result, content }
    })

    const enhancedResults = await Promise.all(contentPromises)
    
    // Combine with remaining results
    const finalResults = [
      ...enhancedResults,
      ...results.slice(2)
    ]

    return NextResponse.json({ 
      results: finalResults,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Search error:', error)
    return NextResponse.json(
      { error: 'Failed to perform search' },
      { status: 500 }
    )
  }
}
