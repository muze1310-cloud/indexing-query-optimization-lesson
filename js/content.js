// All text content for the interactive pieces (diagnostic, prediction, cases, quiz).
window.LESSON = {
  diagnostic: [
    { q: "What does a database index mainly speed up?",
      opts: ["Finding rows that match a condition", "Inserting new rows", "Backing up the database"], a: 0, topic: "index basics" },
    { q: "A query returns 90% of a large table. Is an index scan usually the best plan?",
      opts: ["Yes, indexes are always faster", "No, a sequential scan is usually cheaper", "It depends only on the table name"], a: 1, topic: "selectivity" },
    { q: "Which structure keeps keys sorted so ranges (>=, BETWEEN) are fast?",
      opts: ["Hash index", "B+ tree", "Heap file"], a: 1, topic: "B+ trees" }
  ],
  predict: [
    { t: "Add more RAM / a faster server", fb: "Hardware helps a little, but the engine still reads all 5 million rows. The cost grows with the table – the problem returns." },
    { t: "Create an index on (created_at)", fb: "Helps somewhat, but a month of orders from all customers is still many rows; the customer filter is applied afterwards." },
    { t: "Create an index on (customer_id, created_at)", fb: "This lets the engine jump straight to customer 10 and read only their recent orders – a handful of pages instead of the whole table." },
    { t: "Use SELECT * less – select fewer columns", fb: "Good habit, but the slow part is finding the rows, not sending columns. The full scan stays." }
  ],
  cases: [
    { title: "Case 1 – Login lookup",
      text: "The users table (2M rows) is queried on every login: <code>SELECT * FROM users WHERE email = ?</code>. Email is unique. Which index?",
      opts: [
        { t: "Unique B+ tree on (email)", ok: true, fb: "Correct. One row matches (selectivity ≈ 1/2M), so a B+ tree lookup reads 3–4 pages. Unique also enforces integrity. A hash index would work too in PostgreSQL, but B+ tree is the safe default that also supports ORDER BY and prefix searches." },
        { t: "No index – it is only one row", ok: false, fb: "Finding ONE row without an index still means reading all 2M rows. Low selectivity is exactly when an index wins most." },
        { t: "B+ tree on (created_at, email)", ok: false, fb: "The leading column created_at is not in the WHERE clause, so the tree order does not help; the engine would scan the whole index." }
      ]},
    { title: "Case 2 – Monthly sales report",
      text: "A nightly report: <code>SELECT SUM(total) FROM orders WHERE created_at >= '2026-01-01'</code> – about 80% of rows match. Someone suggests an index on created_at.",
      opts: [
        { t: "Add the index – reports must be fast", ok: false, fb: "With 80% of rows matching, random page reads through the index cost more than one sequential pass. The optimizer will likely ignore the index, and you still pay for it on every INSERT." },
        { t: "Keep the sequential scan (or use partitioning/a summary table)", ok: true, fb: "Right. High selectivity → sequential scan is cheapest. For analytical loads, consider date partitioning, a materialised summary, or a column store (e.g. DuckDB) instead of a B+ tree." },
        { t: "Add a hash index on created_at", ok: false, fb: "Hash indexes cannot serve range predicates like >=. It would never be used." }
      ]},
    { title: "Case 3 – Write-heavy IoT table",
      text: "A sensor table receives 20,000 INSERTs per second and is read only by an hourly batch job. A colleague wants 6 indexes ‘just in case’.",
      opts: [
        { t: "Create all 6 – reads will be faster", ok: false, fb: "Each INSERT must update 6 B+ trees (extra page writes, WAL volume, lock contention). With 20k inserts/s this can become the bottleneck, while the gain is for one batch job per hour." },
        { t: "Create only the index the batch job needs (e.g. (sensor_id, ts))", ok: true, fb: "Good trade-off: one index serves the real read path; write overhead stays low. Measure with EXPLAIN before adding more." },
        { t: "No indexes at all, ever", ok: false, fb: "Too extreme – if the hourly job filters by sensor and time, a full scan of a huge table every hour may also be too slow. Index for the actual workload." }
      ]}
  ],
  quiz: [
    { q: "A B+ tree with fanout 200 holds 8,000,000 keys. About how many page reads to find one key?",
      opts: ["1", "3–4", "200", "40,000"], a: 1,
      ex: "log₂₀₀(8,000,000) ≈ 3. Each level multiplies capacity by the fanout, so trees stay very shallow." },
    { q: "Why can’t a hash index answer WHERE created_at >= '2026-10-01'?",
      opts: ["Hash indexes are only for text", "Hashing destroys key order, so there is no ‘next key’ to scan", "Hash indexes are always slower than B+ trees", "It can, if the table is small"], a: 1,
      ex: "Hashing scatters neighbouring values into unrelated buckets. Only equality (=) can use it." },
    { q: "Table: 1,000,000 rows, 1,000 customers, uniform. Estimated rows for WHERE customer_id = 10?",
      opts: ["1", "1,000", "10,000", "1,000,000"], a: 1,
      ex: "Selectivity = 1/1,000 → cardinality = 1,000,000 × 0.001 = 1,000 rows." },
    { q: "The optimizer chooses a sequential scan although an index exists. The most likely reason:",
      opts: ["The index is broken", "The predicate matches a large share of rows, so the estimated index cost is higher", "Sequential scans are always preferred", "The query uses SELECT *"], a: 1,
      ex: "Cost-based optimizers compare estimates. Many matching rows → many random page reads → a sequential scan is cheaper." },
    { q: "For WHERE customer_id = ? AND created_at >= ?, which composite index is best?",
      opts: ["(created_at, customer_id)", "(customer_id, created_at)", "Both are identical", "(total, customer_id)"], a: 1,
      ex: "Equality column first: the tree jumps to one customer and then reads a contiguous date range. With created_at first, the engine must scan every customer within the date range." },
    { q: "What is the main cost of adding an index?",
      opts: ["SELECTs become slower", "Every INSERT/UPDATE/DELETE must also maintain the index, plus extra storage", "Tables can no longer be joined", "Nothing – indexes are free"], a: 1,
      ex: "Indexes trade write speed and storage for read speed. That is why you index for the actual workload." },
    { q: "Plans ‘depend on statistics’. What happens if statistics are outdated (e.g. after a bulk load)?",
      opts: ["Nothing", "Cardinality estimates are wrong, so the optimizer may pick a bad plan – run ANALYZE", "The index is deleted", "Queries return wrong results"], a: 1,
      ex: "Results stay correct, but plan choice relies on estimates. Refresh statistics (ANALYZE in PostgreSQL/SQLite)." },
    { q: "Which command shows the plan AND the real execution time/buffers in PostgreSQL?",
      opts: ["EXPLAIN", "EXPLAIN (ANALYZE, BUFFERS)", "SHOW PLAN", "DESCRIBE"], a: 1,
      ex: "EXPLAIN shows estimates only; ANALYZE executes the query and adds actual rows/time; BUFFERS adds page reads." }
  ]
};
