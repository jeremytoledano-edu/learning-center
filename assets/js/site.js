const ninth = s => s.id === "python-9";
const webTopic = name => ["html","web","פיתוח אתרים"].includes(name?.toLowerCase());
const branches = s => ninth(s) ? ["Python","WEB"] : s.topics;
function ninthPage(subject, topic) {
  const web = webTopic(topic);
  const all = catalog.materials.filter(i => i.subject === subject.id);
  const nav = colored(element("nav", null, "topic-links"), subject);
  for (const name of branches(subject)) nav.append(active(link(name, route("subject",subject.id,name)), !!topic && web === (name === "WEB")));
  content.append(nav);
  if (!topic || !web) {
    content.append(element("h2","Python"));
    const tabs = colored(element("nav", null, "topic-links"), subject);
    for (const n of subject.topics.filter(n=>!webTopic(n) && n!=="Python"))
      tabs.append(active(link(n,route("subject",subject.id,n)),topic===n));
    content.append(tabs);
    if(topic && topic!=="Python") content.append(element("h3",topic));
    const items=all.filter(i=>!webTopic(i.topic) && (!topic || topic==="Python" || i.topic===topic));
    const exams=topic==="פונקציות" ? pythonExamList(items,subject) : null;
    if(exams){content.append(exams.list);if(exams.remaining.length)content.append(materialList(exams.remaining));}
    else content.append(materialList(items,"עדיין אין חומרים בנושא זה."));
  }
  if (!topic || web) {
    content.append(element("h2","WEB"));
    const rank=i=>i.url.endsWith("/web-studio.html")?0:i.url.endsWith("/jeremy-html-lesson.html")?1:2;
    content.append(materialList(all.filter(i=>webTopic(i.topic)).sort((a,b)=>rank(a)-rank(b))));
  }
}
import {nodeSubject, nodeTopic, nodeTitle, nodeCategories, nodeMaterials} from "./node-materials.js";

const content = document.querySelector("#content");
const navigation = document.querySelector("#navigation");
const input = document.querySelector("#query");
const menu = document.querySelector("#menu-button");
const openedSubjects = new Set();
const dateFormat = new Intl.DateTimeFormat("he-IL", {dateStyle: "medium", timeZone: "UTC"});
let catalog;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function link(text, href, className) {
  const node = element("a", text, className);
  node.href = href;
  return node;
}

function route(...parts) {
  return "#" + parts.map(encodeURIComponent).join("/");
}

function icon(subject) {
  const node = element("span", subject.icon, "icon");
  node.setAttribute("aria-hidden", "true");
  return node;
}

function colored(node, subject) {
  node.style.setProperty("--accent", subject.color);
  return node;
}

function active(node, current) {
  if (current) node.setAttribute("aria-current", "page");
  return node;
}

function topicLabel(subject, topic) {
  return subject.id === nodeSubject && topic === nodeTopic ? nodeTitle : topic;
}

function renderNavigation(current, topic, category) {
  navigation.replaceChildren(element("h2", "מקצועות"));
  if (current) openedSubjects.add(current.id);
  for (const subject of catalog.subjects) {
    const group = colored(element("div", null, "nav-group"), subject);
    const row = element("div", null, "nav-row");
    const subjectLink = active(link("", route("subject", subject.id)), current === subject && !topic);
    subjectLink.append(icon(subject), element("span", subject.name));
    row.append(subjectLink);
    if (subject.topics.length) {
      const topics = element("ul", null, "nav-topics");
      topics.id = "topics-" + subject.id;
      const toggle = element("button", "⌄", "topic-toggle");
      toggle.type = "button";
      toggle.setAttribute("aria-label", "תצוגת נושאים: " + subject.name);
      toggle.setAttribute("aria-controls", topics.id);
      const update = () => {
        const expanded = openedSubjects.has(subject.id);
        topics.hidden = !expanded;
        toggle.setAttribute("aria-expanded", String(expanded));
      };
      toggle.addEventListener("click", () => {
        if (openedSubjects.has(subject.id)) openedSubjects.delete(subject.id);
        else openedSubjects.add(subject.id);
        update();
      });
      for (const name of branches(subject)) {
        const item = element("li");
        const selected = current === subject && (ninth(subject) ? !!topic && name === (webTopic(topic) ? "WEB" : "Python") : name === topic);
        item.append(active(link(topicLabel(subject, name), route("subject", subject.id, name)), selected && !category));
        if (selected && subject.id === nodeSubject && name === nodeTopic) {
          const children = element("ul", null, "nav-topics");
          for (const entry of nodeCategories) {
            const child = element("li");
            child.append(active(link(entry.title, route("subject", subject.id, name, entry.id)),
              entry.id === category));
            children.append(child);
          }
          item.append(children);
        }
        topics.append(item);
      }
      row.append(toggle);
      group.append(row, topics);
      update();
    } else {
      group.append(row);
    }
    navigation.append(group);
  }
}

