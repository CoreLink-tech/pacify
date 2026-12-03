package tech.corelink.pacify.ui.markdown

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class MarkdownParserTest {
    @Test
    fun headingsAndParagraph() {
        val blocks = MarkdownParser.parse("## Title\n\nHello **world** and *it*.\n")
        assertTrue(blocks[0] is MdBlock.Heading)
        assertEquals(2, (blocks[0] as MdBlock.Heading).level)
        assertTrue(blocks[1] is MdBlock.Paragraph)
        val spans = (blocks[1] as MdBlock.Paragraph).spans
        assertTrue(spans.any { it is MdSpan.Text && it.bold && it.text == "world" })
        assertTrue(spans.any { it is MdSpan.Text && it.italic && it.text == "it" })
    }

    @Test
    fun listsCalloutRule() {
        val src = "- one\n- two\n\n1. a\n2. b\n\n> note\n\n---\n"
        val blocks = MarkdownParser.parse(src)
        assertTrue(blocks.any { it is MdBlock.BulletList })
        assertTrue(blocks.any { it is MdBlock.NumberedList })
        assertTrue(blocks.any { it is MdBlock.Callout })
        assertTrue(blocks.any { it is MdBlock.Rule })
    }

    @Test
    fun table() {
        val src = "| A | B |\n|---|---|\n| 1 | 2 |\n"
        val blocks = MarkdownParser.parse(src)
        val t = blocks.filterIsInstance<MdBlock.Table>().first()
        assertEquals(listOf("A", "B"), t.headers)
        assertEquals(listOf("1", "2"), t.rows[0])
    }
}
