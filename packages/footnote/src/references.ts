import type { TokenizerAndRendererExtension, TokenizerThis } from 'marked'
import type { FootnoteRef, Footnotes, LexerTokens } from './types.js'

/**
 * Escapes special HTML characters in a text to be inserted to an element body.
 */
function escapeTextContent(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

/**
 * Returns an extension object for parsing inline footnote references.
 */
export function createFootnoteRef(
  lexer: LexerTokens,
  prefixId: string,
  refMarkers = false,
  keepLabels = false
) {
  return {
    name: 'footnoteRef',
    level: 'inline',
    tokenizer(this: TokenizerThis, src: string) {
      const match = /^\[\^([^\]\n]+)\]/.exec(src)

      if (match) {
        const [raw, label] = match
        const footnotes = this.lexer.tokens[0] as Footnotes | undefined

        // no footnotes token, e.g. when only inline tokens are lexed
        if (footnotes?.type !== 'footnotes') return
        const filteredRawItems = footnotes.rawItems.filter(
          item => item.label === label
        )

        if (!filteredRawItems.length) return

        const rawFootnote = filteredRawItems[0]
        const footnote = footnotes.items.filter(item => item.label === label)[0]

        const ref: FootnoteRef = {
          type: 'footnoteRef',
          raw,
          index: rawFootnote.refs.length,
          id: '',
          label
        }

        if (footnote) {
          ref.id = footnote.refs[0].id
          footnote.refs.push(ref)
        } else {
          lexer.order++
          ref.id = String(lexer.order)
          rawFootnote.refs.push(ref)
          footnotes.items.push(rawFootnote)
        }

        return ref
      }
    },
    renderer({ index, id, label }: FootnoteRef) {
      const encodedLabel = encodeURIComponent(label)
      const textLabel = keepLabels ? escapeTextContent(label) : id
      const idSuffix = index > 0 ? `-${index + 1}` : ''

      return `<sup><a id="${prefixId}ref-${encodedLabel}${idSuffix}" href="#${
        prefixId + encodedLabel
      }" data-${prefixId}ref aria-describedby="${prefixId}label">${
        refMarkers ? `[${textLabel}]` : textLabel
      }</a></sup>`
    }
  } as TokenizerAndRendererExtension
}
