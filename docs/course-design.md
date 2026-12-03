# Course design: Topic 5, Indexing & Query Optimization (interactive module)

**Author:** Muhammad Zeeshan · ID 326131-83089 · Group 4753
**Method:** "How to Develop an Interactive Lesson" (steps 1–10)

## 1. Purpose and audience
- **Who:** Bachelor's and Master's students in Advanced Database Systems. They already know basic SQL (`SELECT`, `WHERE`, `CREATE TABLE`). They study in English and use laptops or phones.
- **Problem addressed:** students often think "an index makes queries fast" without knowing *when* and *why*. As a result they over-index, choose the wrong column order, or can't read an execution plan.
- **Measurable outcome:** *Students can build a schema, add a composite index, read the EXPLAIN plan before and after, and justify the choice using selectivity and read/write trade-offs.*
- **Time:** about 90 minutes, self-paced. Each step shows how long it takes.

## 2. Learning outcomes and assessment
| Outcome | How it is assessed |
|---|---|
| LO1 Explain B+ tree point and range lookup, and why hash indexes can't do ranges | B+ tree explorer (Step 3); quiz Q1–Q2 |
| LO2 Estimate selectivity and cardinality, and predict seq scan vs index scan | Cost lab challenges (Step 4); quiz Q3–Q4, Q7 |
| LO3 Create a composite index and explain the plan change | Real SQL lab (Step 5); final task |
| LO4 Choose an index for a workload and justify the trade-off | Mini cases (Step 6); quiz Q5–Q6; final task with rubric |

## 3–5. Format and module structure
The topic is one module that follows the How-To's repeatable 7-part structure:

1. **Practical question:** a slow "My orders" page on a 5-million-row table. Students make a prediction first.
2. **Outcome:** LO table.
3. **Short explanation:** text, a phone-book analogy, and an animated B+ tree.
4. **Activities:**
   - a cost-lab simulation
   - a real SQLite engine (WebAssembly)
   - branching mini cases
5. **Knowledge check:** 8 multiple-choice questions.
6. **Feedback:** every option has an explanation that names the misconception.
7. **Summary and transition:** key takeaways, then a lead-in to Topic 6 (Recovery: WAL must also restore index pages).

## 6. Why each interactive element exists
- **Prediction (Step 1 → checked in Step 5):** makes students commit to a hypothesis, then shows them the real result.
- **B+ tree explorer:** students *see* the logarithmic path and how a range follows the leaf chain. They compare index page reads with full-scan reads.
- **Cost lab:** students change the inputs and *compare outcomes*: the plan flips at a selectivity threshold. Hash and wrong column order show their limits. The challenges include self-checks.
- **Real SQL lab:** the plan comes from the real engine, as the slides require ("Plans are produced by the real engine"). It follows the slide 7–8 running case exactly. A bonus step shows why reversed column order is slower.
- **Mini cases:** realistic decisions (login lookup, analytical report, write-heavy IoT) with the consequence of each choice.

## 7. Assessment and feedback
- **Diagnostic** (Step 0) points each student to their focus areas.
- **Practice** activities have no penalty and can be repeated.
- **Final assessment:**
  - Quiz, with 6/8 as the target.
  - Final task (slide 8 deliverable): schema, query, plan before and after, and a trade-off justification.
  - The final task has a 5-point rubric and is downloaded as a .txt file to submit.
- **Self-assessment:** confidence rating for LO1–LO4.

## 8. Accessibility and workload
- Responsive layout down to 360 px.
- Light and dark mode.
- Visible keyboard focus.
- ARIA live regions announce feedback.
- Skip link.
- No video, so captions aren't needed.
- Everything works offline except the SQL engine. If it can't load, the page explains why and points to Sqlime or DB Fiddle.
- Workload per step is shown in the header (total ≈ 90 min).

## 9. Prototype and pilot plan
Pilot with 4–6 classmates. Measure:
- time per step
- where students stop (progress bar data, gathered by self-report)
- quiz items with the lowest scores
- questions they ask

Then adjust wording, pacing and difficulty.

## 10. Launch and improvement
The lesson is published on GitHub Pages. Planned improvements after feedback:
- a worked example before the cost lab if Step 4 proves hard
- a PostgreSQL `EXPLAIN (ANALYZE, BUFFERS)` comparison
- a join-algorithm extension (nested loop, hash join, merge join) covering the rest of the slide topics
