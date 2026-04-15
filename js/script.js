/**
 * HNG Stage 1a - Advanced Todo Card Component
 * Features:
 * - Edit mode with form (Stage 1a)
 * - Status transitions synced with checkbox (Stage 1a)
 * - Priority indicator (Stage 1a)
 * - Expand/Collapse behavior (Stage 1a)
 * - Overdue indicator (Stage 1a)
 * - Granular time updates (every 30 seconds)
 * - All Stage 0 testids preserved
 */

// ============================================
// STATE MANAGEMENT
// ============================================
let todoState = {
    title: 'Complete HNG Stage 1a Frontend Task',
    description: 'Build a fully accessible, production-ready advanced todo card component with editing capabilities, status transitions, priority changes, expand/collapse behavior, dynamic time handling with granular updates (minutes, hours, days), and complete keyboard navigation support. This description is intentionally long to demonstrate the expand/collapse functionality that triggers when content exceeds a certain length.',
    priority: 'High',
    status: 'Pending',
    dueDate: new Date('2026-04-20T18:00:00.000Z'),
    isComplete: false
};

let editModeState = {
    isActive: false,
    originalTitle: '',
    originalDescription: '',
    originalPriority: '',
    originalDueDate: null,
    originalStatus: '',
    originalIsComplete: false
};

let timeUpdateInterval = null;

// DOM Elements
let viewMode, editMode;
let todoTitle, todoDescription, priorityBadge, priorityIndicator, statusControl;
let dueDateDisplay, timeRemainingElement, overdueIndicator;
let checkbox, editButton, deleteButton, saveButton, cancelButton;
let expandToggle, collapsibleContainer;
let liveRegion;
let editTitleInput, editDescriptionInput, editPrioritySelect, editDueDateInput;

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Format due date for display
 */
function formatDueDate(date) {
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'UTC',
        timeZoneName: 'short'
    });
}

/**
 * Format datetime-local input value from Date object
 */
function formatDateTimeLocal(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getUTCHours()).padStart(2, '0');
    const minutes = String(date.getUTCMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
}

/**
 * Calculate granular time remaining with minute precision
 */
function calculateTimeRemaining(dueDate, isTaskCompleted = false) {
    if (isTaskCompleted) {
        return { text: 'Completed', type: 'completed' };
    }
    
    const now = new Date();
    const diffMs = dueDate - now;
    
    if (diffMs <= 0) {
        const overdueMs = Math.abs(diffMs);
        const overdueMinutes = Math.floor(overdueMs / (1000 * 60));
        const overdueHours = Math.floor(overdueMs / (1000 * 60 * 60));
        const overdueDays = Math.floor(overdueMs / (1000 * 60 * 60 * 24));
        
        if (overdueMinutes < 60) {
            return {
                text: `Overdue by ${overdueMinutes} minute${overdueMinutes !== 1 ? 's' : ''}`,
                type: 'overdue'
            };
        } else if (overdueHours < 24) {
            return {
                text: `Overdue by ${overdueHours} hour${overdueHours !== 1 ? 's' : ''}`,
                type: 'overdue'
            };
        } else {
            return {
                text: `Overdue by ${overdueDays} day${overdueDays !== 1 ? 's' : ''}`,
                type: 'overdue'
            };
        }
    }
    
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const diffWeeks = Math.floor(diffDays / 7);
    
    if (diffMinutes <= 5) {
        return { text: 'Due now!', type: 'urgent' };
    }
    
    if (diffMinutes < 60) {
        return {
            text: `Due in ${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''}`,
            type: 'urgent'
        };
    }
    
    if (diffHours < 24) {
        if (diffHours === 1) {
            return { text: 'Due in 1 hour', type: 'urgent' };
        }
        return { text: `Due in ${diffHours} hours`, type: 'urgent' };
    }
    
    if (diffDays === 1) {
        return { text: 'Due tomorrow', type: 'normal' };
    }
    
    if (diffDays < 7) {
        return { text: `Due in ${diffDays} days`, type: 'normal' };
    }
    
    if (diffWeeks === 1) {
        return { text: 'Due in 1 week', type: 'normal' };
    }
    
    if (diffWeeks < 4) {
        return { text: `Due in ${diffWeeks} weeks`, type: 'normal' };
    }
    
    const diffMonths = Math.floor(diffDays / 30);
    if (diffMonths === 1) {
        return { text: 'Due in 1 month', type: 'normal' };
    }
    
    return { text: `Due in ${diffMonths} months`, type: 'normal' };
}

