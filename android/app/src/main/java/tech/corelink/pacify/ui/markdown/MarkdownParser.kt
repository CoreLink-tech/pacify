package tech.corelink.pacify.ui.markdown

/**
 * Tiny markdown subset parser for lecture notes.
 * Supports: ## / ### headings, paragraphs, **bold**, *italic*,
 * bullet/numbered lists, > callouts, pipe tables, --- rules.
 * No HTML, images, or LaTeX.
 */
sealed class MdBlock {
    data class Heading(val level: Int, val text: String) : MdBlock()
    data class Paragraph(val spans: List<MdSpan>) : MdBlock()
    data class BulletList(val items: List<List<MdSpan>>) : MdBlock()
    data class NumberedList(val items: List<List<MdSpan>>) : MdBlock()
    data class Callout(val spans: List<MdSpan>) : MdBlock()
    data class Table(val headers: List<String>, val rows: List<List<String>>) : MdBlock()
    data object Rule : MdBlock()
}

sealed class MdSpan {
    data class Text(val text: String, val bold: Boolean = false, val italic: Boolean = false) : MdSpan()
}

object MarkdownParser {
    fun parse(src: String): List<MdBlock> {
        val lines = src.replace("\r\n", "\n").split("\n")
        val blocks = mutableListOf<MdBlock>()
        var i = 0
        while (i < lines.size) {
            val line = lines[i]
            val trimmed = line.trim()
            when {
                trimmed.isEmpty() -> i++
                trimmed == "---" || trimmed == "***" -> {
                    blocks.add(MdBlock.Rule); i++
                }
                trimmed.startsWith("### ") -> {
                    blocks.add(MdBlock.Heading(3, trimmed.removePrefix("### ").trim())); i++
                }
                trimmed.startsWith("## ") -> {
                    blocks.add(MdBlock.Heading(2, trimmed.removePrefix("## ").trim())); i++
                }
                trimmed.startsWith("> ") -> {
                    val buf = mutableListOf<String>()
                    while (i < lines.size && lines[i].trim().startsWith("> ")) {
                        buf.add(lines[i].trim().removePrefix("> ").trim()); i++
                    }
                    blocks.add(MdBlock.Callout(parseInline(buf.joinToString(" "))))
                }
                trimmed.startsWith("|") && trimmed.endsWith("|") -> {
                    val tableLines = mutableListOf<String>()
                    while (i < lines.size && lines[i].trim().startsWith("|")) {
                        tableLines.add(lines[i].trim()); i++
                    }
                    val parsed = parseTable(tableLines)
                    if (parsed != null) blocks.add(parsed)
                }
                trimmed.startsWith("- ") || trimmed.startsWith("* ") -> {
                    val items = mutableListOf<List<MdSpan>>()
                    while (i < lines.size) {
                        val t = lines[i].trim()
                        if (t.startsWith("- ") || t.startsWith("* ")) {
                            items.add(parseInline(t.substring(2).trim())); i++
                        } else break
                    }
                    blocks.add(MdBlock.BulletList(items))
                }
                trimmed.matches(Regex("""^\d+\.\s+.*""")) -> {
                    val items = mutableListOf<List<MdSpan>>()
                    while (i < lines.size) {
                        val t = lines[i].trim()
                        val m = Regex("""^\d+\.\s+(.*)""").matchEntire(t) ?: break
                        items.add(parseInline(m.groupValues[1])); i++
                    }
                    blocks.add(MdBlock.NumberedList(items))
                }
                else -> {
                    val buf = mutableListOf<String>()
                    while (i < lines.size) {
                        val t = lines[i].trim()
                        if (t.isEmpty() || t.startsWith("#") || t.startsWith(">") ||
                            t.startsWith("|") || t.startsWith("- ") || t.startsWith("* ") ||
                            t == "---" || t.matches(Regex("""^\d+\.\s+.*"""))
                        ) break
                        buf.add(t); i++
                    }
                    if (buf.isNotEmpty()) {
                        blocks.add(MdBlock.Paragraph(parseInline(buf.joinToString(" "))))
                    }
                }
            }
        }
        return blocks
    }

    fun parseInline(text: String): List<MdSpan> {
        val spans = mutableListOf<MdSpan>()
        // Match **bold**, *italic*, or plain runs
        val regex = Regex("""(\*\*[^*]+\*\*|\*[^*]+\*|[^*]+)""")
        for (m in regex.findAll(text)) {
            val part = m.value
            when {
                part.startsWith("**") && part.endsWith("**") && part.length >= 4 ->
                    spans.add(MdSpan.Text(part.substring(2, part.length - 2), bold = true))
                part.startsWith("*") && part.endsWith("*") && part.length >= 2 ->
                    spans.add(MdSpan.Text(part.substring(1, part.length - 1), italic = true))
                part.isNotEmpty() -> spans.add(MdSpan.Text(part))
            }
        }
        if (spans.isEmpty() && text.isNotEmpty()) spans.add(MdSpan.Text(text))
        return spans
    }

    private fun parseTable(lines: List<String>): MdBlock.Table? {
        if (lines.isEmpty()) return null
        fun cells(line: String) =
            line.trim().removePrefix("|").removeSuffix("|").split("|").map { it.trim() }
        val headers = cells(lines[0])
        var start = 1
        if (lines.size > 1 && lines[1].contains("---")) start = 2
        val rows = lines.drop(start).map { cells(it) }
        return MdBlock.Table(headers, rows)
    }
}
