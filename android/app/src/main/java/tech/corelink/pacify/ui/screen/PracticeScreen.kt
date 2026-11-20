package tech.corelink.pacify.ui.screen

import android.os.SystemClock
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch
import tech.corelink.pacify.data.MobileApiClient
import tech.corelink.pacify.data.PracticeResult
import tech.corelink.pacify.data.PracticeSet
import tech.corelink.pacify.data.friendlyError
import tech.corelink.pacify.ui.theme.PacifyDestructive
import tech.corelink.pacify.ui.theme.PacifyMutedForeground
import tech.corelink.pacify.ui.theme.PacifySuccess

/**
 * Topic practice: answer, submit, then review with correct answers and
 * explanations. Correctness only arrives from the server after grading.
 */
@Composable
fun PracticeScreen(api: MobileApiClient?, topicId: String, onBack: () -> Unit) {
    var set by remember { mutableStateOf<PracticeSet?>(null) }
    var result by remember { mutableStateOf<PracticeResult?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    val answers = remember { mutableStateMapOf<String, String>() }
    val startedAt = remember { SystemClock.elapsedRealtime() }
    val scope = rememberCoroutineScope()

    LaunchedEffect(topicId) {
        if (api == null) { error = "Sign in to practice."; return@LaunchedEffect }
        try { set = api.practice(topicId) } catch (e: Exception) { error = friendlyError(e) }
    }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        OutlinedButton(onClick = onBack) { Text("Back") }
        val r = result
        val s = set
        error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        when {
            r != null -> {
                Text("${"%.0f".format(r.percentage)}%", fontSize = 40.sp, fontWeight = FontWeight.Bold)
                Text("${r.correctCount} of ${r.totalQuestions} correct", color = PacifyMutedForeground)
                r.review.forEachIndexed { i, item ->
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text("${i + 1}. ${item.questionText}", fontWeight = FontWeight.Medium)
                        item.options.forEach { o ->
                            val color = when {
                                o.isCorrect -> PacifySuccess
                                o.id == item.selectedOptionId -> PacifyDestructive
                                else -> PacifyMutedForeground
                            }
                            val mark = when {
                                o.isCorrect -> "Correct: "
                                o.id == item.selectedOptionId -> "Your answer: "
                                else -> ""
                            }
                            Text(mark + o.text, color = color, fontSize = 14.sp)
                        }
                        item.explanation?.takeIf { it.isNotBlank() }?.let {
                            Text(it, color = PacifyMutedForeground, fontSize = 13.sp)
                        }
                    }
                }
            }
            s == null -> if (error == null) Text("Loading questions...", color = PacifyMutedForeground)
            s.questions.isEmpty() -> Text("No practice questions for this topic yet.", color = PacifyMutedForeground)
            else -> {
                Text(s.topicTitle, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                s.questions.forEachIndexed { i, q ->
                    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text("${i + 1}. ${q.text}", fontWeight = FontWeight.Medium)
                        q.options.sortedBy { it.order }.forEach { o ->
                            Row(
                                Modifier.fillMaxWidth().clickable { answers[q.id] = o.id },
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                RadioButton(selected = answers[q.id] == o.id, onClick = { answers[q.id] = o.id })
                                Text(o.text)
                            }
                        }
                    }
                }
                Button(
                    enabled = !busy && answers.isNotEmpty(),
                    modifier = Modifier.fillMaxWidth(),
                    onClick = {
                        busy = true; error = null
                        scope.launch {
                            try {
                                val secs = ((SystemClock.elapsedRealtime() - startedAt) / 1000).toInt()
                                result = api!!.submitPractice(topicId, answers.toMap(), secs)
                            } catch (e: Exception) {
                                error = friendlyError(e)
                            } finally { busy = false }
                        }
                    }
                ) { Text(if (busy) "Submitting..." else "Submit (${answers.size}/${s.questions.size})") }
            }
        }
    }
}
