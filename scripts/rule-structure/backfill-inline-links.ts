/**
 * Deprecated write path for sparse inline-link backfills.
 *
 * Usage:
 *   pnpm tsx scripts/rule-structure/backfill-inline-links.ts --category=performance
 */

import path from 'node:path'
import { getFlagValue } from '../lib/cli-args'
import { isRuleFrontmatter, parseRuleFile } from '../lib/rule-frontmatter'
import {
  analyzeRuleInlineLinks,
  buildExternalLinkCandidates,
  buildInternalLinkCandidates
} from '../lib/rule-inline-links'
import { buildInternalTargets, buildRuleIndex } from '../lib/rule-related-links'
import { collectRuleFiles, readRuleFile } from '../lib/rule-structure'
import { EVIDENCE_POLICY_PATH, loadEvidencePolicy } from '../validate/evidence-policy'
import { INLINE_LINK_POLICY_PATH, loadInlineLinkPolicy } from '../validate/inline-link-policy'

interface RuleFrontmatter {
  slug?: string
  title?: string
  relatedRules?: Array<{ slug?: string; reason?: string }>
  resources?: Array<{ name?: string; title?: string; url?: string; type?: string }>
  sources?: Array<{ title?: string; url?: string; authority?: string }>
  tools?: Array<string | { name?: string; url?: string | null }>
}

async function main() {
  const args = process.argv.slice(2)
  const write = args.includes('--write')
  const explicitFiles = args.filter(arg => arg.endsWith('.mdx'))
  const category = getFlagValue(args, '--category')

  if (write) {
    console.error(
      'Write mode has been disabled. Use `pnpm report:rule-links` for suggestions and edit prose manually.'
    )
    process.exit(1)
  }

  const files = collectRuleFiles(explicitFiles).filter(filePath => {
    if (!category) return true
    return filePath.replace(/\\/g, '/').includes(`/rules/en/${category}/`)
  })

  const evidencePolicy = loadEvidencePolicy(path.join(process.cwd(), EVIDENCE_POLICY_PATH))
  const inlineLinkPolicy = loadInlineLinkPolicy(path.join(process.cwd(), INLINE_LINK_POLICY_PATH))
  const ruleIndex = buildRuleIndex(files)

  let changed = 0

  for (const filePath of files) {
    const parsed = parseRuleFile(filePath)
    const frontmatter = isRuleFrontmatter<RuleFrontmatter>(parsed.data) ? parsed.data : {}
    const { body } = readRuleFile(filePath)
    const analysis = analyzeRuleInlineLinks(body, {
      allowedPrimaryDomains: evidencePolicy.primaryDomains,
      knownResourceUrls: (frontmatter.resources ?? [])
        .map(resource => resource.url)
        .filter((value): value is string => Boolean(value)),
      knownSourceUrls: (frontmatter.sources ?? [])
        .map(source => source.url)
        .filter((value): value is string => Boolean(value)),
      policy: inlineLinkPolicy
    })

    if (analysis.classification !== 'too_sparse') {
      continue
    }

    const externalCandidates = buildExternalLinkCandidates({
      analysis,
      allowedPrimaryDomains: evidencePolicy.primaryDomains,
      policy: inlineLinkPolicy,
      resources: frontmatter.resources,
      sources: frontmatter.sources,
      tools: frontmatter.tools
    })
    const internalCandidates = buildInternalLinkCandidates({
      analysis,
      relatedRules: buildInternalTargets(filePath, frontmatter, ruleIndex)
    })

    if (externalCandidates.length === 0 && internalCandidates.length === 0) {
      continue
    }

    changed += 1
    console.log(path.relative(process.cwd(), filePath))
  }

  console.log(`\nWould review ${changed} sparse rule files.`)
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
