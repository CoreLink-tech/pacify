package tech.corelink.pacify.ui.screen

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowForward
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.Assignment
import androidx.compose.material.icons.filled.Timer
import androidx.compose.material.icons.filled.TrendingUp
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import tech.corelink.pacify.ui.theme.PacifyBorder
import tech.corelink.pacify.ui.theme.PacifyMutedForeground
import tech.corelink.pacify.ui.theme.PacifyPrimary
import tech.corelink.pacify.ui.theme.PacifyPrimarySubtle

/**
 * Foundation home screen: mirrors the web landing (src/app/page.tsx) hero and
 * feature cards. The primary CTA now opens the offline course library.
 */
@Composable
fun HomeScreen(onExploreClick: () -> Unit = {}) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
    ) {
        Header(onExploreClick)
        Hero(onExploreClick)
        Features()
        FooterNote()
    }
}

@Composable
private fun Header(onExploreClick: () -> Unit = {}) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(MaterialTheme.colorScheme.surface)
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier
                    .size(32.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .background(PacifyPrimary),
                contentAlignment = Alignment.Center
            ) {
                Icon(Icons.Filled.School, contentDescription = null, tint = androidx.compose.ui.graphics.Color.White, modifier = Modifier.size(20.dp))
            }
            Spacer(Modifier.width(8.dp))
            Text("PACIFY", fontSize = 18.sp, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.onBackground)
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Sign in", fontSize = 14.sp, color = PacifyMutedForeground, modifier = Modifier.padding(end = 12.dp))
            Button(
                onClick = onExploreClick,
                shape = RoundedCornerShape(8.dp),
                colors = ButtonDefaults.buttonColors(containerColor = PacifyPrimary)
            ) { Text("Create account", fontSize = 14.sp) }
        }
    }
}

@Composable
private fun Hero(onExploreClick: () -> Unit = {}) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(MaterialTheme.colorScheme.surface)
            .padding(horizontal = 24.dp, vertical = 48.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text("FOR DELSU 100-LEVEL STUDENTS", fontSize = 12.sp, fontWeight = FontWeight.Medium, color = PacifyPrimary, textAlign = TextAlign.Center)
        Spacer(Modifier.height(12.dp))
        Text("Learn. Practise. Excel.", fontSize = 36.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onBackground, textAlign = TextAlign.Center)
        Spacer(Modifier.height(16.dp))
        Text(
            "PACIFY is a focused academic platform built for Delta State University students. Structured lecture summaries, topic-based practice questions, timed mock examinations and clear performance tracking.",
            fontSize = 16.sp, color = PacifyMutedForeground, textAlign = TextAlign.Center
        )
        Spacer(Modifier.height(24.dp))
        Row(horizontalArrangement = Arrangement.Center) {
            Button(
                onClick = onExploreClick,
                shape = RoundedCornerShape(8.dp),
                colors = ButtonDefaults.buttonColors(containerColor = PacifyPrimary)
            ) {
                Text("Get started")
                Spacer(Modifier.width(6.dp))
                Icon(Icons.Filled.ArrowForward, contentDescription = null, modifier = Modifier.size(16.dp))
            }
            Spacer(Modifier.width(12.dp))
            OutlinedButton(onClick = onExploreClick, shape = RoundedCornerShape(8.dp), border = BorderStroke(1.dp, PacifyBorder)) {
                Text("Explore the library", color = MaterialTheme.colorScheme.onBackground)
            }
        }
        Spacer(Modifier.height(16.dp))
        Text("₦6,000 per semester · Activation code access", fontSize = 13.sp, color = PacifyMutedForeground)
    }
}

private data class Feature(val icon: ImageVector, val title: String, val desc: String)

@Composable
private fun Features() {
    Column(modifier = Modifier.fillMaxWidth().padding(24.dp)) {
        Text("Everything you need to prepare", fontSize = 24.sp, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
        Spacer(Modifier.height(8.dp))
        Text("A serious academic toolkit designed for university-level study and examination practice.", fontSize = 15.sp, color = PacifyMutedForeground, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
        Spacer(Modifier.height(24.dp))
        val features = listOf(
            Feature(Icons.Filled.MenuBook, "Lecture summaries", "Clear, structured topic summaries with key concepts, definitions and examination points."),
            Feature(Icons.Filled.Assignment, "Topic practice", "Practise questions organised by course and topic. Instant scoring with explanations."),
            Feature(Icons.Filled.Timer, "Timed mock exams", "Formal examinations with timers, automatic submission and detailed results."),
            Feature(Icons.Filled.TrendingUp, "Performance tracking", "Track progress across topics and see where to focus next."),
            Feature(Icons.Filled.CheckCircle, "Instant feedback", "Scoring with explanations so you learn from every question."),
            Feature(Icons.Filled.School, "DELSU 100-level", "Built for first-semester science: BIO / CHM / PHY / MTH 101.")
        )
        features.chunked(2).forEach { row ->
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                row.forEach { f ->
                    Card(
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(12.dp),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
                    ) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Box(
                                modifier = Modifier.size(40.dp).clip(RoundedCornerShape(8.dp)).background(PacifyPrimarySubtle),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(f.icon, contentDescription = null, tint = PacifyPrimary, modifier = Modifier.size(20.dp))
                            }
                            Spacer(Modifier.height(10.dp))
                            Text(f.title, fontWeight = FontWeight.SemiBold, fontSize = 15.sp)
                            Spacer(Modifier.height(4.dp))
                            Text(f.desc, fontSize = 13.sp, color = PacifyMutedForeground)
                        }
                    }
                }
                if (row.size == 1) Spacer(Modifier.weight(1f))
            }
            Spacer(Modifier.height(12.dp))
        }
    }
}

@Composable
private fun FooterNote() {
    Text(
        "PACIFY is an independent academic support product. It is not affiliated with or endorsed by Delta State University unless stated otherwise.",
        fontSize = 12.sp, color = PacifyMutedForeground, textAlign = TextAlign.Center,
        modifier = Modifier.fillMaxWidth().padding(24.dp)
    )
}