/**
 * Update time remaining display
 */
function updateTimeRemaining() {
    if (!timeRemainingElement) return;
    
    const isTaskCompleted = todoState.status === 'Done';
    const { text, type } = calculateTimeRemaining(todoState.dueDate, isTaskCompleted);
    
    timeRemainingElement.textContent = text;
    timeRemainingElement.className = `time-remaining ${type}`;
    timeRemainingElement.setAttribute('aria-label', `Time remaining: ${text}`);
    
    if (type === 'overdue' && todoState.status !== 'Done') {
        overdueIndicator.classList.remove('hidden');
        document.querySelector('.todo-card').classList.add('overdue-state');
    } else {
        overdueIndicator.classList.add('hidden');
        document.querySelector('.todo-card').classList.remove('overdue-state');
    }
}

/**
 * Update priority UI (badge + indicator)
 */
function updatePriorityUI(priority) {
    priorityBadge.setAttribute('data-priority', priority);
    priorityBadge.innerHTML = `
        <i class="fas fa-flag" aria-hidden="true"></i>
        <span>${priority}</span>
    `;
    
    priorityIndicator.setAttribute('data-priority', priority);
    
    const priorityClass = priority === 'High' ? 'priority-high' : priority === 'Medium' ? 'priority-medium' : 'priority-low';
    priorityBadge.className = `priority-badge ${priorityClass}`;
}

/**
 * Update status UI (dropdown, checkbox, title styling)
 */
function updateStatusUI(status, isComplete) {
    statusControl.value = status;
    
    if (status === 'Done') {
        if (!checkbox.checked) checkbox.checked = true;
        todoTitle.classList.add('completed-title');
        document.querySelector('.todo-card').classList.add('in-progress');
        todoState.isComplete = true;
    } else {
        if (checkbox.checked) checkbox.checked = false;
        todoTitle.classList.remove('completed-title');
        todoState.isComplete = false;
        
        if (status === 'In Progress') {
            document.querySelector('.todo-card').classList.add('in-progress');
        } else {
            document.querySelector('.todo-card').classList.remove('in-progress');
        }
    }
    
    if (liveRegion) {
        liveRegion.textContent = `Status changed to ${status}`;
        setTimeout(() => {
            if (liveRegion) liveRegion.textContent = '';
        }, 2000);
    }
}

/**
 * Update all UI from todoState
 */
function updateAllUI() {
    todoTitle.textContent = todoState.title;
    todoDescription.textContent = todoState.description;
    updatePriorityUI(todoState.priority);
    updateStatusUI(todoState.status, todoState.isComplete);
    dueDateDisplay.textContent = formatDueDate(todoState.dueDate);
    dueDateDisplay.setAttribute('datetime', todoState.dueDate.toISOString());
    updateTimeRemaining();
}

/**
 * Sync checkbox with status
 */
function syncCheckboxWithStatus() {
    if (todoState.status === 'Done') {
        checkbox.checked = true;
        todoTitle.classList.add('completed-title');
    } else {
        checkbox.checked = false;
        todoTitle.classList.remove('completed-title');
    }
}

/**
 * Sync status with checkbox
 */
function syncStatusWithCheckbox() {
    if (checkbox.checked) {
        todoState.status = 'Done';
        todoState.isComplete = true;
        statusControl.value = 'Done';
        todoTitle.classList.add('completed-title');
    } else {
        if (todoState.status === 'Done') {
            todoState.status = 'Pending';
            todoState.isComplete = false;
            statusControl.value = 'Pending';
        }
        todoTitle.classList.remove('completed-title');
    }
    updateTimeRemaining();
    
    if (liveRegion) {
        liveRegion.textContent = checkbox.checked ? 'Task marked complete' : 'Task marked incomplete';
        setTimeout(() => {
            if (liveRegion) liveRegion.textContent = '';
        }, 2000);
    }
}

// ============================================
// EDIT MODE FUNCTIONS (Stage 1a)
// ============================================

/**
 * Enter edit mode
 */
