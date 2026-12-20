"""Index public HTML and Queue PDFs without modifying any teaching material."""
import argparse
from collections import defaultdict
from datetime import date
from html.parser import HTMLParser
import json
from pathlib import Path
import subprocess
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
TYPES = {"summary": "סיכום", "practice": "תרגול",
         "interactive": "תרגול אינטראקטיבי", "example": "דוגמה"}


class Metadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_title = False
        self.title = []
        self.meta = {}

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "title":
            self.in_title = True
        if tag == "meta" and attrs.get("name") and attrs.get("content"):
            self.meta[attrs["name"].lower()] = attrs["content"].strip()

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title.append(data)


def git_dates():
    result = subprocess.run(
        ["git", "log", "--full-history", "--format=@%as", "--name-only",
         "--diff-filter=A", "--no-renames", "-m", "-z", "--", "materials"],
        cwd=ROOT, capture_output=True, encoding="utf-8", check=False,
    )
    dates = {}
    stamp = None
    for token in result.stdout.split("\0"):
        token = token.strip("\n")
        if token.startswith("@"):
            stamp = token[1:]
        elif token.startswith("materials/") and stamp:
            dates[token] = stamp
    return dates


def normalized(value):
    return " ".join(value.casefold().replace("-", " ").replace("_", " ").split())


def material(path, subject, topics, dates):
    relative = path.relative_to(ROOT).as_posix()
    parts = path.relative_to(ROOT / "materials" / subject["id"]).parts
    parser = Metadata()
    if path.suffix.lower() == ".pdf":
        parser.meta["learning-type"] = "practice"
        parser.meta["learning-title"] = path.stem
    else:
        parser.feed(path.read_text(encoding="utf-8-sig", errors="replace"))
    meta = parser.meta
    raw_topic = meta.get("learning-topic") or (parts[0] if len(parts) > 1 else "")
    match = next((topic for topic in topics if normalized(raw_topic) in
                  {normalized(name) for name in topic}), None)
    if not raw_topic:
        match = next((topic for topic in topics if any(
            f" {normalized(name)} " in f" {normalized(path.stem)} " for name in topic
        )), None)
    topic = match[0] if match else raw_topic or "כללי"
    stamp = meta.get("learning-date") or dates.get(relative)
    try:
        stamp = date.fromisoformat(stamp).isoformat()
    except (ValueError, TypeError):
        stamp = dates.get(relative)
    kind = meta.get("learning-type", "summary")
    return {
        "title": meta.get("learning-title") or " ".join("".join(parser.title).split())
        or path.stem.replace("_", " ").replace("-", " "),
        "subject": subject["id"], "topic": topic,
        "type": TYPES.get(kind, kind if kind in TYPES.values() else TYPES["summary"]),
        "description": meta.get("description", ""), "date": stamp,
        "keywords": [word.strip() for word in meta.get("keywords", "").split(",")
                     if word.strip()] + (match[1:] if match else []),
        "url": quote(relative),
    }


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--output", type=Path, default=ROOT / "data" / "catalog.json")
    args = cli.parse_args()
    subjects = json.loads((ROOT / "data" / "subjects.json").read_text(encoding="utf-8"))
    dates = git_dates()
    materials = []
    for subject in subjects:
        folder = ROOT / "materials" / subject["id"]
        topics = [[topic] if isinstance(topic, str) else topic for topic in subject["topics"]]
        items = [material(path, subject, topics, dates)
                 for path in sorted(folder.rglob("*"))
                 if path.is_file() and not path.is_symlink()
                 and (path.suffix.lower() in {".html", ".htm"}
                      or (subject["id"] == "java-11"
                          and path.parent == folder / "Queue"
                          and path.suffix.lower() == ".pdf"))
                 and not any(part.startswith(".") for part in path.relative_to(folder).parts)]
        by_topic = defaultdict(int)
        for item in items:
            by_topic[item["topic"]] += 1
        subject["topics"] = list(dict.fromkeys([topic[0] for topic in topics] + list(by_topic)))
        subject["count"] = len(items)
        materials.extend(items)
    materials.sort(key=lambda item: item["date"] or "", reverse=True)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps({"subjects": subjects, "materials": materials},
                                     ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
