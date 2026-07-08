const createSection = document.getElementById("create-section");
const pollsSection = document.getElementById("polls-section");
const voteSection = document.getElementById("vote-section");
const pollsList = document.getElementById("polls-list");

let currentPollId = null;

document.getElementById("show-create").onclick = () => {
  createSection.classList.toggle("hidden");
};

document.getElementById("add-option").onclick = () => {
  const inputs = document.querySelectorAll(".option-input");
  if (inputs.length >= 6) return;
  const input = document.createElement("input");
  input.type = "text";
  input.className = "option-input";
  input.placeholder = `Option ${inputs.length + 1}`;
  document.getElementById("options-list").appendChild(input);
};

document.getElementById("create-poll").onclick = async () => {
  const question = document.getElementById("question").value.trim();
  const options = [...document.querySelectorAll(".option-input")]
    .map((i) => i.value.trim())
    .filter(Boolean);

  if (!question || options.length < 2) {
    alert("Add a question and at least 2 options");
    return;
  }

  await fetch("/api/polls", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, options }),
  });

  document.getElementById("question").value = "";
  document.querySelectorAll(".option-input").forEach((i) => (i.value = ""));
  createSection.classList.add("hidden");
  loadPolls();
};

async function loadPolls() {
  const res = await fetch("/api/polls");
  const polls = await res.json();
  pollsList.innerHTML = "";

  if (polls.length === 0) {
    pollsList.innerHTML = "<p>No polls yet. Create one above.</p>";
    return;
  }

  for (const poll of polls) {
    const card = document.createElement("div");
    card.className = "poll-card";
    card.innerHTML = `<strong>${poll.question}</strong><div class="meta">${poll.total} votes</div>`;
    card.onclick = () => openPoll(poll.id);
    pollsList.appendChild(card);
  }
}

async function openPoll(id) {
  currentPollId = id;
  const res = await fetch(`/api/polls/${id}`);
  const poll = await res.json();

  const voted = sessionStorage.getItem(`voted-${id}`);

  pollsSection.classList.add("hidden");
  createSection.classList.add("hidden");
  voteSection.classList.remove("hidden");

  document.getElementById("vote-question").textContent = poll.question;
  const optionsEl = document.getElementById("vote-options");
  const resultsEl = document.getElementById("results");
  optionsEl.innerHTML = "";
  resultsEl.innerHTML = "";

  if (voted) {
    optionsEl.classList.add("hidden");
    resultsEl.classList.remove("hidden");
    renderResults(poll, resultsEl);
  } else {
    optionsEl.classList.remove("hidden");
    resultsEl.classList.add("hidden");
    poll.options.forEach((opt, i) => {
      const btn = document.createElement("button");
      btn.className = "vote-btn";
      btn.textContent = opt;
      btn.onclick = () => castVote(id, i);
      optionsEl.appendChild(btn);
    });
  }
}

async function castVote(id, optionIndex) {
  const res = await fetch(`/api/polls/${id}/vote`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ optionIndex }),
  });
  const poll = await res.json();
  sessionStorage.setItem(`voted-${id}`, "1");

  document.getElementById("vote-options").classList.add("hidden");
  const resultsEl = document.getElementById("results");
  resultsEl.classList.remove("hidden");
  renderResults(poll, resultsEl);
}

function renderResults(poll, el) {
  el.innerHTML = "";
  for (const r of poll.results) {
    const div = document.createElement("div");
    div.className = "result-bar";
    div.innerHTML = `
      <div class="result-label"><span>${r.option}</span><span>${r.percent}% (${r.votes})</span></div>
      <div class="bar-track"><div class="bar-fill" style="width:${r.percent}%"></div></div>
    `;
    el.appendChild(div);
  }
}

document.getElementById("back-btn").onclick = () => {
  voteSection.classList.add("hidden");
  pollsSection.classList.remove("hidden");
  currentPollId = null;
  loadPolls();
};

loadPolls();