/**
 * Shared helpers for resolving related-rule links across the rule corpus.
 *
 * Used by the inline-link reporting and backfill scripts to build a slug
 * index and translate a rule's `relatedRules` frontmatter into internal
 * link targets.
 */

import path from 'node:path'
import { deriveRuleCategory, parseRuleFile } from './rule-frontmatter'

export interface RuleIndexEntry {
  title: string
  category: string
  slug: string
}

interface RelatedRulesFrontmatter {
  relatedRules?: Array<{ slug?: string; reason?: string }>
}

/**
 * Build an index of rule entries keyed by slug.
 *
 * A slug can map to multiple entries when the same slug exists in more than
 * one category, so entries are grouped in arrays.
 *
 * @param files - Absolute paths to rule MDX files.
 * @returns Map of rule slug to matching rule entries.
 */
export function buildRuleIndex(files: string[]): Map<string, RuleIndexEntry[]> {
  const bySlug = new Map<string, RuleIndexEntry[]>()

  for (const filePath of files) {
    const { data } = parseRuleFile(filePath)
    const slug = String(data.slug ?? path.basename(filePath, '.mdx'))
    const title = String(data.title ?? slug)
    const category = deriveRuleCategory(filePath)

    const entries = bySlug.get(slug) ?? []
    entries.push({ title, category, slug })
    bySlug.set(slug, entries)
  }

  return bySlug
}

/**
 * Resolve a rule's `relatedRules` frontmatter into internal link targets.
 *
 * Prefers a related rule in the same category, falling back to the first
 * matching entry.
 *
 * @param filePath - Absolute path to the current rule MDX file.
 * @param frontmatter - Parsed frontmatter containing `relatedRules`.
 * @param ruleIndex - Slug index produced by {@link buildRuleIndex}.
 * @returns Internal link targets for the rule's related rules.
 */
export function buildInternalTargets(
  filePath: string,
  frontmatter: RelatedRulesFrontmatter,
  ruleIndex: Map<string, RuleIndexEntry[]>
): Array<{ title?: string; href?: string }> {
  const category = deriveRuleCategory(filePath)

  return (frontmatter.relatedRules ?? []).flatMap(rule => {
    if (!rule.slug) {
      return []
    }

    const matches = ruleIndex.get(rule.slug) ?? []
    const match = matches.find(entry => entry.category === category) ?? matches[0]
    if (!match) {
      return []
    }

    return [{ title: match.title, href: `/en/rules/${match.category}/${match.slug}` }]
  })
}
