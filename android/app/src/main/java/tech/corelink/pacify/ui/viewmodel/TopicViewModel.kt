package tech.corelink.pacify.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import tech.corelink.pacify.data.Catalog
import tech.corelink.pacify.data.LectureContent
import tech.corelink.pacify.data.ProgressStoreDelegate
import tech.corelink.pacify.data.Topic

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
 * Mirrors getTopicForStudent + recordTopicAccess + markTopicComplete:
 * opening a topic records last-accessed locally; the reader toggles
 * completion locally until the web backend is reachable from Android.
 */
class TopicViewModel(
    private val store: ProgressStoreDelegate,
    private val topicId: String
) : ViewModel() {
    val state: StateFlow<TopicUiState> = store.completedTopicIds.map { completed ->
        val topic = Catalog.topicById(topicId)
        if (topic == null) {
            TopicUiState.NotFound(topicId)
        } else {
            val course = Catalog.courseById(topic.courseId)
            TopicUiState.Ready(
                topic = topic,
                courseCode = course?.code ?: "",
                courseTitle = course?.title ?: "",
                materialTitle = Catalog.materialTitleFor(topicId),
                materialBody = LectureContent.bodyFor(topicId),
                isCompleted = topicId in completed,
                prev = Catalog.prevTopic(topicId),
                next = Catalog.nextTopic(topicId)
            )
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), TopicUiState.Loading)

    init {
        store.markAccessed(topicId)
    }

    fun toggleComplete() {
        store.setCompleted(topicId, !store.isCompleted(topicId))
    }

    companion object {
        fun factory(store: ProgressStoreDelegate, topicId: String): ViewModelProvider.Factory =
            object : ViewModelProvider.Factory {
                @Suppress("UNCHECKED_CAST")
                override fun <T : ViewModel> create(modelClass: Class<T>): T =
                    TopicViewModel(store, topicId) as T
            }
    }
}
