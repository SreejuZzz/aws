"""Add the exam-prep layer to the static site in ../site.

Creates exam-guide.html, extras.html and mock-exam.html from the shell of an
existing page, adds an "Exam prep" menu to every page, appends a practice
question section to each group page, and adds exam-prep cards to the home page.

Safe to re-run: it removes what it added before adding it again.
Usage: python3 tools/add_exam_prep.py
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
CONTENT = ROOT / "tools" / "content"
AUTHOR = "Sreejith MS"

GROUPS = ["compute", "networking", "cost", "security", "storage", "database",
          "analytics-ml", "migration", "management", "serverless", "containers",
          "integration", "devtools"]

PREP = [  # (slug, menu label, title, intro)
    ("extras", "Also on the exam", "Also on the exam",
     "Services the SAA-C03 exam often uses that are not in the syllabus PDF: Global Accelerator, API Gateway, Cognito, secrets, threat detection, Config, Systems Manager, Shield and more."),
    ("exam-guide", "Exam guide &amp; Well-Architected", "Exam guide: domains, Well-Architected and DR",
     "How the exam works, what each of the four domains covers and where to read it in these notes, the six Well-Architected pillars, disaster recovery strategies and a keyword cheat sheet."),
    ("mock-exam", "Mock exam (65 questions)", "Mock exam",
     "65 new exam-style questions weighted like the real exam, with a 130-minute timer, flag-for-review, a score per domain and an explanation for every answer."),
]

START, END = "<!--exam-prep:start-->", "<!--exam-prep:end-->"


def count_questions():
    counts = {}
    for f in ("questions-groups.js", "questions-mock.js"):
        for g in re.findall(r'\{id:"[^"]+",g:"([a-z-]+)"', (SITE / "assets" / f).read_text()):
            counts[g] = counts.get(g, 0) + 1
    return counts


def strip_marked(html):
    return re.sub(re.escape(START) + r".*?" + re.escape(END), "", html, flags=re.S)


def prep_menu(current):
    links = []
    for slug, label, _, _ in PREP:
        cur = ' class="cur"' if slug == current else ""
        icon = {"extras": "+", "exam-guide": "★", "mock-exam": "✎"}[slug]
        links.append(f'<a href="{slug}.html"{cur}><span><span class="num">{icon}</span>{label}</span></a>')
    is_open = " open" if current in {s for s, *_ in PREP} or current == "home" else ""
    return f'{START}<details{is_open}><summary>Exam prep</summary>{"".join(links)}</details>{END}'


def add_menu(html, page):
    html = strip_marked(html)
    # insert right after the "All 13 syllabus groups" details block
    i = html.index("</details>", html.index("<summary>All 13 syllabus groups</summary>")) + len("</details>")
    return html[:i] + "\n  " + prep_menu(page) + html[i:]


def scripts(html, files):
    html = re.sub(r'<script src="assets/(questions-[a-z]+|quiz)\.js"></script>\n', "", html)
    tags = "".join(f'<script src="assets/{f}"></script>\n' for f in files)
    return html.replace('<script src="assets/notes.js"></script>', tags + '<script src="assets/notes.js"></script>')


def practice_section(slug, n):
    return (f'{START}<section class="card" id="practice" data-topic data-nav="Practice questions">'
            f'<header><div class="svcico" style="background:linear-gradient(135deg,#037f0c,#025c09)">?</div>'
            f'<h2>Practice questions</h2><div class="sub">{n} exam-style questions on this page\'s topics. '
            f'Pick an answer, press <b>Check answer</b>, and read why. Your answers are saved in this browser.</div></header>'
            f'<div class="body"><div class="quiz" data-group="{slug}"></div>'
            f'<p style="margin-top:14px">Ready for a full test? <a href="mock-exam.html">Take the 65-question mock exam →</a></p>'
            f'</div></section>{END}\n')


def update_group(slug, n):
    p = SITE / f"{slug}.html"
    html = strip_marked(p.read_text())
    html = add_menu(html, slug)
    html = html.replace('<div class="pn">', practice_section(slug, n) + '<div class="pn">', 1)
    html = re.sub(r'<span>\d+ practice questions</span>', "", html)
    html = html.replace("<span>Simple English</span>", f"<span>{n} practice questions</span><span>Simple English</span>", 1)
    if slug == "devtools":  # last group now leads into exam prep
        html = re.sub(r'<a class="nx" href="index.html"><small>Done →</small><b>Back to all groups</b></a>',
                      '<a class="nx" href="extras.html"><small>Next →</small><b>Also on the exam</b></a>', html)
    html = scripts(html, ["questions-groups.js", "quiz.js"])
    p.write_text(html)


def build_prep_page(idx, counts):
    slug, _, title, intro = PREP[idx]
    shell = (SITE / "devtools.html").read_text()
    shell = strip_marked(shell)
    head, rest = shell.split("<main>", 1)
    head = re.sub(r"<title>.*?</title>", f"<title>{title} · AWS SAA-C03 Notes — {AUTHOR}</title>", head)
    head = head.replace('data-page="devtools"', f'data-page="{slug}"')
    head = head.replace('<a href="devtools.html" class="cur">', '<a href="devtools.html">')
    if slug == "mock-exam":  # no lab progress bar on the exam page
        head = re.sub(r'<div class="prog">.*?</div></div>\n?', "", head, flags=re.S)
    head = add_menu(head, slug)

    if slug == "mock-exam":
        body = ('<section class="card" id="exam" data-nav="Mock exam"><header><div class="svcico" style="background:linear-gradient(135deg,#f78e04,#c8511b)">✎</div>'
                '<h2>SAA-C03 mock exam</h2><div class="sub">Do it in one sitting, like the real thing. Your answers are saved in this browser, so you can resume if the page closes.</div></header>'
                '<div class="body"><div class="alert info"><b>Before you start</b>The real exam has 65 questions in 130 minutes. '
                'These 65 questions are new (not repeated from the notes pages) and split by domain like the real exam: 20 Secure, 17 Resilient, 16 High-performing, 12 Cost-optimized. '
                'Some questions ask you to choose TWO answers. Aim for 80% or more before booking.</div>'
                '<div id="mock"></div></div></section>')
        files = ["questions-groups.js", "questions-mock.js", "quiz.js"]
    else:
        body = (CONTENT / f"{slug}.html").read_text()
        if slug == "extras":
            body += practice_section("extras", counts.get("extras", 0))
            files = ["questions-mock.js", "quiz.js"]
        else:
            files = []

    prev_slug, prev_title = ("devtools", "Developer Tools") if idx == 0 else (PREP[idx - 1][0], PREP[idx - 1][2])
    if idx < len(PREP) - 1:
        nxt = f'<a class="nx" href="{PREP[idx + 1][0]}.html"><small>Next →</small><b>{PREP[idx + 1][2]}</b></a>'
    else:
        nxt = '<a class="nx" href="index.html"><small>Done →</small><b>Back to all groups</b></a>'
    n_labs = len(re.findall(r'class="lab" data-lab="(?!clean")', body))
    meta = [f"<span>{counts.get(slug, 0) if slug != 'mock-exam' else 65} questions</span>"] if slug != "exam-guide" else ["<span>4 domains</span>", "<span>6 pillars</span>"]
    if n_labs:
        meta.append(f"<span>{n_labs} hands-on practices</span>")
    meta += ["<span>Simple English</span>", "<span>Checked against AWS docs, Dec 2026</span>"]
    notice = ('<div class="notice"><b>Before any lab:</b> Region <b style="color:var(--ink)">Mumbai (ap-south-1)</b> · Zero-spend budget set · '
              'Clean up the same day. <a href="index.html#rules">Read the lab rules</a></div>\n') if n_labs else ""
    main = f"""<main>
