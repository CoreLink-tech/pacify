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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.ArrowForward
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.RadioButtonUnchecked
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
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
import tech.corelink.pacify.ui.markdown.MarkdownContent
import tech.corelink.pacify.ui.theme.PacifyMutedForeground
import tech.corelink.pacify.ui.theme.PacifyPrimary
import tech.corelink.pacify.ui.viewmodel.TopicUiState
import tech.corelink.pacify.ui.viewmodel.TopicViewModel

/**
 * Topic reader (web: /topics/[topicId]). Renders the lecture summary as
 * pre-wrapped text (matching the web page), with mark-complete toggle
 * and prev/next topic navigation. Practice entry point is shown as a
 * disabled state until the CBT backend is reachable from Android.
 */
@Composable
fun TopicScreen(
    topicId: String,
    progressStore: ProgressStore,
    onBack: () -> Unit,
    onTopicClick: (topicId: String) -> Unit,
    modifier: Modifier = Modifier,
    api: MobileApiClient? = null,
    onPractice: (topicId: String) -> Unit = {}
) {
    val viewModel: TopicViewModel = viewModel(factory = TopicViewModel.factory(progressStore, topicId, api))
    val state by viewModel.state.collectAsStateWithLifecycle()
    when (val s = state) {
        TopicUiState.Loading -> Box(modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator(color = PacifyPrimary)
        }
        is TopicUiState.NotFound -> Box(modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            Text("Topic not found", fontSize = 16.sp, color = PacifyMutedForeground)
        }
        is TopicUiState.Ready -> TopicContent(s, viewModel, onBack, onTopicClick, { onPractice(topicId) }, modifier)
    }
}

@Composable
private fun TopicContent(
    state: TopicUiState.Ready,
    viewModel: TopicViewModel,
    onBack: () -> Unit,
    onTopicClick: (topicId: String) -> Unit,
    onPracticeClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier.fillMaxSize().verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 16.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) {
                Icon(Icons.Filled.ArrowBack, contentDescription = "Back", tint = PacifyMutedForeground)
            }
            Text(
                "${state.courseCode} · ${state.courseTitle}",
                fontSize = 13.sp, color = PacifyMutedForeground,
                modifier = Modifier.weight(1f)
            )
        }
        Spacer(Modifier.height(8.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier.clip(RoundedCornerShape(6.dp)).background(MaterialTheme.colorScheme.surfaceVariant)
                    .padding(horizontal = 8.dp, vertical = 4.dp)
            ) {
                Text(state.courseCode, fontWeight = FontWeight.SemiBold, fontSize = 12.sp, color = PacifyPrimary)
            }
            Spacer(Modifier.width(8.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.Schedule, contentDescription = null, tint = PacifyMutedForeground, modifier = Modifier.size(14.dp))
                Spacer(Modifier.width(4.dp))
                Text("${state.topic.estimatedMinutes} min read", fontSize = 12.sp, color = PacifyMutedForeground)
            }
            Spacer(Modifier.weight(1f))
            Icon(
                if (state.isCompleted) Icons.Filled.CheckCircle else Icons.Filled.RadioButtonUnchecked,
                contentDescription = if (state.isCompleted) "Completed" else "Not completed",
                tint = if (state.isCompleted) PacifyPrimary else PacifyMutedForeground,
                modifier = Modifier.size(20.dp)
            )
        }
        Spacer(Modifier.height(8.dp))
        Text(state.topic.title, fontSize = 26.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onBackground)
        Spacer(Modifier.height(6.dp))
        Text(state.topic.description, fontSize = 14.sp, color = PacifyMutedForeground)
        Spacer(Modifier.height(16.dp))

        if (state.materialBody != null) {
            Card(
                shape = RoundedCornerShape(12.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = BorderStroke(1.dp, PacifyBorder)
            ) {
                Column(Modifier.fillMaxWidth().padding(20.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Filled.MenuBook, contentDescription = null, tint = PacifyPrimary, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(8.dp))
                        Text(state.materialTitle ?: "Lecture summary", fontWeight = FontWeight.Medium, fontSize = 14.sp)
                    }
                    Spacer(Modifier.height(12.dp))
                    MarkdownContent(state.materialBody)
                }
            }
        } else {
            Card(
                shape = RoundedCornerShape(12.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = BorderStroke(1.dp, PacifyBorder)
            ) {
                Column(Modifier.fillMaxWidth().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(Icons.Filled.MenuBook, contentDescription = null, tint = PacifyMutedForeground, modifier = Modifier.size(32.dp))
                    Spacer(Modifier.height(10.dp))
                    Text("Lecture summary not published yet", fontWeight = FontWeight.Medium, fontSize = 15.sp)
                    Spacer(Modifier.height(4.dp))
                    Text(
                        "Check back once the academic team publishes material for this topic.",
                        fontSize = 13.sp, color = PacifyMutedForeground
                    )
                }
            }
        }

        Spacer(Modifier.height(20.dp))
        Button(
            onClick = { viewModel.toggleComplete() },
            shape = RoundedCornerShape(8.dp),
            colors = ButtonDefaults.buttonColors(containerColor = PacifyPrimary),
            modifier = Modifier.fillMaxWidth()
        ) {
            Icon(
                if (state.isCompleted) Icons.Filled.CheckCircle else Icons.Filled.RadioButtonUnchecked,
                contentDescription = null, modifier = Modifier.size(18.dp)
            )
            Spacer(Modifier.width(8.dp))
            Text(if (state.isCompleted) "Completed · tap to undo" else "Mark as complete")
        }
        Spacer(Modifier.height(12.dp))

        OutlinedButton(
            onClick = onPracticeClick,
            enabled = true,
            shape = RoundedCornerShape(8.dp),
            border = BorderStroke(1.dp, PacifyBorder),
            modifier = Modifier.fillMaxWidth()
        ) {
            Text("Practice questions", color = PacifyPrimary)
        }
        Spacer(Modifier.height(24.dp))

        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            PrevNextLink(state.prev, onTopicClick, isPrev = true)
            Spacer(Modifier.weight(1f))
            PrevNextLink(state.next, onTopicClick, isPrev = false)
        }
        Spacer(Modifier.height(24.dp))
    }
}

@Composable
private fun PrevNextLink(topic: Topic?, onTopicClick: (topicId: String) -> Unit, isPrev: Boolean) {
    if (topic == null) return
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier.clickable { onTopicClick(topic.id) }.padding(4.dp)
    ) {
        if (isPrev) {
            Icon(Icons.Filled.ArrowBack, contentDescription = null, tint = PacifyMutedForeground, modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(4.dp))
        }
        Text(topic.title, fontSize = 13.sp, color = PacifyMutedForeground)
        if (!isPrev) {
            Spacer(Modifier.width(4.dp))
            Icon(Icons.Filled.ArrowForward, contentDescription = null, tint = PacifyMutedForeground, modifier = Modifier.size(16.dp))
        }
    }
}
