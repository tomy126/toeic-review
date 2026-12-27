const form = document.getElementById("problemForm");
const chapterSelect = document.getElementById("chapter");
let categorySelect = document.getElementById("category");
const numberInput = document.getElementById("number");
let problems = JSON.parse(
 localStorage.getItem("toeicProblems") || "[]"
);
let editingId = null;
// 章ごとの区分
const categories = {
 "1章": ["トレーニング", "基礎", "応用", "発展"],
 "2章": ["トレーニング", "実戦"],
 "3章": ["トレーニング", "実戦"],
 "4章": ["トレーニング", "実戦"],
 "5章": ["トレーニング", "実戦"],
 "6章": ["トレーニング", "実戦"],
 "7章": ["トレーニング", "実戦"],
 "未設定": ["未設定"]
};
// 区分の選択肢を更新
function updateCategories(selectedCategory = "") {
  const chapter = chapterSelect.value;
  const options = categories[chapter] || [];

  // 新しい選択欄を作成
  const newSelect = document.createElement("select");

  newSelect.id = "category";
  newSelect.required = true;

  // 選択肢を追加
  options.forEach(category => {
    const option = document.createElement("option");

    option.value = category;
    option.textContent = category;

    newSelect.appendChild(option);
  });

  // 以前の選択欄と丸ごと交換
  categorySelect.replaceWith(newSelect);

  // 新しい選択欄を参照
  categorySelect = newSelect;

  // 編集時の選択内容を復元
  if (options.includes(selectedCategory)) {
    categorySelect.value = selectedCategory;
  }
}
chapterSelect.addEventListener("change", () => {
 updateCategories();
});
// 日付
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
// 保存
function saveProblems() {
 localStorage.setItem(
   "toeicProblems",
   JSON.stringify(problems)
 );
}
// 一覧表示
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
// 問題カード
function renderProblem(problem, container, type) {
 const card = document.createElement("div");
 card.className = "problem-card";
 const title = document.createElement("h3");
 title.textContent =
   `${problem.chapter}・${problem.category}　No.${problem.number}`;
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
// ボタン作成
function makeButton(text, className, callback) {
 const button = document.createElement("button");
 button.textContent = text;
 button.className = className;
 button.addEventListener("click", callback);
 return button;
}
// 新規登録・編集
form.addEventListener("submit", event => {
 event.preventDefault();
 const chapter = chapterSelect.value;
 const category = categorySelect.value;
 const number = numberInput.value.trim();
 if (!chapter || !category || !number) return;
 // 同じ章・区分・番号の重複を防止
 const duplicate = problems.some(p =>
   p.chapter === chapter &&
   p.category === category &&
   p.number === number &&
p.id !== editingId
 );
 if (duplicate) {
   alert("この章・区分・問題番号は既に登録されています。");
   return;
 }
 if (editingId !== null) {
   const problem = problems.find(p => p.id === editingId);
   if (problem) {
     problem.chapter = chapter;
     problem.category = category;
     problem.number = number;
   }
 } else {
   const today = todayString();
   problems.push({
     id: Date.now(),
     chapter,
     category,
     number,
     firstMissedAt: today,
     nextReviewAt: addDays(today, 1),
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
 if (!confirm(
   `${problem.chapter}・${problem.category} No.${problem.number} を習得済みにしますか？`
 )) {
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
 if (!confirm(
   `${problem.chapter}・${problem.category} No.${problem.number} を不正解として記録しますか？`
 )) {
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
 chapterSelect.value = problem.chapter;
 updateCategories(problem.category);
 numberInput.value = problem.number;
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
 if (editingId === id) {
   resetForm();
 }
}
// フォーム初期化
function resetForm() {
 form.reset();
 editingId = null;
 chapterSelect.value = "1章";
 updateCategories();
 document.getElementById("submitButton").textContent =
   "登録する";
 document.getElementById("cancelButton").hidden = true;
}
// キャンセル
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
 // 以前の登録には章・区分を追加
 if (!problem.chapter) {
   problem.chapter = "未設定";
 }
 if (!problem.category) {
   problem.category = "未設定";
 }
});
// 初期表示
updateCategories();
saveProblems();
displayProblems();