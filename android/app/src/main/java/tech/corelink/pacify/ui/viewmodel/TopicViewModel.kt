package tech.corelink.pacify.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.launch
import tech.corelink.pacify.data.ApiException
import tech.corelink.pacify.data.Catalog
import tech.corelink.pacify.data.LectureContent
import tech.corelink.pacify.data.MobileApiClient
import tech.corelink.pacify.data.ProgressStoreDelegate
import tech.corelink.pacify.data.toDomain
import tech.corelink.pacify.data.Topic
import tech.corelink.pacify.data.toDomain

sealed interface TopicUiState {
    data object Loading : TopicUiState
    data class Ready(
        val topic: Topic,
        val courseCode: String,
        val courseTitle: String,
        val materialTitle: String?,
        val materialBody: String?,
        val isCompleted: Boolean,
        val prev: Topic?,
        val next: Topic?
    ) : TopicUiState
    data class NotFound(val topicId: String) : TopicUiState
}

/**
 * Mirrors getTopicForStudent + recordTopicAccess + markTopicComplete.
 * Opening a topic records last-accessed locally and, when online, the
 * server records access itself on the topic read. Completion toggles the
 * local store first (immediate UI) and then syncs to the server
 * best-effort. A topic is completed when the local store or the server
 * says so. The seeded catalog is the offline/guest fallback.
 */
class TopicViewModel(
    private val store: ProgressStoreDelegate,
    private val topicId: String,
    private val api: MobileApiClient? = null
) : ViewModel() {

    private val _state = MutableStateFlow<TopicUiState>(TopicUiState.Loading)
    val state: StateFlow<TopicUiState> = _state.asStateFlow()

    init {
        store.markAccessed(topicId)
        viewModelScope.launch { load() }

        store.completedTopicIds
            .onEach { refresh(it) }
            .launchIn(viewModelScope)
    }

    private var remote: RemoteTopic? = null

    private data class RemoteTopic(
        val topic: Topic,
        val courseCode: String,
        val courseTitle: String,
        val materialTitle: String?,
        val materialBody: String?,
        val serverDone: Boolean,
        val prev: Topic?,
        val next: Topic?
    )

    private suspend fun load() {
        val client = api
        if (client != null) {
            try {
                val detail = client.topic(topicId)
                remote = RemoteTopic(
                    topic = detail.topic.toDomain(courseId = detail.courseId ?: ""),
                    courseCode = detail.courseCode ?: "",
                    courseTitle = detail.courseTitle ?: "",
                    materialTitle = detail.material?.title ?: detail.topic.title,
                    materialBody = detail.material?.content ?: "Lecture notes for this topic are not available yet.",
                    serverDone = detail.isCompleted,
                    prev = detail.prev?.toDomain(courseId = detail.courseId ?: ""),
                    next = detail.next?.toDomain(courseId = detail.courseId ?: "")
                )
            } catch (_: ApiException) {
                remote = null
            } catch (_: Exception) {
                remote = null
            }
        }
        refresh(store.completedTopicIds.value)
    }

    private fun refresh(localCompleted: Set<String>) {
        val data = remote
        if (data != null) {
            _state.value = TopicUiState.Ready(
                topic = data.topic,
                courseCode = data.courseCode,
                courseTitle = data.courseTitle,
                materialTitle = data.materialTitle,
                materialBody = data.materialBody,
                isCompleted = (topicId in localCompleted) || data.serverDone,
                prev = data.prev,
                next = data.next
            )
            return
        }
        if (api != null) {
            _state.value = TopicUiState.NotFound(topicId)
            return
        }
        val topic = Catalog.topicById(topicId)
        if (topic == null) {
            _state.value = TopicUiState.NotFound(topicId)
            return
        }
        val course = Catalog.courseById(topic.courseId)
        _state.value = TopicUiState.Ready(
            topic = topic,
            courseCode = course?.code ?: "",
            courseTitle = course?.title ?: "",
            materialTitle = Catalog.materialTitleFor(topicId),
            materialBody = LectureContent.bodyFor(topicId),
            isCompleted = topicId in localCompleted,
            prev = Catalog.prevTopic(topicId),
            next = Catalog.nextTopic(topicId)
        )
    }

    fun toggleComplete() {
        val nowCompleted = !store.isCompleted(topicId)
        store.setCompleted(topicId, nowCompleted)
        // Best-effort server sync; local store stays the source of truth.
        if (nowCompleted) {
            viewModelScope.launch {
                try {
                    api?.completeTopic(topicId)
                } catch (_: Exception) {
                    // Offline or signed out: progress is kept locally.
                }
            }
        }
    }

    companion object {
        fun factory(store: ProgressStoreDelegate, topicId: String, api: MobileApiClient? = null): ViewModelProvider.Factory =
            object : ViewModelProvider.Factory {
                @Suppress("UNCHECKED_CAST")
                override fun <T : ViewModel> create(modelClass: Class<T>): T =
                    TopicViewModel(store, topicId, api) as T
            }
    }
}