<div class="crumb"><a href="index.html">AWS SAA-C03</a> › <b>Exam prep</b> › {title}</div>
<section class="hero">
  <h1>{title}</h1>
  <p>{intro}</p>
  <div class="meta">{''.join(meta)}</div>
  <div class="who"><b>{AUTHOR}</b>Senior DevOps Engineer &amp; Cloud Architect · Synnefo Solutions</div>
</section>
{notice}{body}
<div class="pn"><a href="{prev_slug}.html"><small>← Previous</small><b>{prev_title}</b></a>{nxt}</div>
<footer><span>© Synnefo Solutions · Notes by <b>{AUTHOR}</b> · AWS SAA-C03 · Exam prep: {title}</span><span>Progress and answers are saved in this browser only.</span></footer>
</main>
</div>
<script src="assets/notes.js"></script>
</body>
</html>
"""
    html = scripts(head + main, files)
    (SITE / f"{slug}.html").write_text(html)


def update_home(counts):
    p = SITE / "index.html"
    html = strip_marked(p.read_text())
    html = add_menu(html, "home")
    total = sum(counts.values())
    cards = (f'{START}<h2 class="sechead">Exam preparation</h2><div class="ggrid">'
             f'<a class="gcard" href="exam-guide.html"><span class="gn">START HERE</span><h3>Exam guide</h3><ul>'
             f'<li><span>Exam format &amp; scoring</span></li><li><span>4 domains → where to read</span></li>'
             f'<li><span>Well-Architected (6 pillars)</span></li><li><span>Disaster recovery strategies</span></li>'
             f'<li><span>Keyword → answer cheat sheet</span></li></ul><span class="go">Open guide →</span></a>'
             f'<a class="gcard" href="extras.html"><span class="gn">FILL THE GAPS</span><h3>Also on the exam</h3><ul>'
             f'<li><span>Global Accelerator · API Gateway</span><span class="lv lab">LAB</span></li><li><span>Cognito · Secrets Manager</span><span class="lv lab">LAB</span></li>'
             f'<li><span>GuardDuty · Inspector · Security Hub</span><span class="lv lab">LAB</span></li><li><span>AWS Config · Systems Manager</span><span class="lv lab">LAB</span></li>'
             f'<li><span>Shield · Firewall Manager · ACM</span></li></ul><span class="go">Open notes →</span></a>'
             f'<a class="gcard" href="mock-exam.html"><span class="gn">TEST YOURSELF</span><h3>Mock exam</h3><ul>'
             f'<li><span>65 questions · 130 minutes</span></li><li><span>Weighted 30 / 26 / 24 / 20 %</span></li>'
             f'<li><span>Score per domain</span></li><li><span>Explanation for every answer</span></li>'
             f'<li><span>+ quick 20-question mixed quiz</span></li></ul><span class="go">Start →</span></a>'
             f'</div>{END}')
    html = html.replace('<h2 class="sechead">All syllabus groups</h2>', cards + '<h2 class="sechead">All syllabus groups</h2>', 1)
    html = re.sub(r"<span>\d+ practice questions</span>", "", html)
    html = html.replace('<div class="stats">', f'<div class="stats">{START}<span>{total} practice questions</span>{END}', 1)
    p.write_text(html)


def main():
    counts = count_questions()
    print("questions per page:", counts, "total", sum(counts.values()))
    for g in GROUPS:
        update_group(g, counts.get(g, 0))
    for i in range(len(PREP)):
        build_prep_page(i, counts)
    update_home(counts)
    print("done")


if __name__ == "__main__":
    main()
