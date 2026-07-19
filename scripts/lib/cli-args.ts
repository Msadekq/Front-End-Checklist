/**
 * Shared command-line argument helpers for rule tooling scripts.
 */

/**
 * Read a single value for a CLI flag, supporting both `--flag value` and
 * `--flag=value` forms.
 *
 * @param args - Raw CLI arguments (typically `process.argv.slice(2)`).
 * @param flag - Flag name including leading dashes, e.g. `--category`.
 * @returns The flag value, or undefined when the flag is absent.
 */
export function getFlagValue(args: string[], flag: string): string | undefined {
  const inline = args.find(arg => arg.startsWith(`${flag}=`))
  if (inline) {
    return inline.slice(flag.length + 1)
  }

  const index = args.indexOf(flag)
  if (index !== -1 && args[index + 1] && !args[index + 1].startsWith('--')) {
    return args[index + 1]
  }

  return undefined
}
