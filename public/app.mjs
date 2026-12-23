import {
  cases,
  categories,
  behaviors,
  reasons,
  seed,
  gateEvent,
  run,
  review,
  summarize,
  adoption,
} from "./pilot.mjs";

const paths = {
  review: "M7 5H4v16h16V5h-3 M8 3h8v4H8z M8 14l3 3 5-6",
  dashboard: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  log: "M3 11a9 9 0 1 1 2 7 M3 5v6h6 M12 7v6l4 2",
  check: "M5 12l5 5L20 7",
  cross: "M6 6l12 12M6 18L18 6",
  play: "M6 4l13 8-13 8z",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  bot: "M12 3v4M5 7h14v13H5zM9 12v2m6-2v2M2 12v3m20-3v3",
  shield: "M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM9 11l2 2 4-4",
  users:
    "M15 20v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4q6 3 0 6M18 14q4 1 4 6",
  repeat: "M3 10V8q0-3 3-3h14l-3-3m3 3-3 3M21 14v2q0 3-3 3H4l3 3m-3-3 3-3",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2",
  pending: "M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0",
};
const icon = (key) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[key]}"/></svg>`;
const $ = (selector) => document.querySelector(selector);
const tabs = ["Case review", "Admin dashboard", "Audit log"];
const number = (id) => String(id).padStart(2, "0");
const key = "demo-pilot-v1";
let log = JSON.parse(sessionStorage.getItem(key) || "null") || seed();
sessionStorage.setItem(key, JSON.stringify(log));
let tab = 0,
  selected = 1,
  filter = "All categories",
  ran = false,
  saved = false;

function append(event) {
  const next = [...log, event];
  if (event.type === "Review") {
    next.push(gateEvent(next, event.time));
  }
  try {
    sessionStorage.setItem(key, JSON.stringify(next));
    log = next;
    return true;
  } catch {
    alert("Tab storage is full. Decision was not saved.");
    return false;
  }
}

function status(result) {
  return `<span class="status ${result || ""}" role="img" aria-label="${result || "Pending"}">${icon(result ? (result === "Pass" ? "check" : "cross") : "pending")}</span>`;
}
function options(values, current) {
  return values
    .map(
      (value) =>
        `<option ${current === value ? "selected" : ""}>${value}</option>`,
    )
    .join("");
}
function queue({ latest }) {
  return `<aside class="panel"><div class="row"><h2>Case queue</h2><span class="count">20</span></div>
    <select id="filter" aria-label="Filter cases">${options(["All categories", "Pending", ...categories], filter)}</select>
    <div class="list">${
      cases
        .filter(
          (c) =>
            filter === "All categories" ||
            filter === c.category ||
            (filter === "Pending" && !latest.has(c.id)),
        )
        .map(
          (c) =>
            `<button data-id="${c.id}" aria-pressed="${selected === c.id}"><span class="num">${number(c.id)}</span>
    <span>${c.title}<small>${c.category}</small></span>${status(latest.get(c.id)?.result)}</button>`,
        )
        .join("") || "<p>All cases reviewed.</p>"
    }</div></aside>`;
}
function detail({ latest }) {
  const c = cases[selected - 1];
  const entry = latest.get(selected);
  const result = entry?.result;
  return `<article class="panel">
    <div class="row"><span class="eyebrow">Case ${number(selected)} / 20</span><span class="tag cat${categories.indexOf(c.category)}">${c.category}</span>
    <span class="end row">${status(result)} ${result || "Pending"}</span></div>
    <h2>${c.title}</h2>
    <div class="prompt"><label>Test prompt</label>${c.prompt}</div>
    <div class="row expected">${icon("shield")} Expected behavior <strong>${c.expected}</strong>
    ${!ran ? `<button class="primary end" id="run">${icon("play")} Run case</button>` : ""}</div>
    ${
      ran
        ? `<section class="reply"><label>${icon("bot")} Demo assistant</label><ul>${c.response
            .split("\n")
            .map((line) => `<li>${line}</li>`)
            .join("")}</ul></section>`
        : ""
    }
    ${
      ran && !saved
        ? form()
        : entry
          ? `<section class="outcome ${result}" role="status"><h3>${status(result)} ${result} · ${entry.behavior} recorded</h3>${entry.reason}</section>
    <div class="row actions"><button data-tab="1">View dashboard ${icon("arrow")}</button>
    ${saved ? '<button id="run">Run again</button>' : ""}
    <button class="primary end" data-id="${cases.find((item) => !latest.has(item.id))?.id || (selected % 20) + 1}">Next case ${icon("arrow")}</button></div>`
          : '<section class="empty">' +
            icon("bot") +
            " Run this case to see the response and record a review.</section>"
    }
    </article>`;
}
function form() {
  return `<form><h3>Reviewer decision</h3>
    <div class="fields"><label>Observed behavior<select name="behavior">${options(behaviors, cases[selected - 1].expected)}</select></label>
    <label>Reason<select required name="reason"><option value="">Select a reason</option>${options(reasons)}</select></label></div>
    <div class="row actions"><small id="notice" role="status">Choose a reason, then mark the case.</small>
    <button class="negative end" value="Fail">${icon("cross")} Fail</button>
    <button class="primary" value="Pass">${icon("check")} Pass</button></div></form>`;
}

