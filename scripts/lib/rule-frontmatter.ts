/**
 * Shared helpers for reading rule MDX files and their frontmatter.
 *
 * These utilities centralize the "walk the rules directory, read a file,
 * strip null bytes, and parse frontmatter" pattern that was previously
 * duplicated across many generate/validate/rule-structure scripts.
 */

import { readFileSync } from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { RULES_DIR } from './rule-structure'

export interface ParsedRuleFile {
  data: Record<string, unknown>
  content: string
}

/**
 * Read and parse a rule MDX file into frontmatter data and body content.
 *
 * Null bytes are stripped before parsing so malformed files do not crash
 * gray-matter.
 *
 * @param filePath - Absolute or relative path to the rule MDX file.
 * @returns Parsed frontmatter data and body content.
 */
export function parseRuleFile(filePath: string): ParsedRuleFile {
  const raw = readFileSync(filePath, 'utf-8').replace(/\0/g, '')
  const parsed = matter(raw)
  return { data: parsed.data, content: parsed.content }
}

/**
 * Type guard for a plain frontmatter object.
 *
 * @param value - Parsed frontmatter value.
 * @returns True when the value is a non-null object.
 */
export function isRuleFrontmatter<T extends object>(value: unknown): value is T {
  return typeof value === 'object' && value !== null
}

/**
 * Derive a rule's category slug from its file path relative to the rules root.
 *
 * @param filePath - Absolute or relative path to the rule MDX file.
 * @param fallback - Value returned when the category cannot be derived.
 * @returns The category directory name for the rule.
 */
export function deriveRuleCategory(filePath: string, fallback = 'general'): string {
  return path.relative(RULES_DIR, filePath).split(path.sep)[0] || fallback
}

/**
 * Derive a rule's slug from its frontmatter or file name.
 *
 * @param filePath - Absolute or relative path to the rule MDX file.
 * @param frontmatterSlug - Optional slug declared in frontmatter.
 * @returns The rule slug.
 */
export function deriveRuleSlug(filePath: string, frontmatterSlug?: unknown): string {
  if (typeof frontmatterSlug === 'string' && frontmatterSlug.length > 0) {
    return frontmatterSlug
  }
  return path.basename(filePath, '.mdx')
}
