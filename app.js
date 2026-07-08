/* ============================================================
   Interview Prep — app logic
   Data contract: each file in data/ pushes topic objects into
   window.QB:
   {
     id: 'javascript', title: 'JavaScript', icon: '⚡', order: 3,
     sections: [
       { title: 'Event Loop', questions: [
           { id: 'js-1', q: '…', a: '<p>HTML answer</p>',
             difficulty: 'easy'|'medium'|'hard', tags: ['…'] }
       ]}
     ]
   }
   ============================================================ */
(function () {
  'use strict';

  var STORAGE_KEY = 'interview-prep-progress-v1';
  var topics = (window.QB || []).slice().sort(function (a, b) {
    return (a.order || 99) - (b.order || 99);
  });

  /* ---------- state ---------- */
  var completed = loadProgress();
  var activeTopic = topics.length ? topics[0].id : null;
  var searchTerm = '';
  var difficultyFilter = 'all';
  var pendingOnly = false;

  function loadProgress() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch (e) {
      return new Set();
    }
  }

  function saveProgress() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(completed)));
  }

  /* ---------- helpers ---------- */
  function allQuestions(topic) {
    return topic.sections.reduce(function (acc, s) {
      return acc.concat(s.questions);
    }, []);
  }

  function topicStats(topic) {
    var qs = allQuestions(topic);
    var done = qs.filter(function (q) { return completed.has(q.id); }).length;
    return { done: done, total: qs.length, pct: qs.length ? Math.round((done / qs.length) * 100) : 0 };
  }

  function overallStats() {
    var total = 0, done = 0;
    topics.forEach(function (t) {
      var s = topicStats(t);
      total += s.total;
      done += s.done;
    });
    return { done: done, total: total, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  function matchesFilters(q) {
    if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false;
    if (pendingOnly && completed.has(q.id)) return false;
    if (searchTerm) {
      var hay = (q.q + ' ' + (q.tags || []).join(' ')).toLowerCase();
      if (hay.indexOf(searchTerm) === -1) return false;
    }
    return true;
  }

  function esc(s) {
    var d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  /* ---------- render: sidebar ---------- */
  function renderSidebar() {
    var nav = document.getElementById('topic-nav');
    nav.innerHTML = '';
    topics.forEach(function (t) {
      var s = topicStats(t);
      var btn = document.createElement('button');
      btn.className = 'nav-item' + (t.id === activeTopic ? ' active' : '') + (s.pct === 100 ? ' done' : '');
      btn.innerHTML =
        '<div class="nav-item-row">' +
          '<span>' + (t.icon || '📚') + '</span>' +
          '<span class="nav-item-title">' + esc(t.title) + '</span>' +
          '<span class="nav-item-pct">' + s.done + '/' + s.total + '</span>' +
        '</div>' +
        '<div class="nav-progress"><div style="width:' + s.pct + '%"></div></div>';
      btn.title = t.title;
      btn.addEventListener('click', function () {
        activeTopic = t.id;
        renderSidebar();
        renderContent();
        window.scrollTo({ top: 0 });
      });
      nav.appendChild(btn);
    });

    var o = overallStats();
    document.getElementById('overall-pct').textContent = o.pct + '%';
    document.getElementById('overall-fill').style.width = o.pct + '%';
    document.getElementById('overall-count').textContent = o.done + ' / ' + o.total + ' completed';
  }

  /* ---------- render: content ---------- */
  function renderContent() {
    var content = document.getElementById('content');
    content.innerHTML = '';
    var topic = topics.find(function (t) { return t.id === activeTopic; });
    if (!topic) {
      content.innerHTML = '<div class="empty-state">No question data loaded. Check the files in <code>data/</code>.</div>';
      return;
    }

    var stats = topicStats(topic);
    var header = document.createElement('div');
    header.className = 'topic-header';
    header.innerHTML =
      '<h2>' + (topic.icon || '') + ' ' + esc(topic.title) + '</h2>' +
      '<div class="topic-meta">' + stats.done + ' of ' + stats.total + ' questions completed · ' + stats.pct + '%</div>' +
      '<div class="topic-progress"><div class="progress-track"><div class="progress-fill" style="width:' + stats.pct + '%"></div></div></div>';
    content.appendChild(header);

    var shown = 0;
    topic.sections.forEach(function (section) {
      var visible = section.questions.filter(matchesFilters);
      if (!visible.length) return;
      shown += visible.length;

      var h = document.createElement('h3');
      h.className = 'section-title';
      h.innerHTML = esc(section.title) + '<span class="section-count">' + visible.length + ' questions</span>';
      content.appendChild(h);

      visible.forEach(function (q) {
        content.appendChild(buildCard(q));
      });
    });

    if (!shown) {
      var empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = 'No questions match your search / filters.';
      content.appendChild(empty);
    }
  }

  function buildCard(q) {
    var card = document.createElement('div');
    card.className = 'q-card' + (completed.has(q.id) ? ' completed' : '');
    card.dataset.qid = q.id;

    var head = document.createElement('div');
    head.className = 'q-head';

    var check = document.createElement('input');
    check.type = 'checkbox';
    check.className = 'q-check';
    check.checked = completed.has(q.id);
    check.title = 'Mark as completed';
    check.addEventListener('click', function (e) {
      e.stopPropagation();
      toggleComplete(q.id, card, check);
    });

    var text = document.createElement('div');
    text.className = 'q-text';
    text.textContent = q.q;

    var badges = document.createElement('div');
    badges.className = 'q-badges';
    badges.innerHTML = '<span class="badge ' + q.difficulty + '">' + q.difficulty + '</span>';

    var chevron = document.createElement('span');
    chevron.className = 'q-chevron';
    chevron.textContent = '▶';

    head.appendChild(check);
    head.appendChild(text);
    head.appendChild(badges);
    head.appendChild(chevron);

    var answer = document.createElement('div');
    answer.className = 'q-answer';

    head.addEventListener('click', function () {
      var isOpen = card.classList.contains('open');
      if (!isOpen && !answer.dataset.rendered) {
        answer.innerHTML = q.a; // lazy render
        answer.dataset.rendered = '1';
      }
      card.classList.toggle('open');
    });

    card.appendChild(head);
    card.appendChild(answer);
    return card;
  }

  function toggleComplete(id, card, check) {
    if (completed.has(id)) {
      completed.delete(id);
      card.classList.remove('completed');
    } else {
      completed.add(id);
      card.classList.add('completed');
    }
    check.checked = completed.has(id);
    saveProgress();
    renderSidebar();
    // If "unfinished only" is on, re-render so the card disappears
    if (pendingOnly) renderContent();
  }

  /* ---------- toolbar ---------- */
  var searchInput = document.getElementById('search');
  var searchTimer = null;
  searchInput.addEventListener('input', function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      searchTerm = searchInput.value.trim().toLowerCase();
      renderContent();
    }, 180);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== searchInput) {
      e.preventDefault();
      searchInput.focus();
    }
    if (e.key === 'Escape' && document.activeElement === searchInput) {
      searchInput.value = '';
      searchTerm = '';
      searchInput.blur();
      renderContent();
    }
  });

  document.querySelectorAll('.filter-btn[data-difficulty]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      difficultyFilter = btn.dataset.difficulty;
      document.querySelectorAll('.filter-btn[data-difficulty]').forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
      renderContent();
    });
  });

  document.getElementById('pending-filter').addEventListener('click', function () {
    pendingOnly = !pendingOnly;
    this.classList.toggle('active', pendingOnly);
    renderContent();
  });

  /* ---------- footer actions ---------- */
  document.getElementById('reset-btn').addEventListener('click', function () {
    if (confirm('Reset ALL progress? This cannot be undone.')) {
      completed = new Set();
      saveProgress();
      renderSidebar();
      renderContent();
    }
  });

  document.getElementById('export-btn').addEventListener('click', function () {
    var blob = new Blob([JSON.stringify(Array.from(completed), null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'interview-prep-progress.json';
    a.click();
    URL.revokeObjectURL(a.href);
  });

  var importFile = document.getElementById('import-file');
  document.getElementById('import-btn').addEventListener('click', function () {
    importFile.click();
  });
  importFile.addEventListener('change', function () {
    var file = importFile.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var ids = JSON.parse(reader.result);
        if (!Array.isArray(ids)) throw new Error('bad format');
        completed = new Set(ids);
        saveProgress();
        renderSidebar();
        renderContent();
      } catch (e) {
        alert('Invalid progress file.');
      }
    };
    reader.readAsText(file);
    importFile.value = '';
  });

  /* ---------- sidebar collapse ---------- */
  var COLLAPSE_KEY = 'interview-prep-sidebar-collapsed';
  var app = document.getElementById('app');
  var toggleBtn = document.getElementById('sidebar-toggle');

  function applyCollapsed(collapsed) {
    app.classList.toggle('sidebar-collapsed', collapsed);
    toggleBtn.title = collapsed ? 'Expand sidebar' : 'Collapse sidebar';
    toggleBtn.setAttribute('aria-label', toggleBtn.title);
  }

  applyCollapsed(localStorage.getItem(COLLAPSE_KEY) === '1');

  toggleBtn.addEventListener('click', function () {
    var collapsed = !app.classList.contains('sidebar-collapsed');
    applyCollapsed(collapsed);
    localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
  });

  /* ---------- init ---------- */
  renderSidebar();
  renderContent();
})();
