package tech.corelink.pacify.ui.screen

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.RadioButtonUnchecked
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import tech.corelink.pacify.data.MobileApiClient
import tech.corelink.pacify.data.ProgressStore
import tech.corelink.pacify.data.Topic
import tech.corelink.pacify.ui.theme.PacifyBorder
import tech.corelink.pacify.ui.theme.PacifyMutedForeground
import tech.corelink.pacify.ui.theme.PacifyPrimary
import tech.corelink.pacify.ui.viewmodel.CourseUiState
import tech.corelink.pacify.ui.viewmodel.CourseViewModel

/**
 * Course detail (web: /courses/[courseId]). Shows course header, progress
 * bar and the course's published topics; tapping a topic opens the reader.
 */
@Composable
fun CourseScreen(
    courseId: String,
    progressStore: ProgressStore,
    onBack: () -> Unit,
    onTopicClick: (topicId: String) -> Unit,
    modifier: Modifier = Modifier,
    api: MobileApiClient? = null
) {
    val viewModel: CourseViewModel = viewModel(factory = CourseViewModel.factory(progressStore, courseId, api))
    val state by viewModel.state.collectAsStateWithLifecycle()
    when (val s = state) {
        CourseUiState.Loading -> Box(modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator(color = PacifyPrimary)
        }
        is CourseUiState.NotFound -> Box(modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text("Course not found", fontSize = 16.sp, color = PacifyMutedForeground)
                Spacer(Modifier.height(8.dp))
                Text("This course is not in the offline library.", fontSize = 13.sp, color = PacifyMutedForeground)
                Spacer(Modifier.height(12.dp))
                BackLink(onBack)
            }
        }
        is CourseUiState.Ready -> CourseContent(s, onBack, onTopicClick, modifier)
    }
}

@Composable
private fun CourseContent(
    state: CourseUiState.Ready,
    onBack: () -> Unit,
    onTopicClick: (topicId: String) -> Unit,
    modifier: Modifier = Modifier
) {
    LazyColumn(modifier = modifier.fillMaxSize().padding(horizontal = 16.dp, vertical = 16.dp)) {
        item {
            BackLink(onBack)
            Spacer(Modifier.height(12.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier.clip(RoundedCornerShape(6.dp)).background(MaterialTheme.colorScheme.surfaceVariant)
                        .padding(horizontal = 8.dp, vertical = 4.dp)
                ) {
                    Text(state.course.code, fontWeight = FontWeight.SemiBold, fontSize = 12.sp, color = PacifyPrimary)
                }
                Spacer(Modifier.width(8.dp))
                Text("${state.course.creditUnits} units", fontSize = 12.sp, color = PacifyMutedForeground)
            }
            Spacer(Modifier.height(8.dp))
            Text(state.course.title, fontSize = 24.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onBackground)
            state.course.description?.let {
                Spacer(Modifier.height(6.dp))
                Text(it, fontSize = 14.sp, color = PacifyMutedForeground)
            }
            if (state.topics.isNotEmpty()) {
                Spacer(Modifier.height(16.dp))
                Text(
                    "${state.progress.completed} of ${state.progress.total} topics completed · ${state.progress.percent}%",
                    fontSize = 13.sp, color = PacifyMutedForeground
                )
                Spacer(Modifier.height(8.dp))
                LinearProgressIndicator(
                    progress = { state.progress.percent / 100f },
                    modifier = Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(3.dp)),
                    color = PacifyPrimary,
                    trackColor = PacifyBorder
                )
            }
            Spacer(Modifier.height(24.dp))
            Text("Topics", fontSize = 18.sp, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(12.dp))
        }
        if (state.topics.isEmpty()) {
            item {
                Card(
                    shape = RoundedCornerShape(12.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    border = BorderStroke(1.dp, PacifyBorder)
                ) {
                    Column(Modifier.fillMaxWidth().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                        Text("No topics published yet", fontWeight = FontWeight.Medium, fontSize = 15.sp)
                        Spacer(Modifier.height(4.dp))
                        Text(
                            "Check back once the academic team publishes material for this course.",
                            fontSize = 13.sp, color = PacifyMutedForeground
                        )
                    }
                }
            }
        }
        items(state.topics) { topic ->
            TopicRow(topic, completed = topic.id in state.completedTopicIds) { onTopicClick(topic.id) }
            Spacer(Modifier.height(10.dp))
        }
    }
}

@Composable
private fun TopicRow(topic: Topic, completed: Boolean, onClick: () -> Unit) {
    Card(
        modifier = Modifier.fillMaxWidth().clickable(onClick = onClick),
        shape = RoundedCornerShape(12.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
        border = BorderStroke(1.dp, PacifyBorder)
    ) {
        Row(Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(
                if (completed) Icons.Filled.CheckCircle else Icons.Filled.RadioButtonUnchecked,
                contentDescription = if (completed) "Completed" else "Not started",
                tint = if (completed) PacifyPrimary else PacifyMutedForeground,
                modifier = Modifier.size(22.dp)
            )
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(topic.title, fontWeight = FontWeight.SemiBold, fontSize = 15.sp, color = MaterialTheme.colorScheme.onBackground)
                Spacer(Modifier.height(4.dp))
                Text(topic.description, fontSize = 13.sp, color = PacifyMutedForeground)
                Spacer(Modifier.height(6.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.Schedule, contentDescription = null, tint = PacifyMutedForeground, modifier = Modifier.size(14.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("${topic.estimatedMinutes} min read", fontSize = 12.sp, color = PacifyMutedForeground)
                }
            }
        }
    }
}

@Composable
internal fun BackLink(onBack: () -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        IconButton(onClick = onBack) {
            Icon(Icons.Filled.ArrowBack, contentDescription = "Back", tint = PacifyMutedForeground)
        }
        Text("Back", fontSize = 14.sp, color = PacifyMutedForeground)
    }
}
