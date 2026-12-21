const TODO_STORAGE_KEY = 'class-todo-items-v1';
const EVENT_STORAGE_KEY = 'class-calendar-events-v1';

const categories = {
  club: '部活',
  assignment: '課題',
  other: 'その他'
};

const todoForm = document.getElementById('todo-form');
const todoInput = document.getElementById('todo-input');
const todoList = document.getElementById('todo-list');
const todoEmptyMessage = document.getElementById('empty-message');

const calendarGrid = document.getElementById('calendar-grid');
const monthLabel = document.getElementById('month-label');
const selectedDateLabel = document.getElementById('selected-date-label');
const eventList = document.getElementById('event-list');
const eventEmpty = document.getElementById('event-empty');

const eventForm = document.getElementById('event-form');
const eventFormHeading = document.getElementById('event-form-heading');
const eventTitleInput = document.getElementById('event-title');
const eventDateInput = document.getElementById('event-date');
const eventCategoryInput = document.getElementById('event-category');
const eventStartInput = document.getElementById('event-start');
const eventEndInput = document.getElementById('event-end');
const eventError = document.getElementById('event-error');
const deleteEventButton = document.getElementById('delete-event-button');


// ---------- 日付の処理 ----------

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}


// ---------- データの読み込み ----------

function loadArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');

    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function createId() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

let todos = loadArray(TODO_STORAGE_KEY);
let events = loadArray(EVENT_STORAGE_KEY);

// 以前のカテゴリーを新しい3種類に変換
events = events.map(event => {
  let category = event.category;

  if (category === 'club') {
    category = 'club';
  } else if (
    category === 'assignment' ||
    category === 'school'
  ) {
    category = 'assignment';
  } else {
    category = 'other';
  }

  return { ...event, category };
});

localStorage.setItem(
  EVENT_STORAGE_KEY,
  JSON.stringify(events)
);


// ---------- 現在の状態 ----------

let selectedDate = localDateString(new Date());

let displayedMonth = new Date(
  new Date().getFullYear(),
  new Date().getMonth(),
  1
);

let editingEventId = null;


// ---------- カレンダー ----------

function renderCalendar() {
  const year = displayedMonth.getFullYear();
  const month = displayedMonth.getMonth();

  monthLabel.textContent = `${year}年${month + 1}月`;

  calendarGrid.replaceChildren();

  const firstDay = new Date(year, month, 1).getDay();

  const gridStart = new Date(
    year,
    month,
    1 - firstDay
  );

  const today = localDateString(new Date());

  // 6週間分の日付を表示
  for (let i = 0; i < 42; i += 1) {
    const date = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + i
    );

    const dateKey = localDateString(date);

    const dayEvents = events.filter(
      event => event.date === dateKey
    );

    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'calendar-day';

    if (date.getMonth() !== month) {
      button.classList.add('outside');
    }

    if (dateKey === today) {
      button.classList.add('today');
    }

    if (dateKey === selectedDate) {
      button.classList.add('selected');
    }

    button.setAttribute(
      'aria-label',
      `${year}年${date.getMonth() + 1}月${date.getDate()}日、予定${dayEvents.length}件`
    );

    // 日付の数字
    const number = document.createElement('span');

    number.className = 'day-number';
    number.textContent = String(date.getDate());

    // 予定を表示する場所
    const eventsContainer = document.createElement('span');

    eventsContainer.className = 'calendar-events';

    // 時間順に並べる
    dayEvents
      .slice()
      .sort((a, b) =>
        (a.start || '').localeCompare(b.start || '')
      )
      .forEach(calendarEvent => {

        const eventButton = document.createElement('span');

        const category = categories[calendarEvent.category]
          ? calendarEvent.category
          : 'other';

        eventButton.className =
          `calendar-event ${category}`;

        eventButton.textContent = calendarEvent.start
          ? `${calendarEvent.start} ${calendarEvent.title}`
          : calendarEvent.title;

        eventButton.title = calendarEvent.title;

        // 予定をクリックすると編集画面を開く
        eventButton.addEventListener('click', clickEvent => {
          clickEvent.stopPropagation();

          selectedDate = dateKey;

          openEventForm(calendarEvent);

          renderCalendar();
          renderEvents();
        });

        eventsContainer.append(eventButton);
      });

    button.append(number, eventsContainer);

    // 日付をクリックしたとき
    button.addEventListener('click', () => {
      selectedDate = dateKey;

      // 前月・翌月の日付を選択した場合も切り替える
      if (
        date.getMonth() !== displayedMonth.getMonth() ||
        date.getFullYear() !== displayedMonth.getFullYear()
      ) {
        displayedMonth = new Date(
          date.getFullYear(),
          date.getMonth(),
          1
        );
      }

      closeEventForm();

      renderCalendar();
      renderEvents();
    });

    calendarGrid.append(button);
  }
}


// ---------- 選択した日の予定一覧 ----------

function renderEvents() {
  const [year, month, day] = selectedDate
    .split('-')
    .map(Number);

  selectedDateLabel.textContent =
    `${year}年${month}月${day}日の予定`;

  eventList.replaceChildren();

  const dayEvents = events
    .filter(event => event.date === selectedDate)
    .sort((a, b) =>
      (a.start || '').localeCompare(b.start || '')
    );

  dayEvents.forEach(event => {
    const item = document.createElement('li');

    item.className = 'event-item';

    const mark = document.createElement('span');

    const category = categories[event.category]
      ? event.category
      : 'other';

    mark.className = `event-mark ${category}`;

    const main = document.createElement('div');

    main.className = 'event-main';

    const time = document.createElement('div');

    time.className = 'event-time';
    time.textContent = `${event.start} 〜 ${event.end}`;

    const name = document.createElement('p');

    name.className = 'event-name';
    name.textContent = event.title;

    const categoryLabel = document.createElement('span');

    categoryLabel.className =
      `category-label ${category}`;

    categoryLabel.textContent =
      categories[category];

    main.append(time, name, categoryLabel);

    // 編集ボタン
    const editButton = document.createElement('button');

    editButton.type = 'button';
    editButton.className = 'edit-button';
    editButton.textContent = '編集';

    editButton.addEventListener('click', () => {
      openEventForm(event);
    });

    item.append(mark, main, editButton);

    eventList.append(item);
  });

  eventEmpty.hidden = dayEvents.length > 0;
}


