package tech.corelink.pacify.ui.screen

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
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
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import tech.corelink.pacify.data.ApiException
import tech.corelink.pacify.data.DashboardCourse
import tech.corelink.pacify.data.DashboardResponse
import tech.corelink.pacify.data.MobileApiClient
import tech.corelink.pacify.data.friendlyError
import tech.corelink.pacify.ui.theme.PacifyMutedForeground
import tech.corelink.pacify.ui.theme.PacifyPrimary
import tech.corelink.pacify.ui.theme.PacifyPrimaryHover
import tech.corelink.pacify.ui.theme.PacifyPrimaryMuted
import tech.corelink.pacify.ui.theme.PacifyWarning

private val Mint = Color(0xFF86EFAC)
private val Lime = Color(0xFFBEF264)
private val Deep = Color(0xFF052E16)

/**
 * Student dashboard (GET /api/mobile/dashboard).
 * Abstract design: a generative "aurora" header drawn on Canvas, a recent
 * activity strip of orbit rings, and course tiles that each get their own
 * shape from the course code, so every course looks distinct.
 */
@Composable
fun DashboardScreen(
    api: MobileApiClient?,
    onOpenCourse: (String) -> Unit,
    onOpenTopic: (String) -> Unit,
    onNeedSubscription: () -> Unit,
    onNeedOnboarding: () -> Unit
) {
    var data by remember { mutableStateOf<DashboardResponse?>(null) }
    var error by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(api) {
        if (api == null) { error = "Sign in to see your dashboard."; return@LaunchedEffect }
        try {
            data = api.dashboard()
        } catch (e: ApiException) {
            when {
                e.code == "ONBOARDING_REQUIRED" -> onNeedOnboarding()
                e.code == "SUBSCRIPTION_REQUIRED" -> onNeedSubscription()
                else -> error = friendlyError(e)
            }
        } catch (e: Exception) {
            error = friendlyError(e)
        }
    }

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        AuroraHeader(data)
        val d = data
        when {
            d != null -> {
                if (!d.entitled) {
                    Button(
                        onClick = onNeedSubscription,
                        modifier = Modifier.fillMaxWidth().padding(16.dp)
                    ) { Text("Activate semester access") }
                }
                SectionTitle("Pick up where you stopped")
                if (d.recent.isEmpty()) {
                    Text(
                        "Nothing yet. Open a course and start your first topic.",
                        color = PacifyMutedForeground,
                        modifier = Modifier.padding(horizontal = 20.dp)
                    )
                } else {
                    Row(
                        Modifier.fillMaxWidth().padding(horizontal = 16.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        d.recent.take(3).forEachIndexed { i, r ->
                            OrbitCard(
                                title = r.topicTitle ?: "Topic",
                                tag = r.courseCode ?: "",
                                done = r.isCompleted,
                                seed = i + 1,
                                modifier = Modifier.weight(1f).clickable { onOpenTopic(r.topicId) }
                            )
                        }
                    }
                }
                SectionTitle("Your courses")
                Column(
                    Modifier.padding(horizontal = 16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    d.courses.forEach { c -> CourseTile(c) { onOpenCourse(c.id) } }
                    if (d.courses.isEmpty()) {
                        Text("No courses for your level yet.", color = PacifyMutedForeground)
                    }
                }
                Spacer(Modifier.height(24.dp))
            }
            error != null -> Text(
                error ?: "",
                color = MaterialTheme.colorScheme.error,
                modifier = Modifier.padding(20.dp)
            )
            else -> Text("Loading your dashboard...", color = PacifyMutedForeground, modifier = Modifier.padding(20.dp))
        }
    }
}

@Composable
private fun SectionTitle(text: String) {
    Text(
        text,
        fontSize = 18.sp,
        fontWeight = FontWeight.SemiBold,
        modifier = Modifier.padding(start = 20.dp, top = 24.dp, bottom = 12.dp)
    )
}

@Composable
private fun AuroraHeader(d: DashboardResponse?) {
    Box(Modifier.fillMaxWidth().height(220.dp)) {
        Canvas(Modifier.fillMaxSize()) {
            drawRect(Brush.linearGradient(listOf(Deep, PacifyPrimary, PacifyPrimaryHover), Offset.Zero, Offset(size.width, size.height)))
            // Soft overlapping discs
            drawCircle(Mint.copy(alpha = 0.18f), radius = size.height * 0.7f, center = Offset(size.width * 0.85f, size.height * 0.1f))
            drawCircle(Lime.copy(alpha = 0.14f), radius = size.height * 0.45f, center = Offset(size.width * 0.15f, size.height * 1.0f))
            drawCircle(Color.White.copy(alpha = 0.06f), radius = size.height * 0.3f, center = Offset(size.width * 0.55f, size.height * 0.55f))
            // Flowing wave ribbons
            for (k in 0..3) {
                val path = Path()
                val baseY = size.height * (0.55f + k * 0.1f)
                path.moveTo(0f, baseY)
                path.cubicTo(
                    size.width * 0.3f, baseY - 60f - k * 14f,
                    size.width * 0.6f, baseY + 60f + k * 10f,
                    size.width, baseY - 20f
                )
                drawPath(path, Mint.copy(alpha = 0.35f - k * 0.07f), style = Stroke(width = 3f - k * 0.4f, cap = StrokeCap.Round))
            }
            // Tiny stars
            val stars = listOf(0.1f to 0.2f, 0.3f to 0.12f, 0.62f to 0.3f, 0.78f to 0.7f, 0.92f to 0.45f, 0.45f to 0.8f)
            stars.forEach { (x, y) -> drawCircle(Color.White.copy(alpha = 0.7f), 3f, Offset(size.width * x, size.height * y)) }
        }
        Column(Modifier.align(Alignment.BottomStart).padding(20.dp)) {
            Text("Welcome back", color = Color.White.copy(alpha = 0.8f), fontSize = 14.sp)
            Text(
                d?.department ?: "Your dashboard",
                color = Color.White, fontSize = 26.sp, fontWeight = FontWeight.Bold
            )
            val sub = listOfNotNull(d?.faculty, d?.level).joinToString("  /  ")
            if (sub.isNotBlank()) Text(sub, color = Mint, fontSize = 13.sp)
        }
    }
}

/** Ring that fills fully when the topic is done, a broken arc when it is not. */
@Composable
private fun OrbitCard(title: String, tag: String, done: Boolean, seed: Int, modifier: Modifier = Modifier) {
    Column(
        modifier
            .clip(RoundedCornerShape(20.dp))
            .background(PacifyPrimaryMuted.copy(alpha = 0.6f))
            .padding(12.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Canvas(Modifier.size(64.dp)) {
            val stroke = Stroke(width = 7f, cap = StrokeCap.Round)
            val inset = 8f
            val arcSize = Size(size.width - inset * 2, size.height - inset * 2)
            drawArc(PacifyPrimary.copy(alpha = 0.15f), 0f, 360f, false, Offset(inset, inset), arcSize, style = stroke)
            val sweep = if (done) 360f else 90f + seed * 55f
            drawArc(if (done) PacifyPrimary else PacifyWarning, -90f, sweep, false, Offset(inset, inset), arcSize, style = stroke)
            drawCircle(PacifyPrimary.copy(alpha = 0.25f), 6f, center)
        }
        Spacer(Modifier.height(8.dp))
        Text(tag, fontSize = 11.sp, color = PacifyMutedForeground, maxLines = 1)
        Text(title, fontSize = 12.sp, fontWeight = FontWeight.Medium, maxLines = 2)
    }
}

@Composable
private fun CourseTile(c: DashboardCourse, onClick: () -> Unit) {
    val seed = (c.code ?: c.title).fold(7) { acc, ch -> acc * 31 + ch.code }
    Row(
        Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(22.dp))
            .background(Color.White)
            .clickable(onClick = onClick),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Canvas(Modifier.size(88.dp)) { drawGlyph(seed) }
        Column(Modifier.weight(1f).padding(horizontal = 14.dp, vertical = 12.dp)) {
            Text(c.code ?: "", fontSize = 12.sp, color = PacifyPrimary, fontWeight = FontWeight.Bold)
            Text(c.title, fontSize = 15.sp, fontWeight = FontWeight.Medium, maxLines = 2)
            c.creditUnits?.let { Text("$it units", fontSize = 12.sp, color = PacifyMutedForeground) }
        }
    }
}

/** A different abstract mark per course, chosen from the code. */
private fun DrawScope.drawGlyph(seed: Int) {
    val s = Math.abs(seed)
    drawRect(Brush.linearGradient(listOf(Deep, PacifyPrimary), Offset.Zero, Offset(size.width, size.height)))
    when (s % 4) {
        0 -> for (i in 1..4) drawCircle(Mint.copy(alpha = 0.55f - i * 0.1f), size.width * 0.12f * i, center, style = Stroke(2.5f))
        1 -> {
            drawCircle(Lime.copy(alpha = 0.5f), size.width * 0.32f, Offset(size.width * 0.38f, size.height * 0.5f))
            drawCircle(Mint.copy(alpha = 0.5f), size.width * 0.32f, Offset(size.width * 0.62f, size.height * 0.5f))
        }
        2 -> for (i in 0..4) drawLine(Mint.copy(alpha = 0.6f), Offset(0f, size.height * i / 4f), Offset(size.width * (i + 1) / 5f, 0f), 3f, StrokeCap.Round)
        else -> {
            val p = Path().apply {
                moveTo(size.width * 0.5f, size.height * 0.12f); lineTo(size.width * 0.88f, size.height * 0.5f)
                lineTo(size.width * 0.5f, size.height * 0.88f); lineTo(size.width * 0.12f, size.height * 0.5f); close()
            }
            drawPath(p, Lime.copy(alpha = 0.45f))
            drawPath(p, Mint, style = Stroke(2.5f))
        }
    }
}