function enterEditMode() {
    editModeState.originalTitle = todoState.title;
    editModeState.originalDescription = todoState.description;
    editModeState.originalPriority = todoState.priority;
    editModeState.originalDueDate = new Date(todoState.dueDate);
    editModeState.originalStatus = todoState.status;
    editModeState.originalIsComplete = todoState.isComplete;
    
    editTitleInput.value = todoState.title;
    editDescriptionInput.value = todoState.description;
    editPrioritySelect.value = todoState.priority;
    editDueDateInput.value = formatDateTimeLocal(todoState.dueDate);
    
    viewMode.classList.add('hidden');
    editMode.classList.remove('hidden');
    editModeState.isActive = true;
    
    editTitleInput.focus();
    
    if (liveRegion) {
        liveRegion.textContent = 'Edit mode activated. Use the form to modify task details.';
        setTimeout(() => {
            if (liveRegion) liveRegion.textContent = '';
        }, 3000);
    }
}

/**
 * Exit edit mode (cancel)
 */
function exitEditModeCancel() {
    viewMode.classList.remove('hidden');
    editMode.classList.add('hidden');
    editModeState.isActive = false;
    
    editButton.focus();
    
    if (liveRegion) {
        liveRegion.textContent = 'Edit cancelled. Original values restored.';
        setTimeout(() => {
            if (liveRegion) liveRegion.textContent = '';
        }, 2000);
    }
}

/**
 * Save changes from edit mode
 */
function saveEditMode() {
    const newTitle = editTitleInput.value.trim();
    if (!newTitle) {
        alert('Title cannot be empty');
        editTitleInput.focus();
        return;
    }
    
    const newDueDate = new Date(editDueDateInput.value + 'Z');
    if (isNaN(newDueDate.getTime())) {
        alert('Please enter a valid due date');
        editDueDateInput.focus();
        return;
    }
    
    todoState.title = newTitle;
    todoState.description = editDescriptionInput.value.trim();
    todoState.priority = editPrioritySelect.value;
    todoState.dueDate = newDueDate;
    
    updateAllUI();
    
    viewMode.classList.remove('hidden');
    editMode.classList.add('hidden');
    editModeState.isActive = false;
    
    editButton.focus();
    
    if (liveRegion) {
        liveRegion.textContent = 'Task updated successfully';
        setTimeout(() => {
            if (liveRegion) liveRegion.textContent = '';
        }, 2000);
    }
}

// ============================================
// EXPAND/COLLAPSE FUNCTIONS (Stage 1a)
// ============================================

/**
 * Toggle expand/collapse of description
 */
function toggleExpand() {
    const isExpanded = expandToggle.getAttribute('aria-expanded') === 'true';
    
    if (isExpanded) {
        collapsibleContainer.classList.remove('expanded');
        expandToggle.setAttribute('aria-expanded', 'false');
        expandToggle.querySelector('span').textContent = 'Show more';
    } else {
        collapsibleContainer.classList.add('expanded');
        expandToggle.setAttribute('aria-expanded', 'true');
        expandToggle.querySelector('span').textContent = 'Show less';
    }
}

/**
 * Check if description needs expand/collapse
 */
function checkDescriptionLength() {
    const descriptionText = todoDescription.textContent;
    const needsExpand = descriptionText.length > 150;
    
    if (!needsExpand) {
        expandToggle.classList.add('hidden');
        collapsibleContainer.classList.add('expanded');
    } else {
        expandToggle.classList.remove('hidden');
        if (collapsibleContainer.classList.contains('expanded')) {
            expandToggle.setAttribute('aria-expanded', 'true');
            expandToggle.querySelector('span').textContent = 'Show less';
        } else {
            expandToggle.setAttribute('aria-expanded', 'false');
            expandToggle.querySelector('span').textContent = 'Show more';
        }
    }
}

// ============================================
// EVENT HANDLERS
// ============================================

/**
 * Handle status control change
 */
function handleStatusChange() {
    const newStatus = statusControl.value;
    todoState.status = newStatus;
    
    if (newStatus === 'Done') {
        todoState.isComplete = true;
        checkbox.checked = true;
        todoTitle.classList.add('completed-title');
    } else {
        todoState.isComplete = false;
        checkbox.checked = false;
        todoTitle.classList.remove('completed-title');
        
        if (newStatus === 'In Progress') {
            document.querySelector('.todo-card').classList.add('in-progress');
        } else {
            document.querySelector('.todo-card').classList.remove('in-progress');
        }
    }
    
    updateTimeRemaining();
    
    if (liveRegion) {
        liveRegion.textContent = `Status changed to ${newStatus}`;
        setTimeout(() => {
            if (liveRegion) liveRegion.textContent = '';
        }, 2000);
    }
}

/**
 * Handle delete button click
 */
