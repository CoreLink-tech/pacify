package tech.corelink.pacify.ui.markdown

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import tech.corelink.pacify.ui.theme.PacifyBorder
import tech.corelink.pacify.ui.theme.PacifyMutedForeground
import tech.corelink.pacify.ui.theme.PacifyPrimary

@Composable
fun MarkdownContent(source: String, modifier: Modifier = Modifier) {
    val blocks = remember(source) { MarkdownParser.parse(source) }
    Column(modifier = modifier.fillMaxWidth()) {
        blocks.forEach { block ->
            when (block) {
                is MdBlock.Heading -> {
                    Text(
                        text = block.text,
                        fontSize = if (block.level <= 2) 20.sp else 17.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = MaterialTheme.colorScheme.onBackground,
                        modifier = Modifier.padding(top = 12.dp, bottom = 6.dp)
                    )
                }
                is MdBlock.Paragraph -> {
                    SpanText(block.spans, modifier = Modifier.padding(bottom = 8.dp))
                }
                is MdBlock.BulletList -> {
                    block.items.forEach { item ->
                        Row(modifier = Modifier.padding(bottom = 4.dp)) {
                            Text("•  ", color = MaterialTheme.colorScheme.onBackground)
                            SpanText(item)
                        }
                    }
                    Spacer(Modifier.height(6.dp))
                }
                is MdBlock.NumberedList -> {
                    block.items.forEachIndexed { idx, item ->
                        Row(Modifier = Modifier.padding(bottom = 4.dp)) {
                            Text("${idx + 1}.  ", color = MaterialTheme.colorScheme.onBackground)
                            SpanText(item)
                        }
                    }
                    Spacer(Modifier.height(6.dp))
                }
                is MdBlock.Callout -> {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 8.dp)
                            .border(1.dp, PacifyBorder, RoundedCornerShape(8.dp))
                            .background(Color(0xFFF0FDF4), RoundedCornerShape(8.dp))
                            .padding(12.dp)
                    ) {
                        Spacer(
                            Modifier
                                .width(3.dp)
                                .height(36.dp)
                                .background(PacifyPrimary, RoundedCornerShape(2.dp))
                        )
                        Spacer(Modifier.width(10.dp))
                        SpanText(block.spans)
                    }
                }
                is MdBlock.Table -> {
                    Column(
                        Modifier
                            .fillMaxWidth()
                            .padding(vertical = 8.dp)
                            .border(1.dp, PacifyBorder, RoundedCornerShape(6.dp))
                    ) {
                        Row(Modifier.fillMaxWidth().background(Color(0xFFF8FAFC)).padding(8.dp)) {
                            block.headers.forEach { h ->
                                Text(h, fontWeight = FontWeight.SemiBold, fontSize = 13.sp, modifier = Modifier.weight(1f))
                            }
                        }
                        block.rows.forEach { row ->
                            HorizontalDivider(color = PacifyBorder)
                            Row(Modifier.fillMaxWidth().padding(8.dp)) {
                                row.forEach { cell ->
                                    Text(cell, fontSize = 13.sp, modifier = Modifier.weight(1f))
                                }
                            }
                        }
                    }
                }
                is MdBlock.Rule -> {
                    HorizontalDivider(
                        color = PacifyBorder,
                        modifier = Modifier.padding(vertical = 12.dp)
                    )
                }
            }
        }
    }
}

@Composable
private fun SpanText(spans: List<MdSpan>, modifier: Modifier = Modifier) {
    val annotated = buildAnnotatedString {
        spans.forEach { span ->
            if (span is MdSpan.Text) {
                val start = length
                append(span.text)
                if (span.bold) addStyle(SpanStyle(fontWeight = FontWeight.SemiBold), start, length)
                if (span.italic) addStyle(SpanStyle(fontStyle = FontStyle.Italic), start, length)
            }
        }
    }
    Text(annotated, fontSize = 15.sp, color = MaterialTheme.colorScheme.onBackground, modifier = modifier, lineHeight = 22.sp)
}
