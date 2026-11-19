package tech.corelink.pacify.data

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

/** In-memory ProgressStore for unit tests and previews. Same StateFlow contract, no Android storage. */
class InMemoryProgressStore : ProgressStoreDelegate {
    private val _completed = MutableStateFlow<Set<String>>(emptySet())
    private val _lastAccessed = MutableStateFlow<String?>(null)

    override val completedTopicIds: StateFlow<Set<String>> = _completed
    override val lastAccessedTopicId: StateFlow<String?> = _lastAccessed

    override fun markAccessed(topicId: String) {
        _lastAccessed.value = topicId
    }

    override fun setCompleted(topicId: String, completed: Boolean) {
        val next = _completed.value.toMutableSet()
        if (completed) next.add(topicId) else next.remove(topicId)
        _completed.value = next.toSet()
    }

    override fun isCompleted(topicId: String): Boolean = topicId in _completed.value
}
