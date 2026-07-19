import {
  calculateSimilarity,
  findSimilarCategories,
  findSimilarRules,
  levenshteinDistance
} from '../../src/utils/fuzzy-match'

describe('fuzzy-match', () => {
  describe('levenshteinDistance', () => {
    it('returns 0 for identical strings', () => {
      expect(levenshteinDistance('', '')).toBe(0)
      expect(levenshteinDistance('kitten', 'kitten')).toBe(0)
    })

    it('equals the length of the other string when one is empty', () => {
      expect(levenshteinDistance('', 'abc')).toBe(3)
      expect(levenshteinDistance('abc', '')).toBe(3)
    })

    it('counts single-edit substitutions, insertions, and deletions', () => {
      expect(levenshteinDistance('cat', 'bat')).toBe(1) // substitution
      expect(levenshteinDistance('cat', 'cats')).toBe(1) // insertion
      expect(levenshteinDistance('cats', 'cat')).toBe(1) // deletion
    })

    it('computes the classic kitten/sitting distance', () => {
      expect(levenshteinDistance('kitten', 'sitting')).toBe(3)
    })

    it('is symmetric', () => {
      expect(levenshteinDistance('flaw', 'lawn')).toBe(levenshteinDistance('lawn', 'flaw'))
    })
  })

  describe('calculateSimilarity', () => {
    it('returns 1 for two empty strings', () => {
      expect(calculateSimilarity('', '')).toBe(1)
    })

    it('returns 1 for identical strings ignoring case', () => {
      expect(calculateSimilarity('HTTPS', 'https')).toBe(1)
    })

    it('returns 0 when strings share no characters', () => {
      expect(calculateSimilarity('abc', 'xyz')).toBe(0)
    })

    it('returns a fractional score for partial matches', () => {
      // "cat" vs "car": 1 edit over max length 3 -> 1 - 1/3
      expect(calculateSimilarity('cat', 'car')).toBeCloseTo(1 - 1 / 3, 5)
    })

    it('is case-insensitive but uses raw lengths for the denominator', () => {
      expect(calculateSimilarity('Hello', 'hello')).toBe(1)
    })
  })

  describe('findSimilarRules', () => {
    const rules = [
      { slug: 'alt-text', title: 'Provide alt text for images' },
      { slug: 'lang-attribute', title: 'Set the page lang attribute' },
      { slug: 'viewport', title: 'Set the responsive viewport meta tag' }
    ]

    it('finds a close slug typo', () => {
      const results = findSimilarRules('alt-txt', rules)
      expect(results[0].slug).toBe('alt-text')
      expect(results[0].title).toBe('Provide alt text for images')
    })

    it('rounds similarity to two decimal places', () => {
      const results = findSimilarRules('viewprt', rules)
      const match = results.find(r => r.slug === 'viewport')
      expect(match).toBeDefined()
      if (match) {
        expect(match.similarity).toBe(Math.round(match.similarity * 100) / 100)
      }
    })

    it('sorts by descending similarity', () => {
      const results = findSimilarRules('lang', rules)
      for (let i = 1; i < results.length; i++) {
        expect(results[i - 1].similarity).toBeGreaterThanOrEqual(results[i].similarity)
      }
    })

    it('respects maxResults', () => {
      const many = Array.from({ length: 10 }, (_, i) => ({
        slug: `rule-${i}`,
        title: `Rule number ${i}`
      }))
      const results = findSimilarRules('rule-1', many, { maxResults: 2 })
      expect(results.length).toBeLessThanOrEqual(2)
    })

    it('matches on title words when the slug is dissimilar', () => {
      const results = findSimilarRules('responsive', rules, {
        maxDistance: 0,
        minSimilarity: 0.6
      })
      expect(results.some(r => r.slug === 'viewport')).toBe(true)
    })

    it('returns nothing for an unrelated query with strict thresholds', () => {
      const results = findSimilarRules('zzzzzzzz', rules, {
        maxDistance: 1,
        minSimilarity: 0.9
      })
      expect(results).toEqual([])
    })
  })

  describe('findSimilarCategories', () => {
    const categories = ['html', 'css', 'javascript', 'accessibility', 'performance']

    it('suggests the intended category for a typo', () => {
      expect(findSimilarCategories('html', categories)).toContain('html')
      expect(findSimilarCategories('accesibility', categories)).toContain('accessibility')
    })

    it('returns an empty array when nothing clears the threshold', () => {
      expect(findSimilarCategories('zzzzzzzzzz', categories)).toEqual([])
    })

    it('respects the maxResults limit', () => {
      const results = findSimilarCategories('a', categories, 2)
      expect(results.length).toBeLessThanOrEqual(2)
    })

    it('orders results by descending similarity', () => {
      const results = findSimilarCategories('javascrpt', categories)
      expect(results[0]).toBe('javascript')
    })

    it('sorts multiple qualifying candidates by closeness to the query', () => {
      // "colr" is closer to "color" than to "colorize", both clear the 0.4 threshold.
      const results = findSimilarCategories('colr', ['color', 'colorize'])
      expect(results).toEqual(['color', 'colorize'])
    })
  })
})