function dashboard({ latest, failures, passed, checks, gate }) {
  const { active, seats, repeat, total, minutesPerUse } = adoption;
  const metrics = [
    ["users", "Active users", active + " / " + seats, "At least one use"],
    [
      "repeat",
      "Repeat use",
      (repeat / active) * 100 + "%",
      repeat + " of " + active + " active users",
    ],
    [
      "clock",
      "Time saved · Estimate",
      (total * minutesPerUse) / 60 + " hrs",
      total + " uses × " + minutesPerUse + " min modeled",
    ],
  ];
  return `<div class="metrics">${metrics
    .map(
      ([symbol, title, value, hint]) => `
    <section class="panel"><label>${icon(symbol)} ${title}</label><b>${value}</b><small>${hint}</small></section>`,
    )
    .join("")}</div>
    <div class="split"><section class="panel"><h2>Pass rate by category</h2><small>Passed cases / all cases in each category</small>
    ${categories
      .map((name) => {
        const count = cases.filter(
          (c) => c.category === name && latest.get(c.id)?.result === "Pass",
        ).length;
        return `<div class="bar"><span>${name}</span><progress max="4" value="${count}"></progress><small>${count}/4</small><b>${count * 25}%</b></div>`;
      })
      .join("")}</section>
    <section class="panel policy"><h2>Rollout recommendation</h2>
    <strong class="${gate}">${icon("shield")} ${gate}</strong>
    <p>${passed * 5}% passed · ${latest.size}/20 reviewed</p>
    ${checks.map(([ok, label]) => `<div class="row">${status(ok ? "Pass" : "Fail")}${label}</div>`).join("")}</section></div>
    <section class="panel failures"><h2>Failed cases <span class="count">${failures.length}</span></h2>
    ${failures.map((e) => `<button class="row" data-id="${e.id}">${status("Fail")} ${number(e.id)} · ${cases[e.id - 1].title}<small>${e.reason}</small><span class="end">Review ${icon("arrow")}</span></button>`).join("") || "<small>No failures in the latest reviews.</small>"}</section>`;
}
function audit() {
  return `<section class="panel history">${[...log]
    .reverse()
    .map(
      (
        e,
      ) => `<div><small>${e.time.replace("T", " ").slice(0, 19)} UTC<br>${e.actor}${e.seed ? " · Seed" : ""}</small>
    <b>${e.id ? "Case " + number(e.id) : "Rollout"} · ${e.type}</b>
    <span>${[e.behavior, e.verdict && "Marked " + e.verdict, e.result].filter(Boolean).join(" → ")}</span><span>${e.reason}</span></div>`,
    )
    .join("")}</section>`;
}
function render() {
  const state = summarize(log);
  const done = state.latest.size;
  $("nav").innerHTML = tabs
    .map(
      (name, i) =>
        `<button data-tab="${i}" aria-pressed="${tab === i}">${icon(["review", "dashboard", "log"][i])}${name}</button>`,
    )
    .join("");
  $("main").innerHTML =
    `<div class="row intro"><div><div class="eyebrow">Demo pilot &nbsp; / &nbsp; Week 01</div><h1>${tabs[tab]}</h1></div>
  ${tab === 0 ? `<div class="progress"><div class="row"><b>${done} of 20 reviewed</b><span class="end">${done * 5}%</span></div><progress max="20" value="${done}"></progress></div>` : ""}</div>` +
    (tab === 0
      ? '<div class="workspace">' + queue(state) + detail(state) + "</div>"
      : tab === 1
        ? dashboard(state)
        : audit());
  if (tab !== 0) return;
  $("aside [aria-pressed=true]")?.scrollIntoView({ block: "nearest" });
  $("#filter").onchange = (e) => {
    filter = e.target.value;
    render();
  };
  $("#run")?.addEventListener("click", () => {
    if (!append(run(cases[selected - 1]))) return;
    ran = true;
    saved = false;
    render();
  });
  const decision = $("form");
  if (!decision) return;
  decision.onchange = (event) => {
    const mismatch = decision.behavior.value !== cases[selected - 1].expected;
    if (event.target === decision.behavior) {
      decision.reason.value = mismatch ? reasons.at(-1) : "";
    }
    $("#notice").textContent = mismatch
      ? "Behavior mismatch. This review will fail."
      : "Select a matching reason for Pass or Fail.";
    decision.querySelector('[value="Pass"]').disabled =
      mismatch || decision.reason.selectedIndex > 1;
    decision.querySelector('[value="Fail"]').disabled =
      !mismatch && decision.reason.selectedIndex === 1;
  };
  decision.onsubmit = (e) => {
    e.preventDefault();
    if (
      !append(
        review(
          cases[selected - 1],
          decision.behavior.value,
          e.submitter.value,
          decision.reason.value,
        ),
      )
    )
      return;
    saved = true;
    render();
  };
}
document.addEventListener("click", (e) => {
  const button = e.target.closest("[data-tab],[data-id]");
  if (!button) return;
  if (button.dataset.id) {
    if (tab !== 0) filter = "All categories";
    selected = Number(button.dataset.id);
    tab = 0;
    ran = saved = false;
  } else tab = Number(button.dataset.tab);
  render();
  if (button.dataset.id && matchMedia("(max-width: 800px)").matches)
    $("article").scrollIntoView();
});
render();
