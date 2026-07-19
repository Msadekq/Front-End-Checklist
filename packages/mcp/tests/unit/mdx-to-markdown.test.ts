import { markdownToPlainText, mdxToMarkdown } from '../../src/utils/mdx-to-markdown'

describe('mdxToMarkdown', () => {
  it('strips YAML frontmatter', () => {
    const input = '---\ntitle: "Test"\npriority: high\n---\n\nBody text here.'
    expect(mdxToMarkdown(input)).toBe('Body text here.')
  })

  it('removes import and export statements', () => {
    const input = "import Foo from './foo'\nexport const bar = 1\n\nContent."
    const output = mdxToMarkdown(input)
    expect(output).not.toContain('import')
    expect(output).toContain('Content.')
  })

  it('converts CodeExample to a fenced code block with language', () => {
    const input = '<CodeExample language="html">\n<div></div>\n</CodeExample>'
    expect(mdxToMarkdown(input)).toBe('```html\n<div></div>\n```')
  })

  it('converts Warning with a title into a blockquote', () => {
    const input = '<Warning title="Careful">Do not do this.</Warning>'
    expect(mdxToMarkdown(input)).toBe('> **Warning: Careful**\n> Do not do this.')
  })

  it('converts Warning without a title', () => {
    const input = '<Warning>Heads up.</Warning>'
    expect(mdxToMarkdown(input)).toBe('> **Warning:**\n> Heads up.')
  })

  it('converts Tip into a blockquote', () => {
    const input = '<Tip>Use semantic HTML.</Tip>'
    expect(mdxToMarkdown(input)).toBe('> **Tip:**\n> Use semantic HTML.')
  })

  it('converts ErrorBox with and without a title', () => {
    expect(mdxToMarkdown('<ErrorBox title="Bad">Oops.</ErrorBox>')).toBe(
      '> **Error: Bad**\n> Oops.'
    )
    expect(mdxToMarkdown('<ErrorBox>Oops.</ErrorBox>')).toBe('> **Error:**\n> Oops.')
  })

  it('converts Success with and without a title', () => {
    expect(mdxToMarkdown('<Success title="Nice">Great.</Success>')).toBe(
      '> **Best Practice: Nice**\n> Great.'
    )
    expect(mdxToMarkdown('<Success>Great.</Success>')).toBe('> **Best Practice:**\n> Great.')
  })

  it('converts Exceptions into a bold label block', () => {
    expect(mdxToMarkdown('<Exceptions>Rare cases.</Exceptions>')).toBe(
      '**Exceptions:**\n\nRare cases.'
    )
  })

  it('unwraps CodeTabs and CodeComparison', () => {
    expect(mdxToMarkdown('<CodeTabs defaultTab="a">inner</CodeTabs>')).toBe('inner')
    expect(mdxToMarkdown('<CodeComparison>inner</CodeComparison>')).toBe('inner')
  })

  it('converts Tab into a labeled block', () => {
    const input = '<Tab value="html" label="HTML">markup</Tab>'
    expect(mdxToMarkdown(input)).toBe('**HTML:**\n\nmarkup')
  })

  it('converts Before and After into labeled blocks', () => {
    expect(mdxToMarkdown('<Before>old</Before>')).toBe('**Before:**\n\nold')
    expect(mdxToMarkdown('<After>new</After>')).toBe('**After:**\n\nnew')
  })

  it('removes self-closing unhandled components', () => {
    const input = 'Before <SomeWidget /> after'
    expect(mdxToMarkdown(input)).toBe('Before  after')
  })

  it('extracts inner text from unhandled paired components', () => {
    const input = '<CustomThing>kept text</CustomThing>'
    expect(mdxToMarkdown(input)).toBe('kept text')
  })

  it('collapses three or more consecutive newlines into two', () => {
    const input = 'line one\n\n\n\nline two'
    expect(mdxToMarkdown(input)).toBe('line one\n\nline two')
  })

  it('handles multi-line Warning content', () => {
    const input = '<Warning>line1\nline2</Warning>'
    expect(mdxToMarkdown(input)).toBe('> **Warning:**\n> line1\n> line2')
  })
})

describe('markdownToPlainText', () => {
  it('removes fenced code blocks', () => {
    expect(markdownToPlainText('text\n```js\nconst a = 1\n```\nmore').trim()).toBe('text\nmore')
  })

  it('removes inline code', () => {
    expect(markdownToPlainText('use `npm install` here')).toBe('use  here')
  })

  it('keeps link text and drops the URL', () => {
    expect(markdownToPlainText('see [MDN](https://mdn.io)')).toBe('see MDN')
  })

  it('reduces images to their alt text (link stripping runs first)', () => {
    // The link regex matches the [alt](url) portion before the image regex,
    // so an image collapses to "!" + alt text rather than being removed outright.
    expect(markdownToPlainText('![alt](https://img.png) caption')).toBe('!alt caption')
  })

  it('reduces a standalone image to its alt text', () => {
    expect(markdownToPlainText('![alt](https://img.png)')).toBe('!alt')
  })

  it('strips heading markers', () => {
    expect(markdownToPlainText('# Title\n## Subtitle')).toBe('Title\nSubtitle')
  })

  it('strips bold and italic markers', () => {
    expect(markdownToPlainText('**bold** and _italic_')).toBe('bold and italic')
  })

  it('strips blockquote markers', () => {
    expect(markdownToPlainText('> quoted line')).toBe('quoted line')
  })

  it('removes horizontal rules', () => {
    expect(markdownToPlainText('above\n\n---\n\nbelow')).toBe('above\nbelow')
  })

  it('collapses repeated blank lines', () => {
    expect(markdownToPlainText('a\n\n\nb')).toBe('a\nb')
  })
})
