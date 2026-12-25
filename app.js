(() => {
  'use strict';

  const STORAGE_KEY = 'freelance-task-tracker-tasks-v1';
  const CATEGORIES = {
    programming: { label: 'برمجة', icon: 'fa-code' },
    design: { label: 'تصميم', icon: 'fa-palette' },
    automation: { label: 'أتمتة', icon: 'fa-bolt' },
    marketing: { label: 'تسويق', icon: 'fa-bullhorn' }
  };
  const VALID_STATUSES = ['in-progress', 'completed'];

  const elements = {
    toastContainer: document.getElementById('toastContainer'),
    openNewTaskModalBtn: document.getElementById('openNewTaskModalBtn'),
    totalTasksCount: document.getElementById('totalTasksCount'),
    totalTasksMeta: document.getElementById('totalTasksMeta'),
    inProgressTasksCount: document.getElementById('inProgressTasksCount'),
    inProgressMeta: document.getElementById('inProgressMeta'),
    completedTasksCount: document.getElementById('completedTasksCount'),
    completedRateMeta: document.getElementById('completedRateMeta'),
    totalTrackedTime: document.getElementById('totalTrackedTime'),
    activeTimersCount: document.getElementById('activeTimersCount'),
    totalEarningsUSD: document.getElementById('totalEarningsUSD'),
    totalEarningsEGP: document.getElementById('totalEarningsEGP'),
    totalEarningsMeta: document.querySelector('.stat-card-highlight .stat-meta'),
    taskSearchInput: document.getElementById('taskSearchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    statusFilterTabs: document.getElementById('statusFilterTabs'),
    categoryFilterSelect: document.getElementById('categoryFilterSelect'),
    tasksGrid: document.getElementById('tasksGrid'),
    emptyState: document.getElementById('emptyState'),
    emptyStateActionBtn: document.getElementById('emptyStateActionBtn'),
    taskModal: document.getElementById('taskModal'),
    modalTitle: document.getElementById('modalTitle'),
    closeModalBtn: document.getElementById('closeModalBtn'),
    cancelModalBtn: document.getElementById('cancelModalBtn'),
    taskForm: document.getElementById('taskForm'),
    taskTitleInput: document.getElementById('taskTitleInput'),
    taskCategoryInput: document.getElementById('taskCategoryInput'),
    taskClientInput: document.getElementById('taskClientInput'),
    taskFreelancerInput: document.getElementById('taskFreelancerInput'),
    taskHourlyRateInput: document.getElementById('taskHourlyRateInput'),
    taskCurrencyInput: document.getElementById('taskCurrencyInput'),
    taskStartDateInput: document.getElementById('taskStartDateInput'),
    taskDueDateInput: document.getElementById('taskDueDateInput'),
    saveTaskBtn: document.getElementById('saveTaskBtn'),
    deleteConfirmModal: document.getElementById('deleteConfirmModal'),
    cancelDeleteBtn: document.getElementById('cancelDeleteBtn'),
    confirmDeleteBtn: document.getElementById('confirmDeleteBtn')
  };

  const errorElements = {
    title: document.getElementById('taskTitleError'),
    client: document.getElementById('taskClientError'),
    freelancer: document.getElementById('taskFreelancerError'),
    rate: document.getElementById('taskRateError'),
    startDate: document.getElementById('taskStartDateError'),
    dueDate: document.getElementById('taskDueDateError')
  };

  let requiresStorageMigration = false;
  let tasks = loadTasks();
  if (requiresStorageMigration) saveTasks();
  let activeStatusFilter = 'all';
  let editingTaskId = null;
  let deletingTaskId = null;

  function isValidTask(value) {
    return Boolean(
      value &&
      typeof value === 'object' &&
      typeof value.id === 'string' &&
      typeof value.title === 'string' &&
      typeof value.category === 'string' &&
      Object.prototype.hasOwnProperty.call(CATEGORIES, value.category) &&
      typeof value.client === 'string' &&
      typeof value.freelancer === 'string' &&
      Number.isFinite(value.hourlyRate) &&
      value.hourlyRate > 0 &&
      (value.currency === 'USD' || value.currency === 'EGP') &&
      typeof value.startDate === 'string' &&
      typeof value.dueDate === 'string' &&
      VALID_STATUSES.includes(value.status) &&
      Number.isFinite(value.trackedSeconds) &&
      value.trackedSeconds >= 0 &&
      (value.timerStartedAt === null || Number.isFinite(value.timerStartedAt)) &&
      (
        !Object.prototype.hasOwnProperty.call(value, 'payoutAmount') ||
        (Number.isFinite(value.payoutAmount) && value.payoutAmount >= 0)
      ) &&
      (
        !Object.prototype.hasOwnProperty.call(value, 'payoutCurrency') ||
        value.payoutCurrency === 'USD' ||
        value.payoutCurrency === 'EGP'
      )
    );
  }

  function loadTasks() {
    let saved;
    try {
      saved = window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      showToast('تعذر الوصول إلى التخزين المحلي في هذا المتصفح.', 'error');
      return [];
    }

    if (!saved) return [];

    try {
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed) || !parsed.every(isValidTask)) {
        throw new TypeError('Stored task data has an invalid shape.');
      }
      return parsed.map(task => {
        const migratedTask = { ...task };
        if (!Number.isFinite(migratedTask.payoutAmount) || migratedTask.payoutAmount < 0) {
          migratedTask.payoutAmount = migratedTask.hourlyRate;
          requiresStorageMigration = true;
        }
        if (migratedTask.payoutCurrency !== 'USD' && migratedTask.payoutCurrency !== 'EGP') {
          migratedTask.payoutCurrency = migratedTask.currency;
          requiresStorageMigration = true;
        }
        if (Object.prototype.hasOwnProperty.call(migratedTask, 'finalizedEarnings')) {
          delete migratedTask.finalizedEarnings;
          requiresStorageMigration = true;
        }
        return migratedTask;
      });
    } catch (error) {
      showToast('تعذر قراءة المهام المحفوظة؛ تحقق من بيانات التخزين المحلي.', 'error');
      return [];
    }
  }

  function saveTasks() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      return true;
    } catch (error) {
      showToast('تعذر حفظ التغييرات في التخزين المحلي.', 'error');
      return false;
    }
  }

  function showToast(message, type) {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type || 'info'}`;
    toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
    toast.textContent = message;
    elements.toastContainer.appendChild(toast);

    window.setTimeout(() => {
      if (toast.isConnected) {
        toast.classList.add('is-leaving');
        window.setTimeout(() => toast.remove(), 250);
      }
    }, 3500);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[character]);
  }

  function getElapsedSeconds(task, now) {
    const runningSeconds = task.timerStartedAt === null
      ? 0
      : Math.max(0, Math.floor((now - task.timerStartedAt) / 1000));
    return Math.floor(task.trackedSeconds) + runningSeconds;
  }

  function formatDuration(totalSeconds) {
    const seconds = Math.max(0, Math.floor(totalSeconds));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainder = seconds % 60;
    return [hours, minutes, remainder]
      .map(value => String(value).padStart(2, '0'))
      .join(':');
  }

  function formatMoney(amount, currency) {
    const formatted = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
    return currency === 'USD' ? `$${formatted}` : `${formatted} ج.م`;
  }

  function formatDate(dateString) {
    const date = new Date(`${dateString}T00:00:00`);
    if (Number.isNaN(date.getTime())) return dateString;
    return new Intl.DateTimeFormat('ar-EG', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(date);
  }

  function getDateOnly(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  }

  function getDeadlineInfo(task) {
    const today = getDateOnly(new Date());
    const deadline = new Date(`${task.dueDate}T00:00:00`);
    if (Number.isNaN(deadline.getTime())) {
      return { className: 'on-track', label: formatDate(task.dueDate) };
    }

    const daysLeft = Math.ceil((getDateOnly(deadline) - today) / 86400000);
    if (task.status !== 'completed' && daysLeft < 0) {
      return { className: 'overdue', label: `متأخرة منذ ${Math.abs(daysLeft)} يوم` };
    }
    if (task.status !== 'completed' && daysLeft <= 3) {
      return {
        className: 'approaching',
        label: daysLeft === 0 ? 'موعد التسليم اليوم' : `متبقي ${daysLeft} يوم`
      };
    }
    return { className: 'on-track', label: formatDate(task.dueDate) };
  }

  function getTaskCard(task, now) {
    const category = CATEGORIES[task.category];
    const isRunning = task.timerStartedAt !== null;
    const isCompleted = task.status === 'completed';
    const elapsed = getElapsedSeconds(task, now);
    const deadline = getDeadlineInfo(task);
    const categoryClass = `cat-${task.category}`;
    const cardClasses = [
      'task-card',
      isCompleted ? 'is-completed' : '',
      isRunning ? 'is-running' : ''
    ].filter(Boolean).join(' ');
    const timerButton = isRunning
      ? '<i class="fa-solid fa-pause"></i><span>إيقاف المؤقت</span>'
      : '<i class="fa-solid fa-play"></i><span>بدء المؤقت</span>';
    const statusButton = isCompleted
      ? '<i class="fa-solid fa-arrow-rotate-left"></i><span>إعادة فتح</span>'
      : '<i class="fa-solid fa-check"></i><span>إنهاء المهمة</span>';

    return `
      <article class="${cardClasses}" data-task-id="${escapeHtml(task.id)}">
        <div class="task-card-header">
          <span class="category-badge ${categoryClass}">
            <i class="fa-solid ${category.icon}"></i>
            ${category.label}
          </span>
          <div class="task-card-actions">
            <button type="button" class="icon-action-btn" data-action="edit" aria-label="تعديل المهمة" title="تعديل">
              <i class="fa-solid fa-pen"></i>
            </button>
            <button type="button" class="icon-action-btn delete-btn" data-action="delete" aria-label="حذف المهمة" title="حذف">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        </div>
        <h3 class="task-title">${escapeHtml(task.title)}</h3>
        <div class="task-meta-grid">
          <div class="meta-item">
            <span class="meta-item-label">العميل</span>
            <span class="meta-item-value" title="${escapeHtml(task.client)}">${escapeHtml(task.client)}</span>
          </div>
          <div class="meta-item">
            <span class="meta-item-label">الفريلانسر</span>
            <span class="meta-item-value" title="${escapeHtml(task.freelancer)}">${escapeHtml(task.freelancer)}</span>
          </div>
          <div class="meta-item">
            <span class="meta-item-label">تاريخ البدء</span>
            <span class="meta-item-value">${escapeHtml(formatDate(task.startDate))}</span>
          </div>
          <div class="meta-item">
            <span class="meta-item-label">موعد التسليم</span>
            <span class="deadline-badge ${deadline.className}">
              <i class="fa-solid fa-calendar-check"></i>
              ${escapeHtml(deadline.label)}
            </span>
          </div>
          <div class="meta-item">
            <span class="meta-item-label">سعر الساعة</span>
            <span class="meta-item-value">${formatMoney(task.hourlyRate, task.currency)} / ساعة</span>
          </div>
          <div class="meta-item">
            <span class="meta-item-label">الحالة</span>
            <span class="meta-item-value">${isCompleted ? 'مكتملة' : 'قيد التنفيذ'}</span>
          </div>
        </div>
        <div class="task-time-summary">
          <span><i class="fa-solid fa-stopwatch"></i> ${formatDuration(elapsed)}</span>
          <span><i class="fa-solid fa-coins"></i> المبلغ المتفق عليه: ${formatMoney(task.payoutAmount, task.payoutCurrency)}</span>
        </div>
        <div class="task-card-footer">
          <button type="button" class="btn ${isRunning ? 'btn-danger' : 'btn-primary'}" data-action="timer" ${isCompleted ? 'disabled' : ''}>
            ${timerButton}
          </button>
          <button type="button" class="btn btn-secondary" data-action="toggle-status">
            ${statusButton}
          </button>
        </div>
      </article>
    `;
  }

  function getVisibleTasks() {
    const query = elements.taskSearchInput.value.trim().toLocaleLowerCase();
    const category = elements.categoryFilterSelect.value;
    return tasks.filter(task => {
      const matchesStatus = activeStatusFilter === 'all' || task.status === activeStatusFilter;
      const matchesCategory = category === 'all' || task.category === category;
      const searchableText = `${task.title} ${task.client} ${task.freelancer}`
        .toLocaleLowerCase();
      return matchesStatus && matchesCategory && searchableText.includes(query);
    });
  }

  function renderStats(now) {
    const inProgress = tasks.filter(task => task.status === 'in-progress').length;
    const completed = tasks.filter(task => task.status === 'completed').length;
    const activeTimers = tasks.filter(task => task.timerStartedAt !== null).length;
    const trackedSeconds = tasks.reduce(
      (total, task) => total + getElapsedSeconds(task, now),
      0
    );
    const earnings = tasks.reduce((total, task) => {
      if (task.status === 'completed') {
        total[task.payoutCurrency] += task.payoutAmount;
      }
      return total;
    }, { USD: 0, EGP: 0 });
    const completionRate = tasks.length
      ? Math.round((completed / tasks.length) * 100)
      : 0;

    elements.totalTasksCount.textContent = String(tasks.length);
    elements.totalTasksMeta.textContent = `${inProgress} قيد التنفيذ · ${completed} مكتملة`;
    elements.inProgressTasksCount.textContent = String(inProgress);
    elements.inProgressMeta.textContent = `${activeTimers} مؤقت يعمل الآن`;
    elements.completedTasksCount.textContent = String(completed);
    elements.completedRateMeta.textContent = `نسبة الإنجاز ${completionRate}%`;
    elements.totalTrackedTime.textContent = formatDuration(trackedSeconds);
    elements.activeTimersCount.textContent = `${activeTimers} مؤقت يعمل الآن`;
    elements.totalEarningsUSD.textContent = formatMoney(earnings.USD, 'USD');
    elements.totalEarningsEGP.textContent = formatMoney(earnings.EGP, 'EGP');
    elements.totalEarningsMeta.textContent = 'إجمالي المبالغ المتفق عليها للمهام المكتملة فقط';
  }

  function render() {
    const now = Date.now();
    const visibleTasks = getVisibleTasks();
    elements.tasksGrid.innerHTML = visibleTasks
      .map(task => getTaskCard(task, now))
      .join('');
    elements.emptyState.style.display = visibleTasks.length ? 'none' : 'block';
    renderStats(now);
  }

  function clearValidation() {
    Object.values(errorElements).forEach(error => {
      error.style.display = 'none';
    });
    [
      elements.taskTitleInput,
      elements.taskClientInput,
      elements.taskFreelancerInput,
      elements.taskHourlyRateInput,
      elements.taskStartDateInput,
      elements.taskDueDateInput
    ].forEach(input => input.removeAttribute('aria-invalid'));
  }

  function validateForm() {
    clearValidation();
    const values = {
      title: elements.taskTitleInput.value.trim(),
      client: elements.taskClientInput.value.trim(),
      freelancer: elements.taskFreelancerInput.value.trim(),
      hourlyRate: Number(elements.taskHourlyRateInput.value),
      startDate: elements.taskStartDateInput.value,
      dueDate: elements.taskDueDateInput.value
    };
    let valid = true;

    const showError = (field, input, message) => {
      errorElements[field].textContent = message;
      errorElements[field].style.display = 'block';
      input.setAttribute('aria-invalid', 'true');
      valid = false;
    };

    if (!values.title) {
      showError('title', elements.taskTitleInput, 'يرجى إدخال عنوان المهمة');
    }
    if (!values.client) {
      showError('client', elements.taskClientInput, 'يرجى تحديد اسم العميل');
    }
    if (!values.freelancer) {
      showError('freelancer', elements.taskFreelancerInput, 'يرجى إدخال اسم الفريلانسر');
    }
    if (!Number.isFinite(values.hourlyRate) || values.hourlyRate <= 0) {
      showError('rate', elements.taskHourlyRateInput, 'يرجى إدخال سعر ساعة صالح');
    }
    if (!values.startDate) {
      showError('startDate', elements.taskStartDateInput, 'يرجى تحديد تاريخ البدء');
    }
    if (!values.dueDate) {
      showError('dueDate', elements.taskDueDateInput, 'يرجى تحديد تاريخ التسليم');
    } else if (values.startDate && values.dueDate < values.startDate) {
      showError('dueDate', elements.taskDueDateInput, 'يجب أن يكون تاريخ التسليم بعد تاريخ البدء');
    }
    if (!Object.prototype.hasOwnProperty.call(CATEGORIES, elements.taskCategoryInput.value)) {
      showToast('يرجى اختيار تخصص صالح للمهمة.', 'error');
      valid = false;
    }
    if (!['USD', 'EGP'].includes(elements.taskCurrencyInput.value)) {
      showToast('يرجى اختيار عملة صالحة.', 'error');
      valid = false;
    }

    return { valid, values };
  }

  function setModalOpen(modal, open) {
    modal.hidden = !open;
    modal.setAttribute('aria-hidden', String(!open));
    modal.classList.toggle('is-open', open);
    document.body.classList.toggle('modal-open', open);
  }

  function openNewTaskModal() {
    editingTaskId = null;
    elements.taskForm.reset();
    clearValidation();
    elements.modalTitle.textContent = 'إضافة مهمة جديدة';
    elements.saveTaskBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> حفظ المهمة';
    const currentDate = new Date();
    const today = [
      currentDate.getFullYear(),
      String(currentDate.getMonth() + 1).padStart(2, '0'),
      String(currentDate.getDate()).padStart(2, '0')
    ].join('-');
    elements.taskStartDateInput.value = today;
    elements.taskDueDateInput.value = today;
    setModalOpen(elements.taskModal, true);
    elements.taskTitleInput.focus();
  }

  function openEditTaskModal(task) {
    editingTaskId = task.id;
    clearValidation();
    elements.modalTitle.textContent = 'تعديل المهمة';
    elements.taskTitleInput.value = task.title;
    elements.taskCategoryInput.value = task.category;
    elements.taskClientInput.value = task.client;
    elements.taskFreelancerInput.value = task.freelancer;
    elements.taskHourlyRateInput.value = String(task.hourlyRate);
    elements.taskCurrencyInput.value = task.currency;
    elements.taskStartDateInput.value = task.startDate;
    elements.taskDueDateInput.value = task.dueDate;
    elements.saveTaskBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> حفظ التعديلات';
    setModalOpen(elements.taskModal, true);
    elements.taskTitleInput.focus();
  }

  function closeTaskModal() {
    setModalOpen(elements.taskModal, false);
    editingTaskId = null;
    elements.taskForm.reset();
    clearValidation();
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  function saveTaskFromForm(event) {
    event.preventDefault();
    const result = validateForm();
    if (!result.valid) {
      showToast('يرجى مراجعة الحقول المطلوبة.', 'error');
      return;
    }

    const existing = editingTaskId
      ? tasks.find(task => task.id === editingTaskId)
      : null;
    if (editingTaskId && !existing) {
      showToast('تعذر العثور على المهمة المطلوب تعديلها.', 'error');
      closeTaskModal();
      return;
    }

    const task = {
      id: existing ? existing.id : createId(),
      ...result.values,
      category: elements.taskCategoryInput.value,
      currency: elements.taskCurrencyInput.value,
      status: existing ? existing.status : 'in-progress',
      trackedSeconds: existing ? existing.trackedSeconds : 0,
      timerStartedAt: existing ? existing.timerStartedAt : null,
      payoutAmount: existing ? existing.payoutAmount : result.values.hourlyRate,
      payoutCurrency: existing ? existing.payoutCurrency : elements.taskCurrencyInput.value
    };

    if (existing) {
      tasks = tasks.map(item => item.id === existing.id ? task : item);
    } else {
      tasks.unshift(task);
    }

    const saved = saveTasks();
    closeTaskModal();
    render();
    if (saved) showToast(existing ? 'تم تحديث المهمة بنجاح.' : 'تمت إضافة المهمة بنجاح.', 'success');
  }

  function openDeleteModal(task) {
    deletingTaskId = task.id;
    setModalOpen(elements.deleteConfirmModal, true);
  }

  function closeDeleteModal() {
    setModalOpen(elements.deleteConfirmModal, false);
    deletingTaskId = null;
  }

  function confirmDelete() {
    if (!deletingTaskId) return;
    const task = tasks.find(item => item.id === deletingTaskId);
    if (!task) {
      showToast('تعذر العثور على المهمة المطلوب حذفها.', 'error');
      closeDeleteModal();
      return;
    }
    tasks = tasks.filter(item => item.id !== deletingTaskId);
    const saved = saveTasks();
    closeDeleteModal();
    render();
    if (saved) showToast('تم حذف المهمة وسجل الوقت المرتبط بها.', 'success');
  }

  function toggleTimer(task) {
    if (task.status === 'completed') return;
    const now = Date.now();
    if (task.timerStartedAt === null) {
      task.timerStartedAt = now;
    } else {
      task.trackedSeconds = getElapsedSeconds(task, now);
      task.timerStartedAt = null;
    }
    const saved = saveTasks();
    render();
    if (saved) {
      showToast(task.timerStartedAt === null ? 'تم إيقاف المؤقت.' : 'بدأ تسجيل الوقت.', 'success');
    }
  }

  function toggleTaskStatus(task) {
    if (task.status === 'completed') {
      task.status = 'in-progress';
    } else {
      if (task.timerStartedAt !== null) {
        task.trackedSeconds = getElapsedSeconds(task, Date.now());
        task.timerStartedAt = null;
      }
      task.status = 'completed';
    }
    const saved = saveTasks();
    render();
    if (saved) showToast(task.status === 'completed' ? 'تم إكمال المهمة.' : 'تمت إعادة فتح المهمة.', 'success');
  }

  function resetFilters() {
    activeStatusFilter = 'all';
    elements.statusFilterTabs.querySelectorAll('.filter-tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.status === 'all');
    });
    elements.categoryFilterSelect.value = 'all';
    elements.taskSearchInput.value = '';
    elements.clearSearchBtn.style.display = 'none';
    render();
  }

  elements.openNewTaskModalBtn.addEventListener('click', openNewTaskModal);
  elements.closeModalBtn.addEventListener('click', closeTaskModal);
  elements.cancelModalBtn.addEventListener('click', closeTaskModal);
  elements.taskModal.addEventListener('click', event => {
    if (event.target === elements.taskModal) closeTaskModal();
  });
  elements.taskForm.addEventListener('submit', saveTaskFromForm);
  elements.tasksGrid.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const card = button.closest('[data-task-id]');
    const task = tasks.find(item => item.id === card.dataset.taskId);
    if (!task) return;

    switch (button.dataset.action) {
      case 'edit':
        openEditTaskModal(task);
        break;
      case 'delete':
        openDeleteModal(task);
        break;
      case 'timer':
        toggleTimer(task);
        break;
      case 'toggle-status':
        toggleTaskStatus(task);
        break;
      default:
        break;
    }
  });
  elements.statusFilterTabs.addEventListener('click', event => {
    const tab = event.target.closest('.filter-tab[data-status]');
    if (!tab) return;
    activeStatusFilter = tab.dataset.status;
    elements.statusFilterTabs.querySelectorAll('.filter-tab').forEach(item => {
      item.classList.toggle('active', item === tab);
    });
    render();
  });
  elements.categoryFilterSelect.addEventListener('change', render);
  elements.taskSearchInput.addEventListener('input', () => {
    elements.clearSearchBtn.style.display = elements.taskSearchInput.value ? 'flex' : 'none';
    render();
  });
  elements.clearSearchBtn.addEventListener('click', () => {
    elements.taskSearchInput.value = '';
    elements.clearSearchBtn.style.display = 'none';
    elements.taskSearchInput.focus();
    render();
  });
  elements.emptyStateActionBtn.addEventListener('click', resetFilters);
  elements.cancelDeleteBtn.addEventListener('click', closeDeleteModal);
  elements.confirmDeleteBtn.addEventListener('click', confirmDelete);
  elements.deleteConfirmModal.addEventListener('click', event => {
    if (event.target === elements.deleteConfirmModal) closeDeleteModal();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (!elements.deleteConfirmModal.hidden) closeDeleteModal();
      else if (!elements.taskModal.hidden) closeTaskModal();
    }
  });

  Object.values(errorElements).forEach(error => {
    error.style.display = 'none';
  });
  setModalOpen(elements.taskModal, false);
  setModalOpen(elements.deleteConfirmModal, false);
  render();
  window.setInterval(render, 1000);
})();