function isNew(date) {
  const age = Date.now() - Date.parse(date);
  return age >= 0 && age < 14 * 86400000;
}

function materialList(items, empty) {
  if (!items.length) return element("p", empty, "empty");
  const list = element("ul", null, "materials");
  for (const item of items) {
    const subject = catalog.subjects.find(subject => subject.id === item.subject);
    const card = colored(element("li", null, "material"), subject);
    const meta = element("div", null, "meta");
    meta.append(element("span", subject.name), element("span", item.topic), element("span", item.type, "type"));
    if (isNew(item.date)) meta.append(element("span", "חדש", "new"));
    if (item.date) {
      const time = element("time", dateFormat.format(new Date(item.date)));
      time.dateTime = item.date;
      meta.append(time);
    }
    card.append(meta, element("h3", item.title));
    if (item.description) card.append(element("p", item.description));
    const actions = element("div", null, "actions");
    const href = "./" + item.url;
    const external = link("פתיחה בלשונית חדשה", href);
    external.target = "_blank";
    external.rel = "noopener";
    actions.append(link("פתיחת החומר", href, "material-open"), external);
    card.append(actions);
    list.append(card);
  }
  return list;
}

function heading(title, description, className = "section-heading") {
  const node = element("div", null, className);
  node.append(element("h1", title));
  if (description) node.append(element("p", description));
  return node;
}

function home() {
  content.append(heading("מרכז הלמידה", "חומרי לימוד במדעי המחשב ובפיזיקה", "hero"), element("h2", "מקצועות הלימוד"));
  const grid = element("div", null, "subject-grid");
  for (const subject of catalog.subjects) {
    const card = colored(link("", route("subject", subject.id), "subject-card"), subject);
    card.append(icon(subject), element("h3", subject.name), element("p", subject.description),
      element("span", subject.count + " חומרי לימוד", "count"));
    grid.append(card);
  }
  content.append(grid, element("h2", "חומרי לימוד שנוספו לאחרונה"),
    materialList(catalog.materials.filter(item => item.date).slice(0, 6), "עדיין אין חומרים שנוספו לאחרונה."));
}

function pythonExamList(items, subject) {
  const list = element("ul", null, "materials");
  const remaining = new Map(items.map(item => [item.url.split("/").pop(), item]));
  const forms = [["A", "נוסח א׳"], ["B", "נוסח ב׳"]];
  for (const [form, label] of forms) {
    const row = colored(element("li", null, "material"), subject);
    const actions = element("div", null, "actions");
    row.append(element("h3", label), actions);
    for (const [audience, name] of [["students", "מבחן"], ["teacher", "פתרון"]]) {
      const filename = `python_exam_form_${form}_${audience}.html`;
      const item = remaining.get(filename);
      if (!item) continue;
      const action = link(name, "./" + item.url, audience === "students" ? "material-open" : undefined);
      action.setAttribute("aria-label", label + " – " + name);
      actions.append(action);
      remaining.delete(filename);
    }
    if (actions.childElementCount) list.append(row);
  }
  return remaining.size === items.length ? null : {list, remaining: [...remaining.values()]};
}

function nodePage(subject, category) {
  content.append(heading(nodeTitle, subject.name));
  const tabs = colored(element("nav", null, "topic-links"), subject);
  tabs.setAttribute("aria-label", "קטגוריות NODE");
  tabs.append(active(link("כל הקטגוריות", route("subject", nodeSubject, nodeTopic)), !category));
  for (const entry of nodeCategories) {
    tabs.append(active(link(entry.title, route("subject", nodeSubject, nodeTopic, entry.id)),
      entry.id === category));
  }
  content.append(tabs);
  for (const entry of nodeCategories.filter(entry => !category || entry.id === category)) {
    const section = element("section");
    section.append(element("h2", entry.title));
    const files = nodeMaterials.filter(item => item.category === entry.id);
    if (files.length) {
      const list = element("ul", null, "materials");
      for (const item of files) {
        const row = colored(element("li", null, "material"), subject);
        row.append(link(item.title, "./" + item.url));
        list.append(row);
      }
      section.append(list);
    } else {
      section.append(element("p", "אין קבצים בקטגוריה זו כרגע.", "empty"));
    }
    content.append(section);
  }
  const other = catalog.materials.filter(item => item.subject === nodeSubject
    && item.topic === nodeTopic && !item.category);
  if (!category && other.length) {
    content.append(element("h2", "חומרי לימוד נוספים"), materialList(other));
  }
}

