import { NextRequest, NextResponse } from 'next/server'

// Simple vector similarity using cosine similarity
function cosineSimilarity(a: number[], b: number[]): number {
  const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0)
  const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0))
  const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0))
  return dotProduct / (magnitudeA * magnitudeB)
}

// Simple embedding using character frequency (for demo, in production use proper embeddings)
function simpleEmbedding(text: string): number[] {
  const words = text.toLowerCase().split(/\s+/)
  const vector = new Array(100).fill(0)
  
  words.forEach((word, idx) => {
    const hash = word.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
    vector[hash % 100] += 1
  })
  
  return vector
}

export async function POST(request: NextRequest) {
  try {
    const { query, chunks } = await request.json()

    if (!query || !chunks || !Array.isArray(chunks)) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    // Create embeddings for query
    const queryEmbedding = simpleEmbedding(query)

    // Find most similar chunks
    const similarities = chunks.map((chunk: string, index: number) => ({
      chunk,
      index,
      similarity: cosineSimilarity(queryEmbedding, simpleEmbedding(chunk)),
    }))

    // Sort by similarity and get top 3
    const topChunks = similarities
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 3)
      .map(item => item.chunk)

    return NextResponse.json({
      success: true,
      relevantContext: topChunks.join('\n\n'),
      chunks: topChunks,
    })
  } catch (error) {
    console.error('RAG search error:', error)
    return NextResponse.json(
      { error: 'Failed to search documents' },
      { status: 500 }
    )
  }
}
