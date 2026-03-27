import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'
import * as cheerio from 'cheerio'

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json()

    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 })
    }

    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      timeout: 15000,
    })

    const $ = cheerio.load(response.data)

    // Remove unwanted elements
    $('script, style, nav, footer, header, iframe, noscript, aside').remove()

    // Try to find main content
    let content = ''
    const contentSelectors = [
      'article',
      'main',
      '[role="main"]',
      '.content',
      '#content',
      '.post',
      '.article',
      '.entry-content',
    ]

    for (const selector of contentSelectors) {
      const element = $(selector).first()
      if (element.length > 0) {
        content = element.text()
        break
      }
    }

    if (!content) {
      content = $('body').text()
    }

    // Clean up whitespace
    content = content
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 8000) // Limit to 8000 chars

    return NextResponse.json({ content, url })
  } catch (error) {
    console.error('Fetch error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch webpage content' },
      { status: 500 }
    )
  }
}
