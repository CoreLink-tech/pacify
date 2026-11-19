package tech.corelink.pacify.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import tech.corelink.pacify.data.Catalog
import tech.corelink.pacify.data.Course
import tech.corelink.pacify.data.CourseProgress
import tech.corelink.pacify.data.ProgressStoreDelegate
import tech.corelink.pacify.data.Topic
import tech.corelink.pacify.data.progressFor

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

/** Mirrors getCourseWithTopics: course detail + published topics + progress. */
class CourseViewModel(
    private val store: ProgressStoreDelegate,
    private val courseId: String
) : ViewModel() {
    val state: StateFlow<CourseUiState> = store.completedTopicIds.map { completed ->
        val course = Catalog.courseById(courseId)
        if (course == null) {
            CourseUiState.NotFound(courseId)
        } else {
            CourseUiState.Ready(
                course = course,
                progress = progressFor(course, completed),
                topics = course.topics.sortedBy { it.order },
                completedTopicIds = completed
            )
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), CourseUiState.Loading)

    companion object {
        fun factory(store: ProgressStoreDelegate, courseId: String): ViewModelProvider.Factory =
            object : ViewModelProvider.Factory {
                @Suppress("UNCHECKED_CAST")
                override fun <T : ViewModel> create(modelClass: Class<T>): T =
                    CourseViewModel(store, courseId) as T
            }
    }
}
