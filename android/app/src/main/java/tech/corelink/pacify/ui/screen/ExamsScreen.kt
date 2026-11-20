package tech.corelink.pacify.ui.screen

import android.os.SystemClock
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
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
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import tech.corelink.pacify.data.ApiExam
import tech.corelink.pacify.data.AttemptResult
import tech.corelink.pacify.data.ExamHistoryItem
import tech.corelink.pacify.data.ExamStart
import tech.corelink.pacify.data.MobileApiClient
import tech.corelink.pacify.data.friendlyError
import tech.corelink.pacify.ui.theme.PacifyDestructive
import tech.corelink.pacify.ui.theme.PacifyMutedForeground
import tech.corelink.pacify.ui.theme.PacifyPrimary
import tech.corelink.pacify.ui.theme.PacifySuccess
import java.text.SimpleDateFormat
import java.util.Locale
import java.util.TimeZone

private sealed interface ExamStage {
    data object List : ExamStage
    data class Taking(val exam: ExamStart, val totalSeconds: Long) : ExamStage
    data class Done(val result: AttemptResult) : ExamStage
}

/** Parses the server's ISO timestamps (works on API 24, no java.time needed). */
private fun parseIsoMillis(s: String?): Long? {
    if (s == null) return null
    val patterns = listOf("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", "yyyy-MM-dd'T'HH:mm:ss'Z'")
    for (p in patterns) {
        try {
            val f = SimpleDateFormat(p, Locale.US)
            f.timeZone = TimeZone.getTimeZone("UTC")
            return f.parse(s)?.time
        } catch (_: Exception) { }
    }
    return null
}

/**
 * Exams: list + history, timed attempt, result.
 * The time limit comes from the server (deadlineAt minus startedAt, both
 * server timestamps), then counts down on the device's monotonic clock, so a
 * wrong phone clock cannot extend or cut the exam. The server still enforces
 * the real deadline when the answers are submitted.
 */
@Composable
fun ExamsScreen(api: MobileApiClient?) {
    var stage by remember { mutableStateOf<ExamStage>(ExamStage.List) }
    when (val s = stage) {
        is ExamStage.List -> ExamListView(api, onStarted = { e, secs -> stage = ExamStage.Taking(e, secs) })
        is ExamStage.Taking -> ExamTakingView(api, s.exam, s.totalSeconds, onFinished = { stage = ExamStage.Done(it) })
        is ExamStage.Done -> ExamResultView(s.result, onBack = { stage = ExamStage.List })
    }
}

@Composable
private fun ExamListView(api: MobileApiClient?, onStarted: (ExamStart, Long) -> Unit) {
    var exams by remember { mutableStateOf<kotlin.collections.List<ApiExam>?>(null) }
    var history by remember { mutableStateOf<kotlin.collections.List<ExamHistoryItem>>(emptyList()) }
    var error by remember { mutableStateOf<String?>(null) }
    var busyId by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(api) {
        if (api == null) { error = "Sign in to see exams."; return@LaunchedEffect }
        try { exams = api.exams() } catch (e: Exception) { error = friendlyError(e) }
        try { history = api.examHistory() } catch (_: Exception) { }
    }

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Exams", fontSize = 24.sp, fontWeight = FontWeight.Bold)
        error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        if (exams == null && error == null) Text("Loading...", color = PacifyMutedForeground)
        exams?.let { list ->
            if (list.isEmpty()) Text("No exams are open right now.", color = PacifyMutedForeground)
            list.forEach { ex ->
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(ex.title, fontWeight = FontWeight.SemiBold)
                        val meta = listOfNotNull(
                            (ex.durationMinutes ?: ex.timeLimitMinutes)?.let { "$it min" },
                            ex.totalQuestions?.let { "$it questions" }
                        ).joinToString("  |  ")
                        if (meta.isNotBlank()) Text(meta, color = PacifyMutedForeground, fontSize = 13.sp)
                        Button(
                            enabled = busyId == null && api != null,
                            onClick = {
                                busyId = ex.id; error = null
                                scope.launch {
                                    try {
                                        val start = api!!.startExam(ex.id)
                                        val a = start.attempt
                                        val st = parseIsoMillis(a.startedAt)
                                        val dl = parseIsoMillis(a.deadlineAt)
                                        val total = if (st != null && dl != null) (dl - st) / 1000
                                        else ((ex.durationMinutes ?: ex.timeLimitMinutes ?: 60) * 60).toLong()
                                        onStarted(start, total.coerceAtLeast(1))
                                    } catch (e: Exception) {
                                        error = friendlyError(e)
                                    } finally { busyId = null }
                                }
                            }
                        ) { Text(if (busyId == ex.id) "Starting..." else "Start exam") }
                    }
                }
            }
        }
        if (history.isNotEmpty()) {
            Spacer(Modifier.height(8.dp))
            Text("Past attempts", fontSize = 18.sp, fontWeight = FontWeight.SemiBold)
            history.forEach { h ->
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text(h.examTitle ?: "Exam", modifier = Modifier.weight(1f))
                    Text(h.percentage?.let { "${"%.0f".format(it)}%" } ?: (h.status ?: ""), color = PacifyMutedForeground)
                }
            }
        }
    }
}