function handleDelete() {
    const confirmed = confirm('Are you sure you want to delete this task?');
    if (confirmed) {
        alert('Task deleted successfully!');
        if (liveRegion) {
            liveRegion.textContent = 'Task deleted';
        }
        console.log('[Delete] Task deleted at:', new Date().toISOString());
    }
}

/**
 * Handle keyboard navigation in edit mode (trap focus)
 */
function handleEditModeKeydown(e) {
    if (!editModeState.isActive) return;
    
    if (e.key === 'Escape') {
        e.preventDefault();
        exitEditModeCancel();
    }
    
    const focusableElements = editMode.querySelectorAll('button, input, textarea, select');
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];
    
    if (e.key === 'Tab') {
        if (e.shiftKey && document.activeElement === firstElement) {
            e.preventDefault();
            lastElement.focus();
        } else if (!e.shiftKey && document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
        }
    }
}

// ============================================
// INITIALIZATION
// ============================================

/**
 * Initialize the application
 */
function init() {
    viewMode = document.getElementById('view-mode');
    editMode = document.getElementById('edit-mode');
    todoTitle = document.getElementById('todo-title');
    todoDescription = document.getElementById('todo-description');
    priorityBadge = document.querySelector('[data-testid="test-todo-priority"]');
    priorityIndicator = document.querySelector('[data-testid="test-todo-priority-indicator"]');
    statusControl = document.querySelector('[data-testid="test-todo-status-control"]');
    dueDateDisplay = document.getElementById('due-date-display');
    timeRemainingElement = document.getElementById('time-remaining');
    overdueIndicator = document.getElementById('overdue-indicator');
    checkbox = document.getElementById('complete-toggle');
    editButton = document.getElementById('edit-button');
    deleteButton = document.getElementById('delete-button');
    saveButton = document.getElementById('save-button');
    cancelButton = document.getElementById('cancel-button');
    expandToggle = document.getElementById('expand-toggle');
    collapsibleContainer = document.getElementById('collapsible-section');
    liveRegion = document.getElementById('live-region');
    
    editTitleInput = document.querySelector('[data-testid="test-todo-edit-title-input"]');
    editDescriptionInput = document.querySelector('[data-testid="test-todo-edit-description-input"]');
    editPrioritySelect = document.querySelector('[data-testid="test-todo-edit-priority-select"]');
    editDueDateInput = document.querySelector('[data-testid="test-todo-edit-due-date-input"]');
    
    if (!viewMode || !editMode) {
        console.error('Required DOM elements not found');
        return;
    }
    
    updateAllUI();
    checkDescriptionLength();
    
    expandToggle.addEventListener('click', toggleExpand);
    expandToggle.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleExpand();
        }
    });
    
    statusControl.addEventListener('change', handleStatusChange);
    
    checkbox.addEventListener('change', () => {
        syncStatusWithCheckbox();
        updateTimeRemaining();
    });
    
    editButton.addEventListener('click', enterEditMode);
    deleteButton.addEventListener('click', handleDelete);
    saveButton.addEventListener('click', saveEditMode);
    cancelButton.addEventListener('click', exitEditModeCancel);
    
    document.addEventListener('keydown', handleEditModeKeydown);
    
    timeUpdateInterval = setInterval(() => {
        if (todoState.status !== 'Done') {
            updateTimeRemaining();
        }
    }, 30000);
    
    updateTimeRemaining();
    
    console.log('[Init] Advanced Todo Card initialized');
    console.log('[Init] Due date:', todoState.dueDate.toISOString());
    console.log('[Init] Time remaining:', calculateTimeRemaining(todoState.dueDate).text);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}











/**
 * Handle delete button click - Actually removes the card
 
function handleDelete() {
    const confirmed = confirm('Are you sure you want to delete this task?');
    if (confirmed) {
        const card = document.querySelector('[data-testid="test-todo-card"]');
        const main = document.querySelector('main');
        
        // Add fade out animation
        card.style.transition = 'opacity 0.3s ease';
        card.style.opacity = '0';
        
        setTimeout(() => {
            card.remove();
            // Show a message that card was deleted
            const message = document.createElement('div');
            message.textContent = 'Task deleted successfully';
            message.style.cssText = `
                background: #22c55e;
                color: white;
                padding: 1rem;
                border-radius: 0.5rem;
                text-align: center;
                font-weight: 500;
            `;
            main.appendChild(message);
            setTimeout(() => message.remove(), 3000);
        }, 300);
        
        if (liveRegion) {
            liveRegion.textContent = 'Task deleted';
        }
    }
}
    */