// ---------- 予定の追加・編集 ----------

function openEventForm(event = null) {
  editingEventId = event ? event.id : null;

  eventFormHeading.textContent =
    event ? '予定を編集' : '予定を追加';

  eventTitleInput.value = event ? event.title : '';

  eventDateInput.value = event
    ? event.date
    : selectedDate;

  eventCategoryInput.value = event
    ? event.category
    : 'other';

  eventStartInput.value = event
    ? event.start
    : '09:00';

  eventEndInput.value = event
    ? event.end
    : '10:00';

  eventError.textContent = '';

  deleteEventButton.hidden = !event;

  eventForm.hidden = false;

  eventTitleInput.focus();
}


function closeEventForm() {
  eventForm.hidden = true;

  eventForm.reset();

  eventError.textContent = '';

  editingEventId = null;
}


// ---------- 予定の保存 ----------

function saveEvents() {
  localStorage.setItem(
    EVENT_STORAGE_KEY,
    JSON.stringify(events)
  );

  renderCalendar();
  renderEvents();
}


// ---------- 月の切り替え ----------

document
  .getElementById('prev-month')
  .addEventListener('click', () => {

    displayedMonth = new Date(
      displayedMonth.getFullYear(),
      displayedMonth.getMonth() - 1,
      1
    );

    renderCalendar();
  });


document
  .getElementById('next-month')
  .addEventListener('click', () => {

    displayedMonth = new Date(
      displayedMonth.getFullYear(),
      displayedMonth.getMonth() + 1,
      1
    );

    renderCalendar();
  });


// ---------- 予定追加ボタン ----------

document
  .getElementById('add-event-button')
  .addEventListener('click', () => {
    openEventForm();
  });


// ---------- 予定入力を閉じる ----------

document
  .getElementById('cancel-event-button')
  .addEventListener('click', () => {
    closeEventForm();
  });


// ---------- 予定の登録・更新 ----------

eventForm.addEventListener('submit', event => {
  event.preventDefault();

  const title = eventTitleInput.value.trim();

  if (!title) return;

  // 終了時間の確認
  if (eventStartInput.value >= eventEndInput.value) {
    eventError.textContent =
      '終了時間は開始時間より後にしてください。';

    return;
  }

  const eventData = {
    id: editingEventId || createId(),
    title,
    date: eventDateInput.value,
    category: eventCategoryInput.value,
    start: eventStartInput.value,
    end: eventEndInput.value
  };

  if (editingEventId) {

    // 既存の予定を更新
    events = events.map(item =>
      item.id === editingEventId
        ? eventData
        : item
    );

  } else {

    // 新しい予定を追加
    events.push(eventData);
  }

  selectedDate = eventData.date;

  const [year, month] = selectedDate
    .split('-')
    .map(Number);

  displayedMonth = new Date(year, month - 1, 1);

  saveEvents();

  closeEventForm();
});


// ---------- 予定の削除 ----------

deleteEventButton.addEventListener('click', () => {
  if (!editingEventId) return;

  events = events.filter(
    event => event.id !== editingEventId
  );

  saveEvents();

  closeEventForm();
});


// ---------- ToDoの追加 ----------

todoForm.addEventListener('submit', event => {
  event.preventDefault();

  const text = todoInput.value.trim();

  if (!text) return;

  todos.push({
    id: createId(),
    text,
    completed: false
  });

  todoInput.value = '';

  saveAndRenderTodos();

  todoInput.focus();
});


// ---------- ToDoの保存 ----------

function saveAndRenderTodos() {
  localStorage.setItem(
    TODO_STORAGE_KEY,
    JSON.stringify(todos)
  );

  renderTodos();
}


// ---------- ToDoの表示 ----------

function renderTodos() {
  todoList.replaceChildren();

  for (const todo of todos) {
    const item = document.createElement('li');

    item.className =
      'todo-item' + (todo.completed ? ' completed' : '');

    // 完了チェックボックス
    const check = document.createElement('input');

    check.type = 'checkbox';
    check.checked = Boolean(todo.completed);

    check.setAttribute(
      'aria-label',
      `${todo.text}を完了にする`
    );

    check.addEventListener('change', () => {
      todo.completed = check.checked;

      saveAndRenderTodos();
    });

    // ToDoの文字
    const text = document.createElement('span');

    text.className = 'todo-text';
    text.textContent = todo.text;

    // 削除ボタン
    const deleteButton = document.createElement('button');

    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = '削除';

    deleteButton.setAttribute(
      'aria-label',
      `${todo.text}を削除`
    );

    deleteButton.addEventListener('click', () => {
      todos = todos.filter(
        item => item.id !== todo.id
      );

      saveAndRenderTodos();
    });

    item.append(check, text, deleteButton);

    todoList.append(item);
  }

  todoEmptyMessage.hidden = todos.length > 0;
}


// ---------- 最初の画面表示 ----------

renderCalendar();
renderEvents();
renderTodos();
