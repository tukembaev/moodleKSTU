/* ==========================================================================
   Прототип: только переключение экранов/вкладок/шторок. Бизнес-логики нет.

   Атрибуты в разметке:
     data-tabs="group"  + внутри  data-tab="name"     — переключатель вкладок
     data-panel="group:name"                           — панель вкладки
     data-tab-go="group:name"                          — перейти на вкладку с любой кнопки
     ссылка page.html#group=name                       — открыть страницу сразу на вкладке
     data-sheet="id"                                   — открыть шторку #id
     data-close                                        — закрыть шторку, в которой лежит элемент
     data-toast="текст"                                — показать всплывающее сообщение
     data-select / data-select="multi"                 — выбор чипа/сегмента среди детей
     data-toggle="id"                                  — показать/скрыть элемент #id
     data-set-role="student|teacher"                   — сменить роль (сохраняется)
   Классы видимости по ролям: .only-student, .only-teacher
   ========================================================================== */
(function () {
  var d = document, root = d.documentElement;

  function load(key, fallback) {
    try { return localStorage.getItem("lms-" + key) || fallback; } catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem("lms-" + key, value); } catch (e) { /* file:// в приватном режиме */ }
  }

  // Роль и тема выставляются до отрисовки, чтобы не было мигания
  root.dataset.role = load("role", "student");
  root.dataset.theme = load("theme", "light");
  root.dataset.reports = load("reports", "1");
  root.dataset.mode = (hashState().mode) || root.dataset.mode || "points";

  /* ---------- Вкладки ---------- */
  function isShown(el) { return getComputedStyle(el).display !== "none"; }

  function activate(group, name) {
    d.querySelectorAll('[data-tabs="' + group + '"] [data-tab]').forEach(function (btn) {
      var on = btn.dataset.tab === name;
      btn.classList.toggle("is-active", on);
      if (on && btn.scrollIntoView) btn.scrollIntoView({ block: "nearest", inline: "center" });
    });
    d.querySelectorAll('[data-panel^="' + group + ':"]').forEach(function (panel) {
      panel.hidden = panel.dataset.panel !== group + ":" + name;
    });
  }

  function hashState() {
    var state = {};
    location.hash.replace(/^#/, "").split("&").forEach(function (pair) {
      var kv = pair.split("=");
      if (kv[0] && kv[1]) state[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1]);
    });
    return state;
  }

  function initTabs() {
    var wanted = hashState(), groups = {};
    d.querySelectorAll("[data-panel]").forEach(function (panel) {
      var group = panel.dataset.panel.split(":")[0];
      if (!groups[group]) groups[group] = panel.dataset.panel.split(":")[1];
    });
    d.querySelectorAll("[data-tabs]").forEach(function (holder) {
      if (groups[holder.dataset.tabs]) return;
      var first = holder.querySelector("[data-tab]");
      if (first) groups[holder.dataset.tabs] = first.dataset.tab;
    });
    Object.keys(groups).forEach(function (group) {
      var buttons = [].slice.call(d.querySelectorAll('[data-tabs="' + group + '"] [data-tab]'));
      var visible = buttons.filter(isShown);
      var current = visible.filter(function (b) { return b.classList.contains("is-active"); })[0];
      var name = wanted[group] || (current && current.dataset.tab) || (visible[0] && visible[0].dataset.tab) || groups[group];
      activate(group, name);
    });
  }

  /* ---------- Шторки и тост ---------- */
  function closeSheets() {
    d.querySelectorAll(".sheet.is-open").forEach(function (s) { s.classList.remove("is-open"); });
  }
  var toastTimer;
  function toast(text) {
    var app = d.querySelector(".app"), el = d.querySelector(".toast");
    if (!app) return;
    if (!el) { el = d.createElement("div"); el.className = "toast"; app.appendChild(el); }
    el.textContent = text;
    el.classList.add("is-open");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-open"); }, 2200);
  }

  /* ---------- Клики ---------- */
  function syncRange(input) {
    var out = d.querySelector('[data-range-out="' + input.dataset.range + '"]');
    if (out) out.textContent = input.value;
  }
  function refreshPeople() {
    var rows = [].slice.call(d.querySelectorAll("[data-student]"));
    if (!rows.length) return;
    var q = "";
    var filter = d.querySelector("[data-student-filter]");
    if (filter) q = filter.value.trim().toLowerCase();
    var left = 0;
    var shown = 0;
    rows.forEach(function (row) {
      if (row.dataset.removed) {
        row.hidden = true;
        return;
      }
      left += 1;
      var match = !q || (row.dataset.studentName || "").toLowerCase().indexOf(q) !== -1;
      row.hidden = !match;
      if (match) shown += 1;
    });
    d.querySelectorAll("[data-people-count]").forEach(function (el) { el.textContent = String(left); });
    var empty = d.getElementById("people-empty");
    var none = d.getElementById("people-none");
    if (empty) empty.hidden = left !== 0;
    if (none) none.hidden = left === 0 || shown !== 0;
  }
  d.addEventListener("input", function (e) {
    if (e.target.matches && e.target.matches("[data-range]")) syncRange(e.target);
    if (e.target.matches && e.target.matches("[data-student-filter]")) refreshPeople();
  });

  var THEME_TEMPLATES = {
    lc: "Лекционный материал по теме занятия",
    pr: "Практическое занятие по теме",
    lb: "Лабораторная работа по теме",
    srs: "Самостоятельная работа студента по теме",
    rgz: "Расчетно-графическое задание по теме"
  };
  var THEME_AUTO = {
    md: "Модуль дисциплины №3 для курса «Программирование на Python».",
    sb: "Силлабус для курса «Программирование на Python».",
    wp: "Рабочая программа для курса «Программирование на Python».",
    gl: "Глоссарии для курса «Программирование на Python»."
  };
  function themeKind(type) {
    if (!type) return "";
    if (type === "test") return "test";
    if (THEME_AUTO[type]) return "auto";
    if (THEME_TEMPLATES[type]) return "graded";
    return "plain";
  }
  function resetThemeChoices(form) {
    form.dataset.grade = "";
    form.dataset.schedule = "open";
    form.querySelectorAll("[data-grade], [data-schedule]").forEach(function (btn) {
      var box = btn.parentElement;
      if (!box || box.getAttribute("data-select") == null) return;
      [].forEach.call(box.children, function (child) {
        var on = child.hasAttribute("data-schedule") && child.dataset.schedule === "open";
        child.classList.toggle("is-active", on);
      });
    });
  }
  function applyThemeType(select) {
    var form = select.closest("[data-theme-form]");
    if (!form) return;
    var type = select.value;
    var kind = themeKind(type);
    form.dataset.kind = kind;
    resetThemeChoices(form);
    var note = form.querySelector("[data-auto-note]");
    if (note) note.textContent = THEME_AUTO[type] || "";
    var desc = form.querySelector("[data-theme-desc]");
    var custom = form.querySelector('[data-desc="custom"]');
    var template = form.querySelector('[data-desc="template"]');
    if (desc && kind === "graded") {
      desc.readOnly = true;
      desc.value = THEME_TEMPLATES[type] || "";
      if (custom) custom.hidden = false;
      if (template) template.hidden = true;
    }
  }
  d.addEventListener("change", function (e) {
    if (e.target.matches && e.target.matches("[data-theme-type]")) applyThemeType(e.target);
  });

  d.addEventListener("click", function (e) {
    var t = e.target, el;

    if (t.classList && t.classList.contains("sheet")) { closeSheets(); return; }

    // кнопка внутри карточки-ссылки (например «⋮» в строке темы) не должна уводить по ссылке
    var link = t.closest("a[href]");
    var inner = t.closest("button, label, [data-sheet], [data-toggle]");
    if (link && inner && inner !== link && link.contains(inner)) e.preventDefault();

    if ((el = t.closest("[data-set-role]"))) {
      save("role", el.dataset.setRole);
      if (!el.getAttribute("href")) location.reload();
    }
    if ((el = t.closest("[data-tab]"))) {
      var holder = el.closest("[data-tabs]");
      if (holder) activate(holder.dataset.tabs, el.dataset.tab);
    }
    if ((el = t.closest("[data-tab-go]"))) {
      var parts = el.dataset.tabGo.split(":");
      activate(parts[0], parts[1]);
    }
    if ((el = t.closest("[data-select]")) && t !== el) {
      var item = t;
      while (item.parentElement !== el) item = item.parentElement;
      if (el.dataset.select === "multi") item.classList.toggle("is-active");
      else if (!item.hasAttribute("data-sheet")) {
        [].forEach.call(el.children, function (c) { c.classList.toggle("is-active", c === item); });
      }
    }
    if ((el = t.closest("[data-grade]"))) {
      var gradeForm = el.closest("[data-theme-form]");
      if (gradeForm) gradeForm.dataset.grade = el.dataset.grade;
    }
    if ((el = t.closest("[data-schedule]"))) {
      var scheduleForm = el.closest("[data-theme-form]");
      if (scheduleForm) scheduleForm.dataset.schedule = el.dataset.schedule;
    }
    if ((el = t.closest("[data-desc]"))) {
      var descForm = el.closest("[data-theme-form]");
      var desc = descForm && descForm.querySelector("[data-theme-desc]");
      var typeSelect = descForm && descForm.querySelector("[data-theme-type]");
      if (desc && typeSelect) {
        var write = descForm.querySelector('[data-desc="custom"]');
        var back = descForm.querySelector('[data-desc="template"]');
        if (el.dataset.desc === "custom") {
          desc.readOnly = false;
          desc.value = "";
          desc.focus();
          if (write) write.hidden = true;
          if (back) back.hidden = false;
        } else {
          desc.readOnly = true;
          desc.value = THEME_TEMPLATES[typeSelect.value] || "";
          if (write) write.hidden = false;
          if (back) back.hidden = true;
        }
      }
    }
    if ((el = t.closest("[data-toggle]"))) {
      var target = d.getElementById(el.dataset.toggle);
      if (target) target.hidden = !target.hidden;
    }
    if ((el = t.closest("[data-remove-name]"))) {
      var removeSheet = d.getElementById(el.dataset.sheet || "");
      if (removeSheet) {
        removeSheet.dataset.removeId = el.dataset.removeId || "";
        var removeName = removeSheet.querySelector("[data-remove-target]");
        if (removeName) removeName.textContent = el.dataset.removeName;
      }
    }
    if ((el = t.closest("[data-remove-confirm]"))) {
      var confirmSheet = el.closest(".sheet");
      var removeId = confirmSheet && confirmSheet.dataset.removeId;
      var studentRow = removeId && d.querySelector('[data-student="' + removeId + '"]');
      if (studentRow) studentRow.dataset.removed = "1";
      refreshPeople();
    }
    if ((el = t.closest("[data-close]"))) closeSheets();
    if ((el = t.closest("[data-sheet]"))) {
      closeSheets();
      var sheet = d.getElementById(el.dataset.sheet);
      if (sheet) sheet.classList.add("is-open");
    }
    if ((el = t.closest("[data-toast]"))) toast(el.dataset.toast);
  });

  window.addEventListener("hashchange", function () {
    d.querySelectorAll("[data-if-hash]").forEach(function (el) {
      el.hidden = location.hash.indexOf(el.dataset.ifHash) === -1;
    });
    initTabs();
  });

  /* ---------- Панель прототипа (только на широком экране) ---------- */
  var SCREENS = [
    ["Вход", [["index.html", "Вход / выбор профиля"], ["invite.html", "Приглашение на курс"]]],
    ["Главные", [["today.html", "Сегодня"], ["courses.html", "Мои курсы"], ["search.html", "Поиск"], ["notifications.html", "Уведомления"], ["menu.html", "Профиль"]]],
    ["Курс", [["course.html", "Курс"], ["theme.html", "Тема"]]],
    ["Замечания", [["remarks.html", "Замечания"], ["remark-chat.html", "Переписка"]]],
    ["Профиль", [["profile.html", "Мой профиль"], ["user.html", "Карточка человека"]]]
  ];

  function buildDev() {
    var here = location.pathname.split("/").pop() || "index.html";
    var role = root.dataset.role, html = "";
    html += "<h4>Unet LMS · прототип</h4>";
    html += '<div class="dev__row">' +
      '<button class="dev__btn' + (role === "student" ? " is-active" : "") + '" data-set-role="student">Студент</button>' +
      '<button class="dev__btn' + (role === "teacher" ? " is-active" : "") + '" data-set-role="teacher">Преподаватель</button></div>';
    html += '<div class="dev__row">' +
      '<button class="dev__btn' + (root.dataset.theme === "dark" ? " is-active" : "") + '" data-dev="theme">Тёмная тема</button></div>';
    html += '<div class="dev__nav">';
    SCREENS.forEach(function (group) {
      html += "<b>" + group[0] + "</b>";
      group[1].forEach(function (s) {
        html += '<a href="' + s[0] + '"' + (s[0] === here ? ' class="is-active"' : "") + ">" + s[1] + "</a>";
      });
    });
    html += "</div>";
    var dev = d.createElement("aside");
    dev.className = "dev";
    dev.innerHTML = html;
    dev.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-dev]");
      if (!btn) return;
      if (btn.dataset.dev === "theme") save("theme", root.dataset.theme === "dark" ? "light" : "dark");
      location.reload();
    });
    d.body.appendChild(dev);
  }

  d.addEventListener("DOMContentLoaded", function () {
    var icons = window.ICONS || {};
    d.querySelectorAll("i[data-i]").forEach(function (el) {
      el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (icons[el.dataset.i] || "") + "</svg>";
    });
    d.querySelectorAll("[data-if-hash]").forEach(function (el) {
      el.hidden = location.hash.indexOf(el.dataset.ifHash) === -1;
    });
    initTabs();
    d.querySelectorAll("[data-range]").forEach(syncRange);
    buildDev();
    // переключатель темы внутри приложения (menu.html)
    d.querySelectorAll("[data-theme-switch]").forEach(function (input) {
      input.checked = root.dataset.theme === "dark";
      input.addEventListener("change", function () {
        root.dataset.theme = input.checked ? "dark" : "light";
        save("theme", root.dataset.theme);
      });
    });
  });
})();
