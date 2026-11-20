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
import tech.corelink.pacify.data.Course
import tech.corelink.pacify.data.CourseProgress
import tech.corelink.pacify.data.MobileApiClient
import tech.corelink.pacify.data.ProgressStoreDelegate
import tech.corelink.pacify.data.Topic
import tech.corelink.pacify.data.isDone
import tech.corelink.pacify.data.progressFor
import tech.corelink.pacify.data.toDomain

sealed interface CourseUiState {
    data object Loading : CourseUiState
    data class Ready(
        val course: Course,
        val progress: CourseProgress,
        val topics: List<Topic>,
        val completedTopicIds: Set<String>
    ) : CourseUiState
    data class NotFound(val courseId: String) : CourseUiState
}

/**
 * Mirrors getCourseWithTopics: course detail + published topics + progress.
 * When a client is provided the server course is loaded first and its
 * topics carry server completion; local completion ids are merged in the
 * same way as the web app merges topicProgress rows. The seeded catalog
 * is the offline/guest fallback.
 */
class CourseViewModel(
    private val store: ProgressStoreDelegate,
    private val courseId: String,
    private val api: MobileApiClient? = null
) : ViewModel() {

    private val _state = MutableStateFlow<CourseUiState>(CourseUiState.Loading)
    val state: StateFlow<CourseUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch { load() }

        store.completedTopicIds
            .onEach { refresh(it) }
            .launchIn(viewModelScope)
    }

    private var remote: CourseDetailData? = null

    private data class CourseDetailData(
        val course: Course,
        val serverDone: Set<String>
    )

    private suspend fun load() {
        val client = api
        if (client != null) {
            try {
                val detail = client.courseDetail(courseId)
                val topics = detail.topics.sortedBy { it.order }
                    .map { it.toDomain(courseId = detail.course.id) }
                remote = CourseDetailData(
                    course = detail.course.toDomain(topics = topics),
                    serverDone = detail.topics.filter { it.isDone(emptySet()) }.map { it.id }.toSet()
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
        val course = data?.course ?: if (api == null) Catalog.courseById(courseId) else null
        if (course == null) {
            _state.value = CourseUiState.NotFound(courseId)
            return
        }
        val serverDone = data?.serverDone ?: emptySet()
        val merged = localCompleted + serverDone
        val progress = progressFor(course, merged)
        _state.value = CourseUiState.Ready(
            course = course,
            progress = progress,
            topics = course.topics.sortedBy { it.order },
            completedTopicIds = merged
        )
    }

    companion object {
        fun factory(store: ProgressStoreDelegate, courseId: String, api: MobileApiClient? = null): ViewModelProvider.Factory =
            object : ViewModelProvider.Factory {
                @Suppress("UNCHECKED_CAST")
                override fun <T : ViewModel> create(modelClass: Class<T>): T =
                    CourseViewModel(store, courseId, api) as T
            }
    }
}
