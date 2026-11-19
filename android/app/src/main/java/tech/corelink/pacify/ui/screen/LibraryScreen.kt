package tech.corelink.pacify.ui.screen

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowForward
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import tech.corelink.pacify.data.MobileApiClient
import tech.corelink.pacify.data.ProgressStore
import tech.corelink.pacify.ui.theme.PacifyBorder
import tech.corelink.pacify.ui.theme.PacifyMutedForeground
import tech.corelink.pacify.ui.theme.PacifyPrimary
import tech.corelink.pacify.ui.theme.PacifyPrimarySubtle
import tech.corelink.pacify.ui.viewmodel.CourseRow
import tech.corelink.pacify.ui.viewmodel.LibraryUiState
import tech.corelink.pacify.ui.viewmodel.LibraryViewModel

/**
 * Student course library (web: /courses). Lists 100-level first-semester
 * courses with per-course topic progress; tapping a course opens its
 * topics. Explicit loading, empty and not-found states.
 */
@Composable
fun LibraryScreen(
    progressStore: ProgressStore,
    onCourseClick: (courseId: String) -> Unit,
    modifier: Modifier = Modifier,
    api: MobileApiClient? = null,
    viewModel: LibraryViewModel = viewModel(
        factory = LibraryViewModel.factory(progressStore, api)
    )
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    when (val s = state) {
        LibraryUiState.Loading -> Box(modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator(color = PacifyPrimary)
        }
        is LibraryUiState.NotFound -> Box(modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            Text(s.message, color = PacifyMutedForeground, fontSize = 14.sp)
        }
        is LibraryUiState.Ready -> LibraryContent(s, onCourseClick, modifier)
    }
}

@Composable
private fun LibraryContent(
    state: LibraryUiState.Ready,
    onCourseClick: (courseId: String) -> Unit,
    modifier: Modifier = Modifier
) {
    LazyColumn(modifier = modifier.fillMaxSize().padding(horizontal = 16.dp, vertical = 20.dp)) {
        item {
            Text("My courses", fontSize = 26.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onBackground)
            Spacer(Modifier.height(4.dp))
            Text(
                "100 Level · First Semester · Faculty of Science",
                fontSize = 13.sp, color = PacifyMutedForeground
            )
            Spacer(Modifier.height(12.dp))
            OverallProgressCard(state.completedTopicCount, state.totalTopicCount)
            Spacer(Modifier.height(20.dp))
        }
        items(state.rows) { row ->
            CourseCard(row, onCourseClick)
            Spacer(Modifier.height(12.dp))
        }
        item {
            Spacer(Modifier.height(8.dp))
            Text(
                "Offline preview: courses and topics mirror the web app seed. " +
                    "Sign-in and server progress sync arrive with the web API.",
                fontSize = 12.sp, color = PacifyMutedForeground
            )
        }
    }
}

@Composable
private fun OverallProgressCard(completed: Int, total: Int) {
    val percent = if (total > 0) (completed * 100) / total else 0
    Card(
        shape = RoundedCornerShape(12.dp),
        colors = CardDefaults.cardColors(containerColor = PacifyPrimarySubtle),
        elevation = CardDefaults.cardElevation(defaultElevation = 0.dp)
    ) {
        Column(Modifier.fillMaxWidth().padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier.size(36.dp).clip(RoundedCornerShape(8.dp)).background(PacifyPrimary),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(Icons.Filled.MenuBook, contentDescription = null, tint = Color.White, modifier = Modifier.size(20.dp))
                }
                Spacer(Modifier.width(12.dp))
                Column {
                    Text("Overall progress", fontWeight = FontWeight.SemiBold, fontSize = 15.sp)
                    Text("$completed of $total topics completed", fontSize = 13.sp, color = PacifyMutedForeground)
                }
                Spacer(Modifier.weight(1f))
                Text("$percent%", fontWeight = FontWeight.Bold, fontSize = 20.sp, color = PacifyPrimary)
            }
            Spacer(Modifier.height(10.dp))
            LinearProgressIndicator(
                progress = { percent / 100f },
                modifier = Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(3.dp)),
                color = PacifyPrimary,
                trackColor = Color.White
            )
        }
    }
}

@Composable
private fun CourseCard(row: CourseRow, onCourseClick: (courseId: String) -> Unit) {
    val course = row.course
    val progress = row.progress
    val hasTopics = course.topicCount > 0
    Card(
        modifier = Modifier.fillMaxWidth()
            .clickable(enabled = hasTopics) { onCourseClick(course.id) },
        shape = RoundedCornerShape(12.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
        border = BorderStroke(1.dp, PacifyBorder)
    ) {
        Column(Modifier.fillMaxWidth().padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier.clip(RoundedCornerShape(6.dp)).background(MaterialTheme.colorScheme.surfaceVariant)
                        .padding(horizontal = 8.dp, vertical = 4.dp)
                ) {
                    Text(course.code, fontWeight = FontWeight.SemiBold, fontSize = 12.sp, color = PacifyPrimary)
                }
                Spacer(Modifier.width(8.dp))
                Text("${course.creditUnits} unit${if (course.creditUnits == 1) "" else "s"}", fontSize = 12.sp, color = PacifyMutedForeground)
                Spacer(Modifier.weight(1f))
                if (progress.isComplete) {
                    Icon(Icons.Filled.CheckCircle, contentDescription = "Course complete", tint = PacifyPrimary, modifier = Modifier.size(20.dp))
                }
            }
            Spacer(Modifier.height(8.dp))
            Text(course.title, fontWeight = FontWeight.SemiBold, fontSize = 16.sp, color = MaterialTheme.colorScheme.onBackground)
            course.description?.let {
                Spacer(Modifier.height(4.dp))
                Text(it, fontSize = 13.sp, color = PacifyMutedForeground)
            }
            Spacer(Modifier.height(10.dp))
            if (hasTopics) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                    Text(
                        "${progress.completed}/${progress.total} topics · ${progress.percent}%",
                        fontSize = 13.sp, color = PacifyMutedForeground
                    )
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("Open", fontSize = 13.sp, fontWeight = FontWeight.Medium, color = PacifyPrimary)
                        Spacer(Modifier.width(4.dp))
                        Icon(Icons.Filled.ArrowForward, contentDescription = null, tint = PacifyPrimary, modifier = Modifier.size(16.dp))
                    }
                }
                Spacer(Modifier.height(8.dp))
                LinearProgressIndicator(
                    progress = { progress.percent / 100f },
                    modifier = Modifier.fillMaxWidth().height(5.dp).clip(RoundedCornerShape(3.dp)),
                    color = PacifyPrimary,
                    trackColor = PacifyBorder
                )
            } else {
                Text("No topics published yet", fontSize = 13.sp, color = PacifyMutedForeground)
            }
        }
    }
}
