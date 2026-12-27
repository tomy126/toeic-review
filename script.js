const form = document.getElementById("problemForm");

let problems = JSON.parse(

  localStorage.getItem("toeicProblems") || "[]"

);

let editingId = null;

function todayString() {

  const d = new Date();

  const y = d.getFullYear();

  const m = String(d.getMonth() + 1).padStart(2, "0");

  const day = String(d.getDate()).padStart(2, "0");

  return `${y}-${m}-${day}`;

}

function addDays(dateString, days) {

  const [y, m, d] = dateString.split("-").map(Number);

  const date = new Date(y, m - 1, d);

  date.setDate(date.getDate() + days);

  return [

    date.getFullYear(),

    String(date.getMonth() + 1).padStart(2, "0"),

    String(date.getDate()).padStart(2, "0")

  ].join("-");

}

function formatDate(dateString) {

  const [y, m, d] = dateString.split("-");

  return `${y}年${Number(m)}月${Number(d)}日`;

}

function saveProblems() {

  localStorage.setItem(

    "toeicProblems",

    JSON.stringify(problems)

  );

}

function displayProblems() {

  const today = todayString();

  const todayList = document.getElementById("todayList");

  const futureList = document.getElementById("futureList");

  const masteredList = document.getElementById("masteredList");

  todayList.innerHTML = "";

  futureList.innerHTML = "";

  masteredList.innerHTML = "";

  const active = problems.filter(p => !p.mastered);

  const mastered = problems.filter(p => p.mastered);

  document.getElementById("activeCount").textContent =

    active.length;

  document.getElementById("masteredCount").textContent =

    mastered.length;

  active.forEach(problem => {

    if (problem.nextReviewAt <= today) {

      renderProblem(problem, todayList, "today");

    } else {

      renderProblem(problem, futureList, "future");

    }

  });

  mastered.forEach(problem => {

    renderProblem(problem, masteredList, "mastered");

  });

  if (todayList.children.length === 0) {

    todayList.innerHTML =

      '<p class="empty">今日の復習はありません。</p>';

  }

  if (futureList.children.length === 0) {

    futureList.innerHTML =

      '<p class="empty">今後の復習予定はありません。</p>';

  }

  if (masteredList.children.length === 0) {

    masteredList.innerHTML =

      '<p class="empty">習得済みの問題はありません。</p>';

  }

}

function renderProblem(problem, container, type) {

  const card = document.createElement("div");

  card.className = "problem-card";

  const title = document.createElement("h3");

  title.textContent = "No." + problem.number;

  card.appendChild(title);

  const date = document.createElement("p");

  if (type === "today") {

    date.textContent = "復習日：今日";

  } else if (type === "future") {

    date.textContent =

      "次回の復習：" + formatDate(problem.nextReviewAt);

  } else {

    date.textContent = "習得済み";

  }

  card.appendChild(date);

  const actions = document.createElement("div");

  actions.className = "actions";

  if (type === "today") {

    const correct = makeButton("正解", "correct", () => {

      markCorrect(problem.id);

    });

    const incorrect = makeButton("不正解", "incorrect", () => {

      markIncorrect(problem.id);

    });

    actions.append(correct, incorrect);

  }

  if (type === "mastered") {

    const restore = makeButton("復習リストに戻す", "edit", () => {

      restoreProblem(problem.id);

    });

    actions.appendChild(restore);

  }

  if (type !== "mastered") {

    const edit = makeButton("編集", "edit", () => {

      editProblem(problem.id);

    });

    actions.appendChild(edit);

  }

  const remove = makeButton("削除", "delete", () => {

    deleteProblem(problem.id);

  });

  actions.appendChild(remove);

  card.appendChild(actions);

  container.appendChild(card);

}

function makeButton(text, className, callback) {

  const button = document.createElement("button");

  button.textContent = text;

  button.className = className;

  button.addEventListener("click", callback);

  return button;

}

// 新規登録

form.addEventListener("submit", event => {

  event.preventDefault();

  const number = document.getElementById("number")

    .value.trim();

  if (!number) return;

  const duplicate = problems.some(

    p => p.number === number && p.id !== editingId

  );

  if (duplicate) {

    alert("この問題番号は既に登録されています。");

    return;

  }

  if (editingId !== null) {

    const problem = problems.find(p => p.id === editingId);

    if (problem) problem.number = number;

  } else {

    const today = todayString();

    problems.push({

      id: Date.now(),

      number,

      firstMissedAt: today,

      nextReviewAt: addDays(today, 0),

      stage: "next-day",

      mastered: false

    });

  }

  saveProblems();

  displayProblems();

  resetForm();

});

// 正解

function markCorrect(id) {

  const problem = problems.find(p => p.id === id);

  if (!problem) return;

  if (!confirm(`No.${problem.number} を習得済みにしますか？`)) {

    return;

  }

  problem.mastered = true;

  problem.masteredAt = todayString();

  saveProblems();

  displayProblems();

}

// 不正解

function markIncorrect(id) {

  const problem = problems.find(p => p.id === id);

  if (!problem) return;

  if (!confirm(`No.${problem.number} を不正解として記録しますか？`)) {

    return;

  }

  if (problem.stage === "next-day") {

    problem.nextReviewAt = addDays(problem.firstMissedAt, 7);

    problem.stage = "weekly";

  } else {

    problem.nextReviewAt = addDays(todayString(), 7);

  }

  saveProblems();

  displayProblems();

  alert(

    "不正解を記録しました。\n次回：" +

    formatDate(problem.nextReviewAt)

  );

}

// 習得済みから復習に戻す

function restoreProblem(id) {

  const problem = problems.find(p => p.id === id);

  if (!problem) return;

  problem.mastered = false;

  problem.firstMissedAt = todayString();

  problem.nextReviewAt = addDays(todayString(), 1);

  problem.stage = "next-day";

  delete problem.masteredAt;

  saveProblems();

  displayProblems();

}

// 編集

function editProblem(id) {

  const problem = problems.find(p => p.id === id);

  if (!problem) return;

  editingId = id;

  document.getElementById("number").value = problem.number;

  document.getElementById("submitButton").textContent =

    "更新する";

  document.getElementById("cancelButton").hidden = false;

  window.scrollTo({ top: 0, behavior: "smooth" });

}

// 削除

function deleteProblem(id) {

  if (!confirm("この問題を完全に削除しますか？")) return;

  problems = problems.filter(p => p.id !== id);

  saveProblems();

  displayProblems();

  resetForm();

}

// フォーム初期化

function resetForm() {

  form.reset();

  editingId = null;

  document.getElementById("submitButton").textContent =

    "登録する";

  document.getElementById("cancelButton").hidden = true;

}

document.getElementById("cancelButton").addEventListener(

  "click",

  resetForm

);

// 以前のデータを新形式に合わせる

problems.forEach(problem => {

  if (problem.mastered === undefined) {

    problem.mastered = false;

  }

  if (!problem.firstMissedAt) {

    problem.firstMissedAt = todayString();

  }

  if (!problem.nextReviewAt) {

    problem.nextReviewAt = addDays(todayString(), 1);

  }

  if (!problem.stage) {

    problem.stage = "next-day";

  }

});

saveProblems();

displayProblems();
 