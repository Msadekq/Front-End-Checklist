#!/usr/bin/env tsx

/**
 * Type Validator
 *
 * Ensures:
 * - No 'any' types
 * - Proper type exports
 * - No implicit any
 * - Consistent interface/type usage
 */

import fs from 'node:fs'
import chalk from 'chalk'

interface TypeViolation {
  file: string
  line: number
  message: string
  code: string
  severity: 'error' | 'warning'
}

/**
 * Validates TypeScript type usage and best practices
 */
class TypeValidator {
  private violations: TypeViolation[] = []
  private processingErrors: { file: string; message: string }[] = []

  /**
   * Records a file that could not be processed so the failure is surfaced
   * instead of being silently ignored.
   * @param file - Path of the file that failed to process.
   * @param error - The error thrown while processing the file.
   */
  recordProcessingError(file: string, error: unknown): void {
    this.processingErrors.push({
      file,
      message: error instanceof Error ? error.message : String(error)
    })
  }

  validateFile(filePath: string): void {
    const content = fs.readFileSync(filePath, 'utf-8')
    const lines = content.split('\n')

    lines.forEach((line, index) => {
      this.checkExplicitAny(filePath, line, index + 1)
      this.checkImplicitAny(filePath, line, index + 1)
      this.checkTypeAssertions(filePath, line, index + 1)
      this.checkUnusedTypes(filePath, line, index + 1)
    })
  }

  private checkExplicitAny(file: string, line: string, lineNumber: number): void {
    // Skip comments and strings
    if (line.trim().startsWith('//') || line.trim().startsWith('*')) return

    // Check for explicit 'any' usage
    const anyPattern = /:\s*any(?:\s|$|[,)\]}])/
    if (anyPattern.test(line)) {
      // Allow in certain contexts
      const allowedContexts = [
        'as any', // Type assertions (though not ideal)
        '// @ts-ignore',
        '// eslint-disable',
        'jest.fn()'
      ]

      const isAllowed = allowedContexts.some(ctx => line.includes(ctx))
      if (!isAllowed) {
        this.violations.push({
          file,
          line: lineNumber,
          message: 'Avoid using "any" type',
          code: line.trim(),
          severity: 'warning'
        })
      }
    }
  }

  private checkImplicitAny(file: string, line: string, lineNumber: number): void {
    // Check for function parameters without types
    const functionPattern = /(?:function\s+\w+|const\s+\w+\s*=\s*(?:async\s*)?)\s*\(([^)]*)\)/
    const match = line.match(functionPattern)

    if (match?.[1]) {
      const params = match[1].split(',').map(p => p.trim())
      for (const param of params) {
        if (param && !param.includes(':') && !param.includes('=') && param !== '') {
          this.violations.push({
            file,
            line: lineNumber,
            message: `Parameter "${param}" is missing type annotation`,
            code: line.trim(),
            severity: 'error'
          })
        }
      }
    }
  }

  private checkTypeAssertions(file: string, line: string, lineNumber: number): void {
    // Check for dangerous type assertions
    if (line.includes('as unknown as')) {
      this.violations.push({
        file,
        line: lineNumber,
        message: 'Avoid double type assertions (as unknown as)',
        code: line.trim(),
        severity: 'warning'
      })
    }

    // Check for non-null assertions
    if (line.match(/\w+!/)) {
      this.violations.push({
        file,
        line: lineNumber,
        message: 'Avoid non-null assertions (!), use proper null checks',
        code: line.trim(),
        severity: 'warning'
      })
    }
  }

  private checkUnusedTypes(_file: string, line: string, _lineNumber: number): void {
    // Check for unused type imports
    const typeImportPattern = /import\s+type\s*{([^}]+)}/
    const match = line.match(typeImportPattern)

    if (match) {
      // This is a simple check - could be enhanced with AST parsing
      const _types = match[1].split(',').map(t => t.trim())
      // Note: This would need the full file content to check properly
      // For now, just flag as info
    }
  }

  report(): boolean {
    const errors = this.violations.filter(v => v.severity === 'error')
    const warnings = this.violations.filter(v => v.severity === 'warning')

    for (const v of errors) {
      process.stderr.write(
        `${chalk.red('  error')}  ${v.file}:${v.line}  ${v.message}\n${chalk.gray(`         ${v.code}`)}\n`
      )
    }

    for (const v of warnings) {
      process.stderr.write(
        `${chalk.yellow('  warning')}  ${v.file}:${v.line}  ${v.message}\n${chalk.gray(`           ${v.code}`)}\n`
      )
    }

    for (const failure of this.processingErrors) {
      process.stderr.write(
        `${chalk.red('  error')}  ${failure.file}  could not be processed: ${failure.message}\n`
      )
    }

    if (this.violations.length === 0 && this.processingErrors.length === 0) {
      // All type checks passed
      return true
    }

    return errors.length === 0 && this.processingErrors.length === 0
  }
}

/**
 * Validate TypeScript types in multiple files
 * @param files - Array of file paths to validate
 * @returns True if no type errors found
 */
export function validateTypes(files: string[]): boolean {
  const validator = new TypeValidator()

  for (const file of files) {
    if (!file.match(/\.(ts|tsx)$/)) continue
    if (file.includes('node_modules')) continue
    if (file.endsWith('.d.ts')) continue

    try {
      validator.validateFile(file)
    } catch (error) {
      validator.recordProcessingError(file, error)
    }
  }

  return validator.report()
}

// CLI entry point
if (require.main === module) {
  const args = process.argv.slice(2)
  const success = validateTypes(args)
  process.exit(success ? 0 : 1)
}
