# Indexing & Query Optimization – Interactive Lesson

**Course:** Advanced Database Systems, Topic 5 of 7 ("Indexing and Query Optimization")
**Author:** Muhammad Zeeshan, ID 326131-83089, Group 4753

An interactive, self-paced module (~90 min) built with the *How to Develop an Interactive Lesson* guide. Students predict, test and explain why the same query can be 1,000× faster with the right index.

▶ **Live lesson:** https://muze1310-cloud.github.io/indexing-query-optimization-lesson/

## What's inside

| Step | Module element (How-To §5) | Interactive element | Learning outcome |
|---|---|---|---|
| 0 | Diagnostic | 3-question starting-point check with personalised focus areas | – |
| 1 | Practical situation | Slow "My orders" page, with a **prediction** you check later | – |
| 2 | Module outcome | Outcomes mapped to activities | LO1–LO4 |
| 3 | Short explanation | **Animated B+ tree explorer**: point and range search that counts page reads | LO1 |
| 4 | Activity A | **Cost lab**: sliders for rows, selectivity and index type; watch the optimizer's plan flip | LO2 |
| 5 | Activity B | **Real SQLite engine in the browser** (sql.js/WebAssembly): 200k rows, EXPLAIN before/after a composite index, timing log | LO3 |
| 6 | Activity C | **Branching mini cases**: choose an index for three workloads and see the consequences | LO4 |
| 7 | Knowledge check | 8-question quiz, each answer explained | LO1–LO4 |
| 8 | Summary & transition | Takeaways, final task with rubric (downloadable), self-assessment, link to Topic 6 | LO3–LO4 |

## Run it

- **Online:** open the GitHub Pages link.
- **Offline:** download the repository and open `index.html`. Step 5 needs internet once to load the SQLite engine from cdnjs. Everything else works offline.

## Files

```
index.html          lesson page
css/style.css       styles (responsive, dark mode, keyboard focus)
js/content.js       questions, cases and feedback text
js/tree.js          B+ tree explorer
js/costlab.js       simplified cost-based optimizer
js/sqllab.js        SQLite (sql.js) lab
js/app.js           progress, quizzes, final task
docs/course-design.md  design document (audience, outcomes, assessment, accessibility, pilot plan)
```

## Accessibility & workload

- Works on phones.
- Keyboard focus is visible.
- Live regions announce feedback to screen readers.
- Supports dark mode.
- No videos, so no captions are needed.
- Each step shows how long it takes.
- Progress is saved only in the student's own browser.

Source slides: Lecture 5, *Indexing and Query Optimization*. Running case: create the orders schema, run a selective query, inspect the plan, add a composite index, rerun and explain the plan change.
