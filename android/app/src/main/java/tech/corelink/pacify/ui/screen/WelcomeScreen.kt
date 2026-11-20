package tech.corelink.pacify.ui.screen

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

private val Night = Color(0xFF031B0D)
private val Forest = Color(0xFF14532D)
private val Leaf = Color(0xFF166534)
private val Mint = Color(0xFF86EFAC)
private val Lime = Color(0xFFBEF264)

private data class Slide(val title: String, val body: String)

private val slides = listOf(
    Slide("Learn at your pace", "Clear lecture notes for your courses, organised topic by topic, ready whenever you are."),
    Slide("Practise what you learn", "Answer topic questions and see exactly why each answer is right or wrong."),
    Slide("Walk into exams ready", "Timed mock exams and honest scores show you where to focus before the real thing.")
)

/**
 * First screen for signed-out users: three full-bleed abstract slides, then
 * account creation. Nothing in the app is reachable before sign-in.
 */
@Composable
fun WelcomeScreen(onGetStarted: () -> Unit, onSignIn: () -> Unit) {
    val pager = rememberPagerState(pageCount = { slides.size })
    val scope = rememberCoroutineScope()
    val last = pager.currentPage == slides.lastIndex

    Box(Modifier.fillMaxSize().background(Night)) {
        HorizontalPager(state = pager, modifier = Modifier.fillMaxSize()) { page ->
            Column(Modifier.fillMaxSize()) {
                Canvas(Modifier.fillMaxWidth().weight(1f)) { drawSlideArt(page) }
                Spacer(Modifier.height(210.dp))
            }
        }
        Column(
            Modifier.align(Alignment.BottomCenter).fillMaxWidth().padding(horizontal = 28.dp, vertical = 24.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            val s = slides[pager.currentPage]
            Text("PACIFY", color = Mint, fontSize = 13.sp, fontWeight = FontWeight.Bold, letterSpacing = 4.sp)
            Spacer(Modifier.height(8.dp))
            Text(s.title, color = Color.White, fontSize = 28.sp, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
            Spacer(Modifier.height(8.dp))
            Text(s.body, color = Color.White.copy(alpha = 0.72f), fontSize = 15.sp, textAlign = TextAlign.Center)
            Spacer(Modifier.height(16.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                repeat(slides.size) { i ->
                    Box(
                        Modifier
                            .size(width = if (i == pager.currentPage) 24.dp else 8.dp, height = 8.dp)
                            .clip(CircleShape)
                            .background(if (i == pager.currentPage) Lime else Color.White.copy(alpha = 0.3f))
                    )
                }
            }
            Spacer(Modifier.height(18.dp))
            Button(
                onClick = { if (last) onGetStarted() else scope.launch { pager.animateScrollToPage(pager.currentPage + 1) } },
                modifier = Modifier.fillMaxWidth().height(52.dp),
                shape = RoundedCornerShape(16.dp),
                colors = ButtonDefaults.buttonColors(containerColor = Lime, contentColor = Night)
            ) { Text(if (last) "Create account" else "Next", fontWeight = FontWeight.Bold) }
            TextButton(onClick = onSignIn) {
                Text("I already have an account", color = Color.White.copy(alpha = 0.85f))
            }
        }
    }
}

private fun DrawScope.drawSlideArt(page: Int) {
    val w = size.width
    val h = size.height
    drawRect(Brush.verticalGradient(listOf(Forest, Night), 0f, h))
    when (page) {
        0 -> {
            // Orbits: nested rings around a glowing core
            val c = Offset(w * 0.5f, h * 0.52f)
            for (i in 1..6) drawCircle(Mint.copy(alpha = 0.34f - i * 0.04f), w * 0.11f * i, c, style = Stroke(2.5f))
            drawCircle(Lime.copy(alpha = 0.9f), w * 0.07f, c)
            drawCircle(Lime.copy(alpha = 0.25f), w * 0.13f, c)
            listOf(0.25f to 0.2f, 0.82f to 0.3f, 0.7f to 0.78f, 0.18f to 0.7f).forEach { (x, y) ->
                drawCircle(Mint, 6f, Offset(w * x, h * y))
            }
        }
        1 -> {
            // Rising stepped arcs, like a staircase of answers
            for (i in 0..5) {
                val top = h * (0.72f - i * 0.1f)
                drawRoundRect(
                    Mint.copy(alpha = 0.18f + i * 0.1f),
                    topLeft = Offset(w * (0.1f + i * 0.14f), top),
                    size = Size(w * 0.11f, h * 0.82f - top),
                    cornerRadius = androidx.compose.ui.geometry.CornerRadius(24f, 24f)
                )
            }
            val p = Path().apply {
                moveTo(w * 0.05f, h * 0.7f)
                cubicTo(w * 0.35f, h * 0.7f, w * 0.5f, h * 0.2f, w * 0.95f, h * 0.15f)
            }
            drawPath(p, Lime, style = Stroke(5f, cap = StrokeCap.Round))
            drawCircle(Lime, 14f, Offset(w * 0.95f, h * 0.15f))
        }
        else -> {
            // Progress ring closing, with a diamond at the centre
            val c = Offset(w * 0.5f, h * 0.5f)
            val r = w * 0.32f
            drawCircle(Color.White.copy(alpha = 0.08f), r, c, style = Stroke(26f))
            drawArc(Lime, -90f, 290f, false, Offset(c.x - r, c.y - r), Size(r * 2, r * 2), style = Stroke(26f, cap = StrokeCap.Round))
            drawCircle(Mint.copy(alpha = 0.18f), r * 0.62f, c)
            val d = Path().apply {
                moveTo(c.x, c.y - r * 0.38f); lineTo(c.x + r * 0.38f, c.y)
                lineTo(c.x, c.y + r * 0.38f); lineTo(c.x - r * 0.38f, c.y); close()
            }
            drawPath(d, Lime)
            drawCircle(Mint.copy(alpha = 0.5f), w * 0.5f, Offset(w * 1.0f, 0f), style = Stroke(2f))
            drawCircle(Mint.copy(alpha = 0.3f), w * 0.4f, Offset(0f, h), style = Stroke(2f))
        }
    }
}