function subjectPage(subject, topic, category) {
  if (subject.id === nodeSubject && topic === nodeTopic) {
    nodePage(subject, category);
    return;
  }
  content.append(heading(subject.name, subject.description));
  if (ninth(subject)) return ninthPage(subject,topic);
  if (subject.topics.length) {
    const topics = colored(element("nav", null, "topic-links"), subject);
    topics.setAttribute("aria-label", "נושאי המקצוע");
    topics.append(active(link("כל הנושאים", route("subject", subject.id)), !topic));
    for (const name of subject.topics) {
      topics.append(active(link(topicLabel(subject, name), route("subject", subject.id, name)), topic === name));
    }
    content.append(topics);
  }
  const items = catalog.materials.filter(item => item.subject === subject.id && (!topic || item.topic === topic));
  if (subject.id === "mechanics") {
    const order = ["kinematics_hebrew.html", "kinematics_graphs_hebrew.html", "kinematics_constant_acceleration_hebrew.html"];
    const rank = item => { const i = order.indexOf(item.url.split("/").pop()); return i < 0 ? order.length : i; };
    items.sort((a, b) => rank(a) - rank(b));
  }
  content.append(element("h2", topic || "חומרי לימוד"));
  const exams = subject.id === "python-9" && topic === "פונקציות" ? pythonExamList(items, subject) : null;
  if (exams) {
    content.append(exams.list);
    if (exams.remaining.length) content.append(materialList(exams.remaining));
  } else {
    content.append(materialList(items, "עדיין אין חומרי לימוד בתצוגה זו."));
  }
}

function normalize(text) {
  return text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function search(query) {
  const terms = normalize(query).split(" ").filter(Boolean);
  const items = terms.length ? catalog.materials.filter(item => {
    const subject = catalog.subjects.find(subject => subject.id === item.subject);
    const index = normalize([item.title, subject.name, subject.id, item.topic, item.type,
      item.description, ...item.keywords].join(" "));
    return terms.every(term => index.includes(term));
  }) : [];
  content.append(heading("תוצאות חיפוש", query ? "חיפוש עבור " + query : undefined),
    element("p", items.length + " חומרי לימוד נמצאו"),
    materialList(items, "לא נמצאו חומרים מתאימים."));
}

function render() {
  let parts;
  try {
    parts = location.hash.slice(1).split("/").map(decodeURIComponent);
  } catch {
    parts = [];
  }
  const [page, key, topic, category] = parts;
  if (page === "content") return;
  const subject = page === "subject" && catalog.subjects.find(subject => subject.id === key);
  content.replaceChildren();
  renderNavigation(subject, topic, category);
  input.value = page === "search" ? key || "" : "";
  const validCategory = !category || (key === nodeSubject && topic === nodeTopic
    && nodeCategories.some(entry => entry.id === category));
  if (subject && (!topic || subject.topics.includes(topic) || branches(subject).includes(topic)) && validCategory) {
    subjectPage(subject, topic, category);
  }
  else if (page === "search") search(input.value);
  else if (!page || page === "home") home();
  else content.append(heading("העמוד לא נמצא"), link("חזרה לדף הבית", "#home"));
  const title = content.querySelector("h1").textContent;
  document.title = title === "מרכז הלמידה" ? "מרכז הלמידה | מדעי המחשב ופיזיקה" : title + " | מרכז הלמידה";
}

function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  document.body.classList.toggle("menu-open", open);
}

menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
navigation.addEventListener("click", event => {
  if (event.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menu.focus();
  }
});

try {
  const response = await fetch(new URL("../../data/catalog.json", import.meta.url));
  if (!response.ok) throw new Error("Catalog HTTP status " + response.status);
  catalog = await response.json();
  for(const item of catalog.materials.filter(i=>i.subject==="python-9")){
    item.keywords.push(...(webTopic(item.topic)?["WEB","HTML"]:["Python","פייתון"]));
  }
  const nodeCourse = catalog.subjects.find(subject => subject.id === nodeSubject);
  if (nodeCourse?.topics.includes(nodeTopic)) {
    for (const item of nodeMaterials) {
      const index = catalog.materials.findIndex(material => material.url === item.url);
      if (index === -1) {
        catalog.materials.push(item);
        nodeCourse.count++;
      } else {
        const generated = catalog.materials[index];
        catalog.materials[index] = {...generated, ...item, date: item.date ?? generated.date};
      }
    }
  }
  document.querySelector("#search").addEventListener("submit", event => {
    event.preventDefault();
    const query = input.value.trim();
    location.hash = query ? route("search", query) : "#home";
  });
  window.addEventListener("hashchange", () => {
    const skip = location.hash === "#content";
    render();
    if (!skip) setMenu(false);
    content.focus();
    if (!skip) window.scrollTo(0, 0);
  });
  if (location.hash === "#content") history.replaceState(null, "", "#home");
  render();
} catch (error) {
  console.error(error);
  content.replaceChildren(heading("לא ניתן לטעון את קטלוג הלימוד", "אפשר לרענן את הדף ולנסות שוב."));
}