@Composable
private fun ExamTakingView(api: MobileApiClient?, exam: ExamStart, totalSeconds: Long, onFinished: (AttemptResult) -> Unit) {
    val answers = remember { mutableStateMapOf<String, String>() }
    var index by remember { mutableStateOf(0) }
    var remaining by remember { mutableStateOf(totalSeconds) }
    var submitting by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()
    val startedAt = remember { SystemClock.elapsedRealtime() }
    val questions = exam.questions.sortedBy { it.order }

    fun submit(auto: Boolean) {
        if (submitting) return
        submitting = true; error = null
        scope.launch {
            try {
                onFinished(api!!.submitExam(exam.attempt.id, answers.toMap(), auto))
            } catch (e: Exception) {
                error = friendlyError(e); submitting = false
            }
        }
    }

    LaunchedEffect(Unit) {
        while (remaining > 0) {
            delay(1000)
            remaining = (totalSeconds - (SystemClock.elapsedRealtime() - startedAt) / 1000).coerceAtLeast(0)
        }
        submit(auto = true)
    }

    if (questions.isEmpty()) {
        Column(Modifier.padding(20.dp)) { Text("This exam has no questions.") }
        return
    }
    val q = questions[index.coerceIn(0, questions.lastIndex)]

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Text("Question ${index + 1} of ${questions.size}", color = PacifyMutedForeground)
            Text(
                "%02d:%02d".format(remaining / 60, remaining % 60),
                fontWeight = FontWeight.Bold, fontSize = 20.sp,
                color = if (remaining < 60) PacifyDestructive else PacifyPrimary
            )
        }
        Text(q.text, fontSize = 17.sp, fontWeight = FontWeight.Medium)
        q.options.sortedBy { it.order }.forEach { o ->
            Row(
                Modifier.fillMaxWidth().clickable { answers[q.id] = o.id },
                verticalAlignment = Alignment.CenterVertically
            ) {
                RadioButton(selected = answers[q.id] == o.id, onClick = { answers[q.id] = o.id })
                Text(o.text)
            }
        }
        error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            OutlinedButton(enabled = index > 0 && !submitting, onClick = { index-- }, modifier = Modifier.weight(1f)) { Text("Back") }
            if (index < questions.lastIndex) {
                Button(enabled = !submitting, onClick = { index++ }, modifier = Modifier.weight(1f)) { Text("Next") }
            } else {
                Button(enabled = !submitting, onClick = { submit(auto = false) }, modifier = Modifier.weight(1f)) {
                    Text(if (submitting) "Submitting..." else "Submit")
                }
            }
        }
        Text("Answered ${answers.size} of ${questions.size}", color = PacifyMutedForeground, fontSize = 13.sp)
    }
}

@Composable
private fun ExamResultView(r: AttemptResult, onBack: () -> Unit) {
    Column(Modifier.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.spacedBy(12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Spacer(Modifier.height(24.dp))
        Text(r.percentage?.let { "${"%.0f".format(it)}%" } ?: "Submitted", fontSize = 48.sp, fontWeight = FontWeight.Bold)
        when (r.passed) {
            true -> Text("Passed", color = PacifySuccess, fontWeight = FontWeight.SemiBold)
            false -> Text("Not passed", color = PacifyDestructive, fontWeight = FontWeight.SemiBold)
            null -> {}
        }
        if (r.correctCount != null && r.totalQuestions != null) {
            Text("${r.correctCount} of ${r.totalQuestions} correct", color = PacifyMutedForeground)
        }
        Button(onClick = onBack) { Text("Back to exams") }
    }
}
