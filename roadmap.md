# Roadmap: the complete interactive Operations Research book

This file says what the book must cover and in what order to build it. [master-prompt.md](master-prompt.md) says how each chapter must be written. Where this file disagrees with `product.md`, `design.md` or `engineering.md`, this file wins.

**Goal.** Someone who knows high-school algebra can start at chapter one and finish able to do three things: understand why every method in OR works, get hired to do OR, and build and sell an OR product.

## 1. Where the book stands today

Measured from the 52 chapters in `content/` on 22 December 2026.

| What | Today | What it means |
| :--- | :--- | :--- |
| Teaching text vs. exercises | About 82,000 words each, code included | Half the book is exercises and their solutions |
| Teaching prose per chapter | Median about 1,080 words; 22 chapters are under 1,000 | Most topics get a definition and one example |
| Exercises and quizzes | 256 exercises, 52 multiple-choice checks, 53 numeric checks | The checks come out, and exercises stay only where they teach (section 3) |
| Formal proofs | 1 `<Proof>` block in the book | Results such as strong duality are stated, not shown |
| Derivations | 18 `<Derivation>` blocks, typeset with every step visible since P8. The other 34 chapters have none | Too many results are stated without a reason |
| Visualizations | 22 chapters have none | Duality, branch and bound, queues, DP and routing have nothing to explore |
| Real vs. canned widgets | Most widgets compute from the engine in `src/lib/or/` since P5. Four of the five case-study widgets still have their own calculations in `src/lib/cases/`, tested against the Python listings since P6 | Two methods in two places can disagree |
| Sources | 25 chapters cite 138 sources since P9, listed in `src/data/bibliography.mjs`. Many papers were checked only by abstract or publisher's record, which the list says | Each rebuilt chapter must add its own and read them further |

**Classic topics that are missing or only named in passing:** simulation, forecasting, reliability and maintenance, continuous-time Markov chains, queueing networks, parametric LP, cycling examples, network simplex, approximation algorithms, bin packing, constraint programming theory, separable programming, first-order and splitting methods, optimal stopping, optimal control, multistage stochastic programming, distributionally robust optimization, nonzero-sum and cooperative games, bilevel models, auctions, AHP and TOPSIS, data envelopment analysis, revenue management, unit commitment, and anything about getting hired.

### Known errors to fix first

| Where | Problem | Correction |
| :--- | :--- | :--- |
| `MermaidDiagram`, all 7 diagrams (chapters 1, 2, 20, 45, 46, 50, 51) | Every diagram is drawn 300 pixels wide, with text 2 to 6 pixels high, because its box shrinks to fit it | Draw at natural size and let wide diagrams scroll. Lay long chains out from top to bottom |
| [Chapter 15, line 116](content/part-02-linear-programming/15-advanced-linear-programming.mdx:116) | Says presolve deletes a singleton column together with its equality row | True only if the variable is free or its bounds are implied. Otherwise the row stays as an inequality or range |
| [Chapter 28, line 16](content/part-04-nonlinear-programming/28-nonconvex-optimization.mdx:16) | Says a local solver finds the nearest KKT point | It finds some stationary point that depends on the start. Nothing makes it the nearest |
| [Chapter 28, line 72](content/part-04-nonlinear-programming/28-nonconvex-optimization.mdx:72) | The McCormick example derives two of the four inequalities | Add the two overestimators |
| Chapter 10 | The title promises canonical form, but the chapter never defines it | Define it |
| Chapter 13 | Strong duality is stated without proof | Prove it, from simplex termination and from Farkas' lemma |
| Chapter 37 | M/M/1 and Erlang C formulas appear without derivation | Derived in STO-03 from birth–death balance. The old chapter points there until its own rebuild |

This is what turned up while planning. It is not a full audit: every old chapter still gets checked line by line when it is rebuilt.

## 2. Decisions that shape the plan

1. **Chapters have permanent IDs.** `LP-05` stays `LP-05` when a chapter is inserted. Displayed numbers are worked out at build time. Inserting chapters is what broke 52 references, all fixed in P1. Until an old chapter is rebuilt, it carries the ID of the new chapter that will keep its slug, so old chapter 31 is `NET-01`.
2. **Existing web addresses survive.** A rebuilt chapter keeps its old slug. When one chapter splits, the main half keeps the slug and the others get new ones.
3. **One set of running cases.** The book now uses several workshops with different products and numbers. It moves to the six cases below, and each one grows into something the reader can ship.
4. **The four product blueprints are destinations.** Each case collects theory chapter by chapter until it becomes a working product in Part 14.

| Case | Data | Grows through | Becomes |
| :--- | :--- | :--- | :--- |
| Apex workshop | Valves x₁, pumps x₂. Maximize 40x₁ + 50x₂ with 2x₁ + x₂ ≤ 100 machining hours and x₁ + 2x₂ ≤ 80 assembly hours. Optimum (40, 20), profit 2,600, shadow prices 10 and 20 | LP, duality, sensitivity, integers, robust | The `opt_saas/` engine |
| Bar-cutting shop | 100-inch bars cut into 45, 36 and 31-inch pieces; in PROD-09, 20-foot bars cut into the parts of six gates | Knapsack, bin packing, column generation | CutOpt |
| City clinic | Patient arrivals, nurse shifts, rooms | Probability, queues, simulation, CP, rostering | RosterPulse |
| Courier depot | One depot, vans, customers with time windows | Shortest paths, TSP, VRP, local search, ALNS | RouteLite |
| Energy depot | Battery, electric vans, time-of-use tariff | Multi-period LP, DP, uncertainty, control | PeakShave |
| Treasury | A few assets, expected returns, covariance | Convexity, KKT, QP, CVaR | The portfolio module in `opt_saas/` |

## 3. What comes out

- Every `<QuickCheck>` and `<NumericCheck>`.
- The exercises of every chapter that has nothing to practice, such as history, surveys of tools, products and case studies. Done: they are gone from 14 chapters and 36 keep them. The rule and the list are in `case-studies-prompt.md`.
- The quizzes inside `ProjectExplorer`, `TwelveLessonCourse` and `src/data/optSaasProject.ts`. They went when PROD-03 was rebuilt, and came back with PROD-14, which the owner wanted as it was.
- Then the two check components and their handling in `scripts/generate-assets.mjs`.

Nothing useful is thrown away. Many of the 256 solutions hold explanations the chapters lack. When a chapter is rebuilt, it keeps at most five exercises, and the good explanations among the others are rewritten as worked examples inside the explanation.

## 4. Curriculum

Each entry lists where the material comes from ("from 11" means today's chapter 11), the build wave (section 6), what must be covered, and the main interactive. The topic lists are minimums.

### Part 1. Getting started

**START-01 · What operations research is** (from 1 · wave 1)
Describing, predicting and deciding; how the field began and the people behind it; a map of every branch and how they connect; what OR people do in a normal week; well-documented successes and failures.
*Interactive:* a map of the field. Pick the features of a decision (yes/no choices, randomness, time, opponents) and see which methods apply and why.

**START-02 · Decisions, objectives and constraints** (from 2 · wave 1)
Variables, parameters, objective, constraints; feasible, optimal and good enough; counting how fast possibilities grow; why guessing and spreadsheets fail; the Apex workshop solved by hand search.
*Interactive:* choose a production plan by dragging and watch profit and each resource respond.

**START-03 · From a messy request to a model** (new · wave 1)
Questions to ask a stakeholder; finding the real decision; sets, indices and units; assumptions written down; hard and soft constraints; verification against validation; when the answer is not optimization; a full worked interview for the clinic.
*Interactive:* a model builder that turns plain sentences into sets, variables and constraints and flags unit errors.

**START-04 · Your first solves** (from 40 and 41 · wave 1)
Running a model in the browser and on your own machine; reading every solver status; feasible, infeasible, unbounded and time-limited results; checking an answer by hand; what a solver tolerance is.
*Interactive:* editable model with a live solver. Break it on purpose and read each status.

### Part 2. Mathematical foundations

**FND-01 · Functions, equations and inequalities** (from 3 · wave 1)
Graphs, slopes and rates; linear, quadratic, exponential, logarithmic and piecewise functions; inequalities as regions; absolute value, minimum and maximum; sums and index notation from zero.
*Interactive:* function explorer linking formula, table and graph.

**FND-02 · Vectors and matrices** (from 4 · wave 1)
Vectors as data and as directions; dot product as price times quantity; matrix as a machine and as a table of recipes; linear combinations, span, independence, basis, rank, inverse; eigenvalues and definite matrices.
*Interactive:* drag column vectors and see which targets they can reach.

**FND-03 · Solving linear systems the way solvers do** (new · wave 1)
Elimination, LU, Cholesky and QR; pivoting; sparsity and fill-in; floating-point numbers; condition number; why solvers never compute an inverse.
*Interactive:* sparse elimination stepper showing fill-in under different orderings.

**FND-04 · The geometry of feasible regions** (from 5 · wave 1)
Hyperplanes, half-spaces, polyhedra; convex hulls; extreme points, vertices and basic solutions shown to be the same thing; faces, edges, rays; the representation theorem; proof that a vertex is optimal, with the condition it needs.
*Interactive:* build a polyhedron in 2D and 3D and see its vertices, edges and rays.

**FND-05 · Calculus for optimization** (from 6 · wave 1)
Derivative as sensitivity; partial derivatives, gradient, directional derivative; chain rule; Hessian; Taylor's theorem with remainder; implicit function theorem; numerical and automatic differentiation.
*Interactive:* surface with a movable point showing gradient, tangent plane and quadratic model.

**FND-06 · Convexity** (from 7 · wave 1)
Convex sets and functions; Jensen's inequality; first- and second-order tests; operations that preserve convexity; subgradients; separating and supporting hyperplanes with proof; local optimum equals global optimum.
*Interactive:* draw a function and test chords, tangents and curvature together.

**FND-07 · Probability for decisions** (new · wave 1)
Outcomes, events, conditional probability, Bayes' rule; random variables, expectation, variance, covariance; the distributions OR uses and where each comes from; memorylessness; law of large numbers; central limit theorem; the flaw of averages.
*Interactive:* sampler that builds each distribution from its story and shows sums becoming normal.

**FND-08 · Statistics and data for models** (new · wave 1)
Estimates and their uncertainty; confidence intervals; regression; fitting and testing distributions; correlated and missing data; how input error reaches the decision.
*Interactive:* resample a small data set and watch the optimal decision move.

**FND-09 · Graphs, algorithms and complexity** (new · wave 1)
Graphs and their storage; growth rates; recursion and induction; P, NP, NP-hard and NP-complete with one full reduction; pseudo-polynomial time; what hardness does and does not mean in practice.
*Interactive:* race between brute force and a polynomial algorithm on the same growing instance.

### Part 3. Linear programming

**LP-01 · What a linear program is** (from 8 · wave 1)
Proportionality, additivity, divisibility, certainty and how each fails; slack and surplus; binding constraints; matrix form; infeasible, unbounded and multiple optima.
*Interactive:* Apex workshop with adjustable data and live geometry.

**LP-02 · A gallery of LP models** (new · wave 1)
Diet, blending, product mix, multi-period production, cash flow, staffing, transport; absolute values, minimax and convex piecewise costs as LPs; ratio objectives through the Charnes–Cooper transformation; tricks that look linear but are not.
*Interactive:* pick a business sentence and see its algebra, matrix and solution side by side.

**LP-03 · Solving with a picture** (from 9 · wave 1)
Drawing constraints, sliding the objective, finding corners exactly; special cases; what two dimensions teach and where the picture misleads.
*Interactive:* editable two-variable LP with the objective line on a handle.

**LP-04 · Standard form, canonical form and basic solutions** (from 10 · wave 1)
Every conversion with its reason; both forms defined and compared; bases; basic feasible solutions; proof that they are the vertices.
*Interactive:* choose any basis and see its point, feasible or not, on the polygon.

**LP-05 · The simplex method** (from 11 · wave 1)
Moving along an edge; reduced costs derived; ratio test derived; tableau and matrix views of the same step; proof of optimality at termination; unboundedness certificate; a three-variable example in full.
*Interactive:* simplex on the reader's own LP with exact fractions, picture and tableau in step.

**LP-06 · Finding a starting point** (from 12 · wave 1)
Artificial variables; two-phase method; Big-M and its numerical danger; detecting infeasibility; redundant rows; crash starts.
*Interactive:* phase one moving from outside the region to its first vertex.

**LP-07 · Degeneracy, cycling and the cost of simplex** (from 11 and 15 · wave 1)
What degeneracy is; a complete cycling example such as Beale's; Bland's rule with proof; lexicographic and perturbation methods; Klee–Minty cubes; why practice is far better than the worst case; the Hirsch conjecture and its fall.
*Interactive:* run one degenerate LP under several pivot rules and watch one cycle.

**LP-08 · Duality** (from 13 · wave 1)
The dual derived as the best provable bound; economic meaning; conversion rules derived rather than memorized; weak duality; strong duality proved two ways; Farkas' lemma and theorems of the alternative; complementary slackness; primal and dual infeasible together.
*Interactive:* primal and dual side by side, with bounds closing on each other.

**LP-09 · Sensitivity and parametric analysis** (from 14 · wave 1)
Ranges for costs and resources; adding variables and constraints; shadow prices under degeneracy; the 100% rule; parametric right-hand sides and objectives; explaining results to a manager.
*Interactive:* optimal value as a piecewise linear function of one resource, with the basis at each piece.

**LP-10 · Revised, dual and bounded simplex** (from 15 · wave 1)
Why tableaus do not scale; the revised iteration; LU and basis updates; dual simplex derived; bounded variables and bound flips; pricing rules; Harris ratio test; warm starts.
*Interactive:* change a constraint and compare re-solving from scratch with a dual simplex restart.

**LP-11 · Interior-point methods** (from 15 · wave 1)
Barrier and central path derived; the Newton system; primal–dual path following; predictor–corrector; why iteration counts stay low; crossover; ellipsoid method and polynomial time; when barrier beats simplex.
*Interactive:* central path through the reader's polygon with a movable barrier parameter.

**LP-12 · First-order methods for huge LPs** (new · wave 3)
Saddle-point view of LP; primal–dual hybrid gradient; restarts, scaling and step sizes as in PDLP; accuracy against speed; what GPUs change and what they do not.
*Interactive:* the iterates spiral toward the saddle point, with and without restarts.

**LP-13 · Presolve, scaling and numerical trouble** (from 15 and 44 · wave 2)
Each reduction with its exact conditions and how it is undone; scaling; tolerances; ill-conditioned bases; how a "solved" model can be wrong; repairing a badly scaled model.
*Interactive:* presolve stepper that shrinks a model and then restores the solution.

### Part 4. Networks

**NET-01 · Network models and free integrality** (from 31 · wave 1)
Flow conservation; incidence matrices; total unimodularity defined, tested and proved for networks; why integer data gives integer answers; what destroys the property.
*Interactive:* draw a network and see its matrix; add a side constraint and watch fractions appear.

**NET-02 · Shortest paths** (from 31 · wave 1)
Label setting and correcting; Dijkstra with proof; Bellman–Ford and negative cycles; acyclic graphs; Floyd–Warshall; A* and admissible bounds; the LP dual as distances; resource-constrained paths.
*Interactive:* run each algorithm on an editable city map and compare work done.

**NET-03 · Maximum flow and minimum cut** (from 31 · wave 1)
Residual graphs; Ford–Fulkerson, Edmonds–Karp, push–relabel; max-flow min-cut theorem with proof; project selection, matching, image segmentation and sports elimination as cuts.
*Interactive:* push flow by hand, then reveal the cut that proves you are done.

**NET-04 · Spanning trees and when greedy works** (from 31 · wave 1)
Cut and cycle properties with proof; Kruskal, Prim and union–find; matroids and the greedy theorem; clustering; Steiner trees as the hard relative.
*Interactive:* grow a tree edge by edge with the cut that justifies each choice.

**NET-05 · Transportation and transshipment** (from 31 · wave 1)
Balanced and unbalanced problems; northwest corner, least cost and Vogel starts; stepping-stone and MODI derived from duality; degeneracy; transshipment.
*Interactive:* transportation tableau with loops drawn on the map.

**NET-06 · Assignment and matching** (from 31 · wave 1)
Hungarian method derived from duality; its real history and running time; auction algorithm; bipartite and general matching; stable matching.
*Interactive:* reduce a cost matrix and see equality edges appear.

**NET-07 · Minimum-cost flow and network simplex** (from 31 · wave 1)
One model that contains the previous four; optimality by potentials and by cycles; successive shortest paths; cycle canceling; network simplex on spanning trees.
*Interactive:* pivot a spanning tree and watch cost fall.

**NET-08 · Multicommodity flow and network design** (from 31 · wave 2)
Why sharing capacity breaks integrality; arc and path formulations; fixed-charge design; survivable networks.
*Interactive:* route two commodities and find the fractional optimum.

**NET-09 · Project networks: CPM and PERT** (from 33 · wave 1)
Critical path derived as a longest path and its dual; float; crashing as an LP; PERT estimates and why they are optimistic; simulation of project time; resource limits.
*Interactive:* Gantt chart and network linked, with random task times.

### Part 5. Integer and combinatorial optimization

**IP-01 · Why integers change everything** (from 16 · wave 1)
Indivisible choices; why rounding fails, with bad cases; enumeration; bounds as the way out; mixed-integer models.
*Interactive:* round a fractional optimum and see it miss or turn infeasible.

**IP-02 · Binary variables and logic** (from 17 · wave 1)
And, or, not, implication, exactly k; fixed charges; either–or; indicator constraints; products of binaries; choosing valid and tight Big-M values; minimum up and down times.
*Interactive:* logic builder that turns a rule into constraints and checks every truth-table row.

**IP-03 · The classic integer models** (from 18 · wave 1)
Knapsack, covering, packing, partitioning, bin packing, facility location, lot sizing, graph coloring, quadratic assignment; how to recognize each one in a business request.
*Interactive:* one small instance per model with live solution and bound.

**IP-04 · Routing formulations** (new · wave 2)
TSP with subtour elimination and with MTZ, compared in strength; separating subtours with minimum cuts; vehicle routing formulations; set partitioning view.
*Interactive:* solve a TSP by adding violated subtour cuts one at a time.

**IP-05 · Relaxations and strong formulations** (from 19 · wave 1)
Bounds and gaps; what "tighter" means; convex hull; ideal and extended formulations; aggregated against disaggregated models; Meyer's theorem and why rational data matters.
*Interactive:* two formulations of one problem with their regions laid over the integer points.

**IP-06 · Branch and bound** (from 20 · wave 1)
Derived from divide and bound; pruning rules with proof; node selection; branching rules; reading gaps; worst-case trees.
*Interactive:* a real solver on the reader's own two-variable problem, with region and tree in step.

**IP-07 · Cutting planes** (from 21 · wave 1)
Valid inequalities; Chvátal–Gomory, Gomory mixed-integer and MIR cuts derived; cover, clique and flow-cover cuts; separation; facets; why solvers combine cuts with branching.
*Interactive:* add cuts to a polygon and measure how much bound each one buys.

**IP-08 · Advanced modeling** (from 22 · wave 1)
Piecewise linear functions, five ways; special ordered sets; disjunctions and the convex-hull formulation; symmetry; lazy constraints; lexicographic goals; semicontinuous variables.
*Interactive:* compare formulations of one cost curve by size, bound and nodes.

**IP-09 · Inside a modern MIP solver** (new · wave 2)
The full pipeline; presolve and probing; root cuts; primal heuristics; conflict analysis; restarts; parallel search; performance variability; reading and acting on a log.
*Interactive:* annotated live log linked to the search tree and gap plot.

**IP-10 · Constraint programming and CP-SAT** (new · wave 2)
Domains and propagation; arc consistency; global constraints; search; from SAT and clause learning to lazy clause generation; interval variables; when CP beats MIP and when it loses.
*Interactive:* propagation stepper on a small roster.

**IP-11 · Approximation algorithms** (from 39 and new · wave 3)
Guarantees and what they promise; greedy set cover; LP rounding; primal–dual; Christofides with proof; the knapsack approximation scheme; limits of approximation.
*Interactive:* algorithm against optimum, with the proven bound drawn in.

### Part 6. Nonlinear and convex optimization

**NLP-01 · Why nonlinear** (from 23 · wave 1)
Economies of scale, risk, physics, saturation; where optima can now sit; convex and nonconvex; linearizing and when that is honest.
*Interactive:* bend a linear objective and watch the optimum leave its corner.

**NLP-02 · Optimality without constraints** (from 24 · wave 1)
First- and second-order conditions with proof; saddles and flat points; existence; one-dimensional search by bisection, golden section and Newton.
*Interactive:* classify stationary points on a surface the reader shapes.

**NLP-03 · Gradient methods** (from 25 · wave 1)
Descent directions; step sizes and line search; convergence rates with proof for smooth convex functions; conditioning; momentum and acceleration; stochastic gradients.
*Interactive:* race of step-size rules on a well- and badly-conditioned bowl.

**NLP-04 · Newton, quasi-Newton and trust regions** (from 25 · wave 1)
Newton derived and its local rate; when it fails; BFGS and L-BFGS from the secant condition; trust regions; conjugate gradients; Gauss–Newton and least squares.
*Interactive:* several methods from one start, counted by function, gradient and Hessian work.

**NLP-05 · Constraints: Lagrange and KKT** (from 26 · wave 1)
Multipliers from forces and from prices; KKT derived; constraint qualifications with failures when they do not hold; second-order conditions; solving KKT systems by hand; multipliers as sensitivities.
*Interactive:* move a point around a curved region and see the forces balance at the optimum.

**NLP-06 · Lagrangian and conic duality** (from 26 and 27 · wave 2)
Dual function; weak and strong duality; Slater's condition; saddle points; Fenchel conjugates; duals of QP, SOCP and SDP; gaps in nonconvex problems.
*Interactive:* the dual function drawn from the set of achievable constraint and cost pairs.

**NLP-07 · Convex modeling and the cone ladder** (from 27 · wave 1)
LP, QP, SOCP and SDP as nested classes; disciplined convex programming; geometric programs; norms, regression and fitting; recognizing hidden convexity.
*Interactive:* build an expression and see curvature rules accept or reject it.

**NLP-08 · Quadratic, separable and fractional programs** (new · wave 2)
Active-set and Wolfe's methods; separable programming by piecewise approximation; Frank–Wolfe; linear-fractional and concave-fractional programs.
*Interactive:* active-set steps on a quadratic over a polygon.

**NLP-09 · Algorithms for constrained problems** (from 29 · wave 2)
Penalty and barrier methods; augmented Lagrangian; SQP; interior point for NLP; merit functions and filters; scaling; reading solver output.
*Interactive:* four methods on one problem, comparing path, feasibility and work.

**NLP-10 · Splitting and proximal methods** (new · wave 3)
Proximal operators; ISTA and FISTA; ADMM; operator-splitting solvers; when low accuracy is enough; distributed optimization.
*Interactive:* two agents agreeing on a shared decision through prices.

**NLP-11 · Nonconvex and global optimization** (from 28 · wave 2)
Multistart and its limits; McCormick envelopes, all four inequalities; spatial branch and bound; bound tightening; mixed-integer nonlinear programs; the pooling problem; difference-of-convex models.
*Interactive:* spatial branch and bound shrinking boxes around the global optimum.

**NLP-12 · Optimizing without derivatives** (new · wave 3)
Pattern search and Nelder–Mead; surrogate models; Bayesian optimization; noisy evaluations; tuning a simulation or a solver.
*Interactive:* find the optimum of a hidden function on a limited budget, beside a Bayesian optimizer.

### Part 7. Randomness, queues and simulation

**STO-01 · Markov chains** (from 37 · wave 1)
States and transitions; n-step probabilities; classes and periodicity; stationary distributions with existence and uniqueness; absorbing chains; hitting times; reversibility.
*Interactive:* edit a chain and watch long-run frequencies approach the stationary distribution.

**STO-02 · Poisson processes and continuous-time chains** (new · wave 1)
Poisson process from first principles; merging, splitting and thinning; exponential races; rate diagrams; birth–death balance; uniformization; renewal processes.
*Interactive:* arrivals built from many small independent chances, with gaps turning exponential.

**STO-03 · Queues you can solve exactly** (from 37 · wave 1)
Little's law with proof; M/M/1, M/M/c, finite capacity and Erlang B, C and A all derived from balance equations; why arrivals see time averages; costs of waiting against staffing.
*Interactive:* live queue beside the formula, converging as time passes.

**STO-04 · Variability, priorities and queueing networks** (from 37 · wave 2)
M/G/1 derived; Kingman's approximation; priority rules; Jackson networks; square-root staffing; bottlenecks; time-varying demand.
*Interactive:* clinic with several stations, showing where one added nurse helps most.

**STO-05 · Forecasting for decisions** (new · wave 1)
Averages, exponential smoothing, trend and season; ARIMA; regression forecasts; intermittent demand; prediction intervals and quantiles; honest backtests; choosing accuracy measures that match the decision.
*Interactive:* tune a forecast and see its cost in inventory rather than only its error.

**STO-06 · Reliability, maintenance and replacement** (new · wave 2)
Failure rates and lifetimes; Weibull model; series, parallel and k-out-of-n systems; age and block replacement; equipment renewal; spare parts; group replacement.
*Interactive:* choose a replacement age and see cost per month settle.

**STO-07 · Monte Carlo simulation** (new · wave 1)
Random number generation; sampling any distribution; error that shrinks with the square root of the sample; confidence intervals; antithetic, control-variate, importance and stratified sampling.
*Interactive:* estimate one quantity with and without variance reduction on equal budgets.

**STO-08 · Discrete-event simulation** (new · wave 1)
Event calendar built from nothing; entities, resources and states; a simulator from scratch, then SimPy; verification against a queue with a known answer; animation and its dangers.
*Interactive:* step through the event list of the clinic one event at a time.

**STO-09 · Learning from simulations** (new · wave 2)
Warm-up, run length and replications; comparing designs with common random numbers; ranking and selection; experiment design; simulation optimization; input uncertainty; digital twins.
*Interactive:* choose the best of five clinic layouts and see how often you would be wrong.

### Part 8. Decisions over time

**DYN-01 · Dynamic programming** (from 36 · wave 1)
State, stage, action and transition; principle of optimality with proof; backward and forward recursion; choosing a state; memory against time.
*Interactive:* fill the table by hand, then trace the decisions back.

**DYN-02 · The classic dynamic programs** (from 36 · wave 1)
Knapsack, resource allocation, stagecoach, equipment replacement, lot sizing, sequence problems, Held–Karp for the TSP; pseudo-polynomial time; reducing states.
*Interactive:* one engine running each classic, with its state graph.

**DYN-03 · Decisions under chance and optimal stopping** (new · wave 2)
Stochastic dynamic programs; the secretary problem; selling an asset; threshold policies and why they are optimal; option exercise.
*Interactive:* play the secretary problem many times and compare with the optimal rule.

**DYN-04 · Markov decision processes** (from 37 · wave 1)
Policies and values; Bellman equations; contraction and convergence proved; value and policy iteration; the LP and its dual; average reward; structure of optimal policies.
*Interactive:* grid and maintenance examples with values spreading step by step.

**DYN-05 · Approximate dynamic programming and reinforcement learning** (new · wave 3)
The three curses of dimensionality; rollout and lookahead; value approximation; Q-learning; policy gradients; the four classes of policies; when RL is the wrong tool for an OR problem.
*Interactive:* learned, rule-based and optimal policies on one inventory problem.

**DYN-06 · Optimal control and model predictive control** (new · wave 3)
Dynamics and state; LQR derived; Hamilton–Jacobi–Bellman and Pontryagin conditions; receding horizon control; constraints and stability; battery control.
*Interactive:* run the energy depot against a changing forecast.

**DYN-07 · Online decisions and bandits** (new · wave 3)
Deciding without a forecast; ski rental and competitive ratios; online matching; regret; UCB and Thompson sampling; experiments as decisions.
*Interactive:* rent-or-buy against an adversary, then bandit policies on hidden rewards.

### Part 9. Optimization under uncertainty

**UNC-01 · Decision analysis** (from 38 · wave 1)
Payoff tables and criteria; decision trees; value of perfect and sample information; Bayesian updating; utility and risk attitude; framing and common biases.
*Interactive:* editable tree with rollback and value of information.

**UNC-02 · Two-stage stochastic programming** (from 34 · wave 1)
Here-and-now and wait-and-see; recourse; the extensive form; value of the stochastic solution and of perfect information; sample average approximation with confidence bounds; scenario generation.
*Interactive:* plan for the average, plan for the scenarios, and compare over many futures.

**UNC-03 · Multistage programs** (new · wave 3)
Scenario trees; nonanticipativity; nested Benders and SDDP derived; end-of-horizon effects; hydro and inventory cases.
*Interactive:* build a scenario tree and see which decisions must agree.

**UNC-04 · Chance constraints and risk** (from 34 · wave 2)
Reliability levels; normal case as a cone; scenario reformulation; value at risk; CVaR derived with its LP; coherent risk measures; solver-ready models.
*Interactive:* drag the risk level and see the tail and the decision move.

**UNC-05 · Robust optimization** (from 34 · wave 2)
Uncertainty sets; the counterpart derived by duality for box, budgeted and ellipsoidal sets; price of robustness; adjustable decisions; column-and-constraint generation.
*Interactive:* resize the uncertainty set around the Apex workshop and compare cost with protection.

**UNC-06 · Distributionally robust optimization** (new · wave 3)
Doubt about the distribution itself; moment and Wasserstein sets; tractable forms; how it links robust optimization, regularization and small samples.
*Interactive:* out-of-sample performance as the ambiguity radius grows.

### Part 10. Many goals and many players

**GAM-01 · Several objectives at once** (from 38 · wave 1)
Dominance and Pareto fronts; weighted sums and what they miss; epsilon-constraint; goal programming, weighted and preemptive; choosing with a decision maker.
*Interactive:* front explorer where the reader sets weights or targets.

**GAM-02 · Choosing by criteria: AHP, TOPSIS and relatives** (new · wave 2)
Scoring models; pairwise comparison and consistency; distance-based ranking; outranking; rank reversal and other serious criticisms; when to use none of them.
*Interactive:* rank suppliers under several methods and see them disagree.

**GAM-03 · Data envelopment analysis** (new · wave 2)
Efficiency as an LP; multiplier and envelopment forms as duals; returns to scale; peers and targets; pitfalls with few units.
*Interactive:* branch efficiency frontier with a movable branch.

**GAM-04 · Zero-sum games** (from 38 · wave 1)
Saddle points; mixed strategies; the minimax theorem proved by LP duality; solving games as LPs; security and patrol examples.
*Interactive:* play a repeated game against the optimal mix.

**GAM-05 · Nonzero-sum and cooperative games** (new · wave 3)
Nash equilibrium and existence; computing equilibria; congestion and the price of anarchy; the core and Shapley value; sharing costs among partners.
*Interactive:* road network where adding a road slows everyone down.

**GAM-06 · Bilevel and Stackelberg models** (new · wave 3)
Leader and follower; optimistic and pessimistic versions; single-level reformulation and its traps; interdiction; pricing and tolls.
*Interactive:* set a toll and watch drivers respond.

**GAM-07 · Auctions and market design** (new · wave 3)
Auction formats; truthfulness; VCG derived; combinatorial auctions and winner determination; matching markets; kidney exchange as an integer program.
*Interactive:* bid truthfully and strategically under different rules.

### Part 11. Large-scale methods, heuristics and learning

**BIG-01 · Column generation and Dantzig–Wolfe** (from 35 · wave 2)
Pricing out missing columns; cutting stock in full; decomposition with extreme points and extreme rays; bounds during the run; stabilization.
*Interactive:* cutting patterns discovered one at a time with their prices.

**BIG-02 · Benders decomposition** (from 35 · wave 2)
Projecting out variables; optimality and feasibility cuts derived; the L-shaped method; stronger cuts; branch-and-Benders-cut; logic-based Benders.
*Interactive:* master and subproblem exchanging cuts on a curve the reader can see.

**BIG-03 · Lagrangian relaxation** (from 35 · wave 2)
Pricing hard constraints; the bound and how it compares with LP; integrality property; subgradient and bundle methods; repairing solutions.
*Interactive:* move multipliers by hand, then let the subgradient method do it.

**BIG-04 · Branch and price** (from 35 · wave 3)
Column generation inside branch and bound; branching that respects pricing; Ryan–Foster; pricing by labeling; crew and routing cases; using and building a framework.
*Interactive:* small vehicle routing tree with routes generated at each node.

**BIG-05 · Constructive heuristics and local search** (from 39 · wave 2)
Greedy, insertion, savings; neighborhoods; 2-opt, 3-opt, Or-opt, Lin–Kernighan idea; efficient evaluation; local optima; measuring quality with bounds.
*Interactive:* improve a tour by hand, then race local search.

**BIG-06 · Metaheuristics** (from 39 · wave 2)
Simulated annealing with its theory; tabu search; genetic algorithms; GRASP, variable neighborhoods, ant colony and particle swarm; fair experiments; criticism of metaphor-driven methods.
*Interactive:* several methods on one landscape with equal time and many seeds.

**BIG-07 · Large neighborhood search and matheuristics** (from 39 · wave 2)
Destroy and repair; adaptive weights; using a MIP solver as a repair step; fix-and-optimize; local branching; warm starts; anytime behavior.
*Interactive:* destroy part of a route plan and see the repair.

**BIG-08 · Machine learning and optimization together** (new · wave 3)
Predict then optimize and its hidden cost; decision-focused losses; learned branching and heuristics; trained models inside a MIP; language models that draft formulations, and how to check them.
*Interactive:* two forecasts where the less accurate one gives the better decision.

**BIG-09 · Choosing the right model and method** (from 30 · wave 2)
A diagnosis routine from problem features to model class; moving a model to an easier class and when that is honest; exact, approximate, heuristic, simulation or no model at all; size, time and data limits; ten real requests classified in full.
*Interactive:* describe a problem's features and get a recommended method, its alternatives and the reasons.

### Part 12. Applications in depth

**APP-01 · Inventory with known demand** (from 32 · wave 1)
EOQ derived and its flat cost curve; production rate; backorders; quantity discounts; several items and shared limits.
*Interactive:* sawtooth inventory chart with live cost breakdown.

**APP-02 · Inventory with uncertain demand** (from 32 · wave 1)
Newsvendor derived; reorder point and quantity; base-stock and (s, S) policies and why they are optimal; service levels; lead times; risk pooling; multi-echelon systems.
*Interactive:* simulate a policy for years in seconds and tune it.

**APP-03 · Lot sizing and production planning** (from 32 · wave 1)
Wagner–Whitin with proof of its key property; capacitated lot sizing and strong formulations; MRP and its weaknesses; aggregate planning; rolling horizons.
*Interactive:* plan production against changing demand and see plan nervousness.

**APP-04 · Scheduling theory** (from 33 · wave 1)
Notation; exchange arguments that prove SPT, WSPT and EDD; Moore–Hodgson; parallel machines and list scheduling; complexity map.
*Interactive:* drag jobs on a Gantt chart and see the swap argument work.

**APP-05 · Shops and complex schedules** (from 33 · wave 2)
Johnson's rule with proof; job shops and disjunctive graphs; shifting bottleneck; resource-constrained projects; setups; MIP against CP-SAT; rescheduling.
*Interactive:* job shop solved live by CP and by dispatching rules.

**APP-06 · Facility location and supply chain design** (new · wave 2)
Median, center, covering and fixed-charge models; capacity; multi-echelon design; uncertain demand; aggregation error; carbon and service targets.
*Interactive:* open and close sites on a map with cost and coverage.

**APP-07 · Vehicle routing** (new · wave 2)
Capacity, time windows, pickup and delivery, multiple depots, electric fleets; exact, heuristic and hybrid methods; real road data; dynamic dispatch; what drivers will accept.
*Interactive:* the courier depot with editable stops and a live solver.

**APP-08 · Cutting, packing and loading** (from 52 · wave 2)
One-dimensional cutting; bin packing bounds; two-dimensional guillotine and free patterns; container loading; leftovers; machine limits.
*Interactive:* arrange pieces by hand, then compare with the optimizer.

**APP-09 · Workforce scheduling and timetabling** (new · wave 2)
Demand to shifts to rosters; cyclic schedules; labor rules; fairness and preferences; school timetables; sports schedules; mid-day changes.
*Interactive:* roster editor that explains every broken rule.

**APP-10 · Airlines and rail** (new · wave 3)
Fleet assignment on a time–space network; aircraft routing; crew pairing and rostering; recovery from disruption; train timetabling.
*Interactive:* cancel a flight and repair the day.

**APP-11 · Pricing and revenue management** (new · wave 2)
Littlewood's rule derived; EMSR; overbooking; network bid prices from duals; demand models; markdowns and dynamic pricing; fairness and law.
*Interactive:* sell a flight one request at a time against the optimal rule.

**APP-12 · Energy systems** (new · wave 2)
Economic dispatch and prices as duals; unit commitment; DC and AC power flow and their relaxations; storage; demand charges; renewables.
*Interactive:* dispatch a small grid hour by hour.

**APP-13 · Finance** (new · wave 2)
Mean–variance and its fragility; estimation error; transaction costs; index tracking; CVaR portfolios; asset–liability planning. Teaching models only, never investment advice.
*Interactive:* efficient frontier under resampled data.

**APP-14 · Health care and emergency services** (new · wave 2)
Operating rooms; appointment systems; bed flow; ambulance location; organ exchange; vaccine and relief logistics; equity in the objective.
*Interactive:* place ambulances and see coverage by time of day.

**APP-15 · Telecom, cloud and advertising** (new · wave 3)
Traffic routing; server packing and autoscaling; ad allocation and budget pacing; online matching at scale.
*Interactive:* pack containers onto servers as they arrive.

**APP-16 · Public sector, sports and capital projects** (new · wave 3)
Capital budgeting; districting; school assignment; disaster response; tournament scheduling; measuring success when money is not the goal.
*Interactive:* choose projects under a budget with dependencies.

### Case studies

Five chapters with ten cases, which the reader works through from a message to an answer. They follow `case-studies-prompt.md` and stand on their own: the chapters of part 12 teach the subject, and these teach how to get from words to a model. All five are rebuilt.

**CASE-01 · A week in a workshop** (from 45): production with setups and smallest batches.

**CASE-02 · Warehouses and vans** (from 46): where to open warehouses, and which van drives where.

**CASE-03 · Orders and shifts** (from 47): stock over four weeks, people on three shifts, and a roster with names.

**CASE-04 · A battery and a portfolio** (from 48): a peak charge over time, and a mix of funds with little risk.

**CASE-05 · Cables, advertising and projects** (from 49): shared capacity, a budget with diminishing returns, and yes-or-no choices.

### Part 13. Computation: Python, solvers and engineering

**SOL-01 · The optimization software landscape** (from 40 · wave 1)
Modeling layers and solvers; strengths, licenses and costs, checked on the date of writing; MPS, LP and NL files; choosing a stack; avoiding lock-in.
*Interactive:* a selector that recommends a stack and states its reasons.

**SOL-02 · Building LP models in code** (from 41 · wave 1)
One model in SciPy, PuLP, Pyomo, OR-Tools and highspy; index sets; duals and their signs in each library; warm starts; exporting models.
*Interactive:* one model, five libraries, highlighted line by line.

**SOL-03 · Building MIP models in code** (from 42 · wave 1)
Indicator and special-ordered constraints; starts; callbacks for cuts and lazy constraints; solution pools; stopping rules; CP-SAT modeling.
*Interactive:* live model with adjustable Big-M, gap and time limit.

**SOL-04 · Building nonlinear and conic models in code** (from 43 · wave 2)
CVXPY and its rules; parameters for fast re-solves; Pyomo with IPOPT; automatic differentiation; starting points; checking derivatives.
*Interactive:* change a constraint and see which rule rejects it.

**SOL-05 · Data into models** (new · wave 2)
Tables to sets and parameters; validation before solving; units; sparse construction; building million-row models fast; reproducible inputs.
*Interactive:* a broken data set and the checks that catch each fault.

**SOL-06 · Write your own LP solver** (new · wave 2)
Revised simplex in Python, from file reader to optimal basis; LU updates; tolerances; tests against HiGHS on public problems; what is still missing.
*Interactive:* step the reader's own solver through a problem.

**SOL-07 · Write your own MIP solver** (new · wave 3)
Branch and bound around an LP solver; branching rules; cuts; simple heuristics; logs; comparing honestly with mature solvers.
*Interactive:* switch features on and off and see tree size change.

**SOL-08 · Debugging models** (from 44 · wave 1)
Infeasible, unbounded and wrong-but-optimal models; irreducible infeasible sets; elastic relaxation; numerical trouble; a repeatable diagnosis routine.
*Interactive:* diagnose a broken model with real tools.

**SOL-09 · Making models fast** (from 44 · wave 2)
Measure first; reformulate, then tune; benchmarking with seeds and shifted geometric means; performance profiles; public libraries; when to decompose or accept a heuristic.
*Interactive:* compare configurations across many instances and seeds.

**SOL-10 · Testing optimization software** (new · wave 2)
Independent feasibility checks; certificates; tiny instances with known answers; property-based tests; multiple optima in tests; regression on real cases; continuous integration.
*Interactive:* inject a bug and see which test finds it.

### Part 14. Building OR products

**PROD-01 · Finding a problem worth solving** (from 50 and 52 · wave 2)
Where OR pays; interviews that avoid false hope; measuring the current process; return on investment with honest baselines; build, buy or consult; narrow markets.
*Interactive:* value calculator with uncertainty on every input.

**PROD-02 · From model to product** (from 50 and 51 · wave 2)
The planner's day; inputs, overrides, locks and what-if; explaining a plan; trust; why correct models go unused.
*Interactive:* planner screen where a manual change is priced and repaired.

**PROD-03 · Architecture of an optimization service** (from 50 · wave 2)
Request to plan, end to end; why solves leave the web process; queues and workers; stateless services; the complete `opt_saas/` code; choosing boring technology.
*Interactive:* follow one job through every component, then make each one fail.

**PROD-04 · Data model and API** (from 50 and 51 · wave 2)
Versioned inputs, runs and results; tenants and row-level security; idempotency; long-running job APIs; streaming progress; schema changes.
*Interactive:* working API console over a versioned schema.

**PROD-05 · Running solvers in production** (from 51 · wave 2)
Memory and time limits; isolation; cancellation; retries that are safe; autoscaling; deterministic runs; caching and warm starts.
*Interactive:* load simulator showing queue time against worker count.

**PROD-06 · When there is no feasible answer** (from 51 · wave 2)
Conflicts explained in the user's words; soft constraints and penalties; repair suggestions; partial plans; fallbacks when time runs out.
*Interactive:* overload the clinic and get useful advice instead of an error.

**PROD-07 · Measuring, monitoring and improving** (new · wave 2)
Shadow runs; experiments when plans interact; model and data drift; plan stability; alerts that matter; safe rollout and rollback; who owns the model.
*Interactive:* dashboard where the reader finds a silent failure.

**PROD-08 · Security, billing and the business side** (from 51 · wave 2)
Tenant isolation; secrets; audit trails; privacy; metering and billing; pricing by value; solver licenses; support promises.
*Interactive:* unit-economics model for an optimization product.

**PROD-09 · Product 1: CutOpt** (from 52 · done, in review)
Bar cutting, from the owner's complaint to a deployment on Vercel: requirements, architecture, every file of backend, frontend and optimizer, tests. Ends with ideas for other products, until PROD-10 to PROD-12 build three of them.
*Interactive:* the working product, running in the page.

**PROD-10 · Product 2: RosterPulse** (from 52 · wave 2)
Clinic rostering, using IP-10, STO-03 and APP-09.
*Interactive:* the working product.

**PROD-11 · Product 3: RouteLite** (from 52 · wave 2)
Time-window dispatch, using NET-02, BIG-07 and APP-07.
*Interactive:* the working product.

**PROD-12 · Product 4: PeakShave** (from 52 · wave 2)
Battery and fleet charging, using LP-02, UNC-02 and APP-12.
*Interactive:* the working product.

**PROD-13 · Launching, selling and AI assistants** (new · wave 3)
First pilot and its success test; integrating with ERP and spreadsheets; contracts and responsibility for decisions; growing from one customer; language models as the interface, with the solver as the source of truth.
*Interactive:* chat request turned into a checked model change.

**PROD-14 · End-to-end optimization SaaS project** (the first version of PROD-03 · done)
Back at the owner's wish, unchanged: the explorer for every file of `opt_saas/`, the solver graph, the console to try the API, the twelve lessons, the simulator, and its quizzes and exercises. Do not rebuild or remove it without asking.
*Interactive:* all of the above.

### Part 15. Career

**CAR-01 · Jobs in operations research** (new · wave 2)
Roles and how they differ; what teams do; skills matched to the seven domains of the [INFORMS Analytics Framework](https://info.informs.org/analytics-framework); routes in from school, software, science and industry; certification.
*Interactive:* skills map from a target role back to chapters.

**CAR-02 · The OR interview, worked** (new · wave 2)
Complete model answers to modeling, theory, coding and case questions, with what the interviewer looks for and how good answers go wrong.
*Interactive:* watch one case unfold as the interviewer changes the constraints.

**CAR-03 · Three portfolio projects** (new · wave 2)
Full specifications and reference builds for a modeling project, a solver project and a product project; writing them up; presenting them.
*Interactive:* explorer for each reference project.

**CAR-04 · Reading papers and staying current** (new · wave 3)
How to read an OR paper and reproduce its results; judging claims; benchmarks; contributing to open-source solvers; where the field is moving.
*Interactive:* annotated walk through one paper's main result.

## 5. Reading paths

| Reader | Path |
| :--- | :--- |
| High-school student | Parts 1 and 2 in order, LP-01 to LP-08, NET-01 to NET-06, IP-01 to IP-06, DYN-01, STO-01 to STO-03, STO-07 and STO-08, GAM-04 |
| Aiming for an OR job | Every wave 1 chapter, then Part 13, IP-09, IP-10, BIG-01 to BIG-07, BIG-09, two chapters from Part 12, Part 15 |
| Software engineer building a product | START-02 to START-04, LP-01, LP-02, LP-08, IP-01 to IP-06, IP-10, SOL-01 to SOL-03, SOL-05, SOL-08 to SOL-10, BIG-09, one application, all of Part 14 |
| Graduate student | FND-04 to FND-06, then all of Parts 3 to 11 |

## 6. Build order

### Wave 0: platform and pilot

These come first because every chapter depends on them.

| Task | What to build | Done when |
| :--- | :--- | :--- |
| P1. IDs and references | Chapter IDs in frontmatter, computed numbers, and a `<Ref>` component for chapters, equations, theorems, figures and examples | A broken reference fails the build and no number is typed by hand, including in `HomeClient.tsx` |
| P2. Content checker | A script that checks frontmatter, references, banned components, formula errors, duplicate headings and links | It runs in `npm run build` and fails on any error |
| P3. Code from files | Listings live in `code/<slug>/` and pages import them with their captured output | The code a reader sees is the code that was run |
| P4. Verification | `verify/<slug>.py`, pinned Python packages, one command that runs all of them | Every number in a rebuilt chapter is asserted by a script |
| P5. OR engine | Tested TypeScript algorithms in `src/lib/or/`, using exact fractions where the text does | Widgets compute from the engine and results match a trusted solver |
| P6. Widget kit | One frame, controls, stepper, chart and print fallback, with each widget loaded only where it is used | A chapter downloads only its own widgets |
| P7. In-browser solving | A real LP and MIP solver through WebAssembly in a worker, for example the [`highs` package](https://npmjs.com/package/highs), and Python cells that load on first click, for example [Pyodide](https://pyodide.org) | Check licenses and that every promised package exists in the pinned version |
| P8. Readable derivations | Replace the old `StepDerivation` widget with typeset mathematics, all steps visible by default and in print | No derivation is printed as plain text |
| P9. Sources | One bibliography file and a `<Cite>` component with a references section per chapter | Every factual claim can be traced |
| P10. Search and PDF | Section-level search. A PDF made from the real pages, since today's script turns formulas into plain text | Search stays fast at full size and PDF formulas are typeset |

**Pilot.** Then build three chapters that test different things: **LP-05** (an algorithm), **STO-03** (derivations and simulation) and **PROD-03** (software). Stop there. The owner reads all three, and the master prompt is adjusted before anything else is written. Correcting the standard after three chapters is cheap; after a hundred it is not.

### Waves 1 to 3

| Wave | Contents | Why here |
| :--- | :--- | :--- |
| 1 | The classic core: everything a full university OR sequence covers | Stands alone as a complete textbook |
| 2 | Practice: solver internals, large-scale methods, applications, products, career | Delivers the job and product goals |
| 3 | Advanced and frontier topics | Completes the coverage |

Inside a wave, follow the order in section 4, so each chapter can rely on the ones before it. While the rebuild runs, old chapters stay online until their replacements are ready.

## 7. Status

Update this table in the same commit as the chapter. States: `planned`, `drafting`, `in review`, `done`. A chapter with no row is `planned`.

| ID | State | Slug | Notes |
| :--- | :--- | :--- | :--- |
| P1 | done | | Order and IDs in `src/data/book-order.mjs`, numbers and references in `src/lib/`, syntax in the README |
| P2 | done | | `scripts/check-content.mjs`, run first by `npm run build`. The old chapters may keep their quizzes until each is rebuilt; its `NOT_REBUILT` list tracks them. `WITH_EXERCISES` lists the chapters that may have exercises |
| P3 | done | | Listings in `code/`, run by `npm run code`, rules in the README. PROD-03 replaced the 17 `opt_saas` files that its page showed from `src/data/optSaasProject.ts` by new ones that are run. Not moved yet: the 16 short snippets inside the exercises of SOL-01 to SOL-04 and SOL-08, which go when those are |
| P4 | done | | `verify/`, run by `npm run verify`, rules in the README. The build requires it for every rebuilt chapter. LP-05 is the first chapter that passes it |
| P5 | done | | `src/lib/or/`, tested by `npm test` against answers from `npm run trusted`, described in the README. It has what the interactives of today and LP-05 need; each later chapter adds its own algorithms. The case studies have their own small engine in `src/lib/cases/`, which solves with HiGHS |
| P6 | done | | Kit in `src/components/kit/`, described in the README. `src/components/widgets.tsx` loads each widget only where it is used, and `scripts/check-pages.mjs` checks that in every build: a typical chapter now downloads 420 KB of uncompressed JavaScript instead of 960. |
| P7 | done | | `SolverLab` solves any model a reader types with HiGHS, in `src/lib/solver/`; first shown in SOL-02. Listings get a Run button when `npm run code` could run them in Pyodide: 45 of 52 do. OR-Tools, Pyomo, FastAPI and Pydantic are not offered there. Described in the README under "Running in the Browser" |
| P8 | done | | `Derivation` and `Step` in `src/components/mdx/AcademicBlocks.tsx`, described in section 11 of the master prompt. All 18 derivations are rewritten, typeset and without JavaScript, and gaps in their reasoning are closed. `scripts/check-content.mjs` refuses a formula typed as plain text in one. |
| P9 | done | | `<Cite>` and `src/data/bibliography.mjs`, described in the README under "Citing Sources". The references of a chapter, also in the PDF and search, make themselves in `src/lib/citations.mjs`. Claims about history, savings, speed and licences in the old chapters were checked: wrong ones are corrected, and those without a source are gone. Exercises were left alone, since they go with the rebuild |
| P10 | done | | Search of every section in `src/lib/search/`, and the book PDF printed from the real pages by `npm run pdf`, both described in the README. A search loads a few small files, so it stays fast at ten times the text. The PDF has 690 pages, bookmarks and page numbers. It is made by hand, since the build server has no Chrome, and the build says when it is out of date. Nine models that were wider than a page are now set on several lines |
| START-01 | in review | "What Operations Research Is, and Where It Came From", slug unchanged | Waits for the owner to read it. All cited facts of the old page are still there, told as a story. New are the kiosk (knowing is not deciding), the map of the field, a week at work, and the Boston school times as a documented failure. The drawn diagram of the field became the map. |
| START-02 | in review | "Decisions, Objectives and Constraints", slug unchanged | Waits for the owner to read it. The workshop is now solved by hand with trades, and the shake, the bakery, the overtime exercise and the forecast exercise are still there. New are the search by small steps, bounds and gaps, counting, and a goal that is reached in the wrong way. The constraint builder left this page and is still used by FND-01. |
| FND-01 | in review | "Functions, Equations and Inequalities", unchanged | Waits for the owner to read it. All old examples and exercises are still there in new words: the ratio, the logarithm, the three kinds of models, the absolute value, the triangle and the saddle. New are the print shop, a function explorer, the depot on a street, the discount that a solver cheats, shares, and sums with indices. |
| FND-02 | in review | "Vectors and Matrices", slug unchanged | Waits for the owner to read it. The basis of a linear program is now explained only in LP-04, where it was already proved, and the workshop became a garden shop that mixes bags. All five exercises are still there. New are two figures, the proofs about angles, rank, square matrices and eigenvalues, a program with exact fractions, and the table of correlations that contradicts itself. |
| FND-04 | in review | "The Geometry of Feasible Regions", slug unchanged | Waits for the owner to read it. The triangle, the region without a corner and all five exercises are still there. New are a region in space that can be turned, the mixing of plans, and the proofs that cuts leave no dents, that three descriptions of a corner agree, that best plans form a face, and what a polyhedron is made of. `LPFeasibleRegionViz` left the page and is still used by BIG-09 and the homepage. |
| FND-05 | in review | "Calculus for Optimization", unchanged | Waits for the owner to read it. The saddle, the certified lowest point and the exercises are still there; the two exercises about the same surface became one, and an exercise on the tank is new. New are the water tank as a thread, Taylor's formula with proof, how answers follow their data, differences and automatic differentiation in code, and the figure with a map and a cut. `GradientDescentViz` left the page and is still used by NLP-02 and NLP-03. |
| FND-06 | in review | "Convexity", slug unchanged | Waits for the owner to read it. The advertising curve, the whole numbers and all five exercises are still there. New are the figure with three tests, the proof that they agree, the call center that is free on average, the village with two answers, rules for building, subgradients, the separating line with its figure, and a program that hunts for counterexamples. `ConvexVsNonconvexViz` left the page and is still used by NLP-01 and NLP-11. |
| IP-01 | in review | "Why Whole Numbers Change Everything", slug unchanged | Waits for the owner to read it. Both rounding examples and the bolts and ships are still there, with a story about vans. The branch and bound figure left this page and stays in IP-06; a figure about rounding took its place. New are the theorem on what rounding down costs, a proof with bounds, and an experiment. |
| IP-02 | in review | "Binary Variables and Logic", slug unchanged | Waits for the owner to read it. All old rules, examples, exercises and the big M figure are still there; the smallest batch was both an example and an exercise and is now in the text. New are the baker's rules, the proof that every rule can be written, the figure in which readers write a limit themselves, a real case of a solver fooled by a huge M, and running times of ovens. |
| IP-03 | in review | "The Classic Integer Models", slug unchanged | Waits for the owner to read it. The fire stations, the three warehouses, lot sizing and all five exercises are still there. New are bin packing, coloring, quadratic assignment, how each model sounds in a business request, the figure with five models to solve, and programs for a knapsack in two ways and for exams. |
| IP-05 | in review | "Relaxations and Strong Formulations", slug unchanged | Waits for the owner to read it. The warehouse with two models, the two rounded limits, Meyer's theorem and the exercises are still there. The branch and bound figure and the big M figure left this page and stay in IP-06 and IP-02. New are the figure with two limits to push, the proofs about stronger and ideal formulations, a comparison of 1 against 175 linear programs, and four models of lot sizing. |
| IP-06 | in review | Title and slug unchanged | Waits for the owner to read it. The vans with their tree, the figure for your own problem, the branching rules, the feasibility pump, RINS and four of the five exercises are still there; the proof that a split loses nothing moved from the exercises into the text. New are the flats, the proofs, the figure with bound and best plan, four programs, a search that must explode, and the fifth exercise. |
| IP-07 | in review | Title and slug unchanged | Waits for the owner to read it. The drone, both Gomory cuts, the row with everything in it and the exercises are still there. The long formula for rounding a whole limit with several variables is gone, because the mixed-integer cut gives the same. New are the carpenter with a figure to make your own cuts, a way to measure cuts, separation, lifting, flow covers, the cuts for lot sizing with proof, a rounding error that loses a plan, and three programs. |
| IP-08 | in review | "Advanced Modeling", slug unchanged | Waits for the owner to read it. The freight weights, the two suppliers, the rules for equal bins, the round trip and most exercises are still there. The big M figure left this page and stays in IP-02, and indicator constraints are now only in IP-02. New are five models of one curve with a figure and a comparison, the best model for "either or" with proof, symmetry measured, two rules that lose the best plan, a loop that adds broken limits, two goals, and four programs in place of the old one. |
| NLP-01 | in review | "Nonlinear Models: When the World Bends", slug unchanged | Waits for the owner to read it. The point in the square, the divided budget and the hole in the region are still there. The figure with the chord left this page and stays in NLP-11. New are the workshop with falling prices as a figure, the four reasons to bend, why economies of scale lead to corners, the error of straight pieces with proof, a linear model that loses customers, and two programs. |
| NLP-02 | in review | "Unconstrained Optimization: Flat Places", slug unchanged | Waits for the owner to read it. The bowl, the cube and the fourth power, the saddle, the line through two points and the cubic are still there, and the tilted W is now a program. The exercise with two separate parabolas left. The figure of gradient descent moved to NLP-03, where it already was. New are a surface that the reader bends, proofs of both conditions and of existence, golden section and Newton derived for the price of a cup, and the kiosk whose best place has no slope. |
| NLP-03 | in review | "Gradient Methods: The Way Downhill", slug unchanged | Waits for the owner to read it. All five exercises, the one-variable figure, backtracking, Newton, BFGS and L-BFGS are still there. Until NLP-04 is written, this chapter also holds Newton in many variables, trust regions and quasi-Newton. The race of five step rules replaced the two-method figure, which stays in SOL-04. New are the delivery fit that scaling saves, both rates with proof, momentum derived, and training on small samples. |
| NLP-05 | in review | "KKT Conditions: When the Walls Push Back", slug unchanged | Waits for the owner to read it. The closest point of a road, the two cases, the saddle with a limit, the figure with the price of a limit and four of the five exercises are still there. The question why a wall cannot pull moved into the text, and so did the wall with a zero normal. Until NLP-06 is written, this chapter also holds a short part on bounds from prices. New are the drone and the balance of forces as a figure, a full proof from it, power plants as program and exercise, and prices with the wrong unit. |
| NLP-07 | in review | "Convex Programming: Written So That It Is Convex", slug unchanged | Waits for the owner to read it. The ladder, fitting as a quadratic program, the limit safe against a ball, the fence with logarithms, the matrix problem and square over linear are still there. The exercise on a ball being convex left, and the one on a wall without room is now in NLP-05. New are a figure in which the reader types a formula and the rules answer part by part, the same checker in Python, a repaired table of correlations, a wrong row in a fit, and the pump whose relaxed equation burns money. |
| NLP-11 | in review | "Nonconvex Problems: Many Valleys", slug unchanged | Waits for the owner to read it. The wavy curve with its two starts, the four planes around a product, their gap and what a split does to it, tightening of limits, the bowls below a curve and the figure with the chord are still there. The table that compares genetic algorithms with exact solvers became two paragraphs. New are the juice tank with one good and one bad plan, its proof by hand and by program, a figure that splits boxes under a curve until nothing is left, the difference of two convex functions, and a model without limits. |
| NLP-09 | in review | "Nonlinear Solvers: Four Ways to a Wall", slug unchanged | Waits for the owner to read it. The spring that is never stiff enough, the learned price, the barrier with its table, the four steps of sequential quadratic programming, the choice of walls and the matrix of 80 GB are still there. The table of algorithms became a table of questions. New are a figure that runs four methods side by side, one round by hand, filters, how to read the output of a solver, a plan that is "optimal" because its cost was counted in billions, and two programs. |
| BIG-09 | in review | "Choosing a Model: The Smallest One That Tells the Truth", slug unchanged | Waits for the owner to read it. The switch times an amount, the liters of diesel and the smallest of three benefits are still there. The figure of the feasible region left the page and stays on the home page. New are a figure that turns five answers into a model, a method and a promise, ten requests worked out one by one, a rule judged by a cheap bound, and the call center that a straight model lets collapse. No exercises, as planned. |
| NET-01 | in review | "Network Flows: Whole Numbers for Free", slug unchanged | Waits for the owner to read it. It still covers the whole family, because NET-02 to NET-08 do not exist yet: shortest routes with the old network, negative arcs, most flow and the cut, cheapest nets, the 3 by 4 table of factories and stores with its loop, the 4 by 4 table of technicians with all steps of the Hungarian method, cost with capacities, several goods, and the figure with two routes. The three exercises on balance became one. New are a figure in which the reader pushes water by hand and may take flow back, the proofs of whole numbers, of Dijkstra's method and of the cut, one short program that solves five of these problems, a ring with one and a half trains, and the dispatcher who takes the nearest technician first. The separate programs for the table and for the Hungarian method left. |
| APP-01 | in review | "Inventory: How Much, and When", slug unchanged | Waits for the owner to read it. It covers APP-02 and APP-03 too, because they do not exist yet. Kept: the order size with its flat curve, own production, both kinds of discount, the shared shelf, the newsvendor, the level with both kinds of chance, both service measures, the plan for changing weeks, levels s and S, and one warehouse instead of nine. New are waiting customers from the roadmap, a figure that runs a shop day by day for a hundred years, the proofs, the shop that forgot that it looks only once a day, and the order that changes when the horizon grows. The exercises on doubled holding cost, two weeks, nine depots and limits stay. The one on own production moved into the text. |
| APP-04 | in review | "Scheduling: Who Goes First?", slug unchanged | Waits for the owner to read it. It covers APP-05 too, because that chapter does not exist yet. Kept: the three-part names, the rules for the sum of ends, the worst delay and the late jobs, two machines in a row, projects and how to speed them up, both models with switches and with slots, setups, and the figure about big limits. New are a figure in which the reader swaps neighbors and sees what each swap saves, the proofs, machines side by side, a project that takes longer with one person more, a job shop with CP-SAT, and a price for each day of speed. Of the six exercises, two pairs were joined, and one about chance in projects is new. |
| UNC-02 | in review | "Stochastic Programming: Decide Now, Adapt Later", slug unchanged | Waits for the owner to read it. It covers UNC-04 and UNC-05 too, because they do not exist yet. Kept: the bakery with its two values, plans in two steps, samples, promises with a chance, the average of the worst cases as a linear program, and the box, the budget and the ball around uncertain numbers. New are a figure and an example in which the best plan buys a machine that no single future would buy, plans from few samples that promise too much, a mix of three offers under more and more care, and a loaded day whose price of safety is measured. Of the six exercises, the quantile moved into the text, and the one on the average of the worst cases became a calculation with two loans. |
| BIG-01 | in review | "Column Generation: Never Write It All Down", slug unchanged | Waits for the owner to read it. It covers BIG-02, BIG-03 and BIG-04 too, because they do not exist yet. Kept: the paper mill, the split into a master and proposals, the plant with its cuts, prices for hard limits, routes with branching, the step size of the subgradient method, and the table of books, which is shorter now because chapter 1 has the full list. New are two figures, in which the reader finds patterns by their price and learns a curve line by line, a fourth width in the mill, a plant with three futures, a machine problem in which prices give a better bound than the relaxation, and a headquarters that learns why a price is not enough. |
| DYN-01 | in review | "Dynamic Programming: The Future Only Asks Where You Are", slug unchanged | Waits for the owner to read it. It covers DYN-02 and DYN-03 too, because they do not exist yet. Kept: the box with its full table, the teams that are shared among products, the van with all its years, both directions, and the states that explode. New are two figures, in which the reader fills the table and the years, the proof, a toll pass that a map forgets, offers for a car by hand and by simulation, a tour through 13 places, and one short program for three problems. The five exercises stay, with new numbers in the last one. |
| STO-01 | in review | "Markov Chains: Forget the Start, Decide Each Week", slug unchanged | Waits for the owner to read it. It covers DYN-04 and the first steps of STO-02 and DYN-05 too, because they do not exist yet. Kept: the customers, the funnel, the cluster by hand, the formula for the waiting time when the length of a service varies, and the linear program. New are two figures, the proof that the start is forgotten, calls from small chances, a machine that is run or repaired, a program that learns without knowing the chances, and customers that a chain gets wrong. Little's law, one server and many servers were only listed here and are now only in STO-03, which derives them. |
| GAM-04 | in review | "Game Theory, Goal Programming and Decision Trees", slug unchanged | Waits for the owner to read it. It covers GAM-01 and the first steps of GAM-02, GAM-05 and GAM-07 too, because they do not exist yet. Kept: the game with the value 3, the plans that weights miss, the three targets that do not fit, and the tree with the pilot. New are two figures, the minimax theorem from duality, a guard for three stations, the road that slows everybody down, a shared taxi, an honest auction, and a score that a bad offer turns around. |
| BIG-06 | in review | "Heuristics: Good Plans Without a Proof", slug unchanged | Waits for the owner to read it. It covers BIG-07 too, because it does not exist yet. Kept: the five places by hand, the savings for four customers, the promise of 1.5 with its proof, and the mix of routes with an integer program. New are a figure with three methods on 40 stops, an exact tour to compare with, a race of five methods with 20 runs each, rules for a fair test, and a program that mixes routes from 300 runs. |
| SOL-01 | in review | "Python Tools: The Language and the Engine", slug unchanged | Waits for the owner to read it. Kept: the table of tools and licenses, the workshop in several tools, CP-SAT, and what to do when building takes longer than solving, now with a program. The small portfolio moved out, because SOL-04 has a larger one. New are a figure that recommends tools with reasons, a model file line by line that two engines read, and a trap in it. |
| SOL-02 | in review | "Linear Programs in Code: From Paper to Python", slug unchanged | Waits for the owner to read it. Kept: the workshop to solve on the page, SciPy, PuLP and Pyomo, the signs of the prices, and four of the exercises with the same numbers and shorter answers. New are deliveries from two depots in five libraries, a figure that marks the same part in each of them, prices explained by hand, a plan function with a check that does not know the model, and two mistakes: a missing cost and a missing lower bound. The figure on ranges is still in LP-09. |
| SOL-03 | in review | "Integer Programs in Code: A Plan, a Bound and a Clock", slug unchanged | Waits for the owner to read it. Kept: the two warehouses with 1,400 USD, PuLP and SciPy, the choice of suppliers now with numbers, and the five exercises with shorter answers. New are a figure with M, gap and steps, a town with 25 sites, stopping rules with a real solver, limits that are added only when they are broken, starts, "if" rules and a list of several plans in CP-SAT, and what "Optimal" means after an early stop. The figure on Big-M alone is still in IP-02 and in the chapter on scheduling. |
| SOL-04 | in review | "Nonlinear Programs in Code: Right Slopes, Good Starts", slug unchanged | Waits for the owner to read it. Kept: the portfolio in CVXPY, now for five targets with a parameter, the curve with two valleys and many starts, the listing for Pyomo and IPOPT, which is not run, the figure with gradient descent and Newton, and the five exercises with shorter answers. New are a figure on the error of a guessed slope, automatic differentiation in thirty lines, a wrong sign that a check finds, a search that falls off the edge of a logarithm, and an advertising budget with its price. |
| SOL-08 | in review | "Debugging Models: The Model Detective", slug unchanged | Waits for the owner to read it. Kept: limits that give way, the smallest conflict with a shorter program, the Gurobi listing, which is not run, the list for slow models, the site that is almost closed, now with a real run, and ties. The log is now a real one and no longer written by hand. New are a figure with five broken days in a bakery, the box for models without a limit, four tests that find planted mistakes, and a fair race between two models. It also covers what SOL-09 and SOL-10 plan. |
| PROD-05 | in review | "Running a SaaS: Many Customers, One Machine", slug unchanged | Waits for the owner to read it. Rebuilt on the job table of PROD-03, without Redis, so that nearly every listing runs. Kept: safe keys, the rules of PostgreSQL that keep customers apart, limits on memory, news and stopping, bills that never count twice, the way out for 780 USD, and what 90 or 130 more hours bring. Dropped: the listings for Redis and ARQ, the formula for compute units, and the picture of all parts. New are a figure in which customers take turns, three ways out with their prices, and what a month of solving costs. It also covers much of what PROD-06 and PROD-08 plan. |
| LP-01 | in review | "What a Linear Program Is", slug unchanged | Waits for the owner to read it. Written again from the workshop. The furniture example, the refinery blend and the constraint builder are gone from this page; the workshop, the feed mill and the reader's own plans do their work. The shipping example with the cost of 430 moved from the exercises into the text. The constraint builder is still used by FND-01. |
| LP-03 | in review | "Solving a Linear Program With a Picture", slug unchanged | Waits for the owner to read it. Every old example is still there; the open region became a clinic with nurses and students. New are the proof that some corner is best, the rule with the two factors, the feed mill drawn on a flat sheet, and a program that is compared with HiGHS on 500 random problems. `LPFeasibleRegionViz` left the page and is still used by BIG-09 and the homepage. |
| LP-04 | in review | unchanged | Waits for the owner to read it. The title keeps "Canonical Form", and the text now defines both forms and warns that authors use the names differently. The old claim that solvers accept only one form was wrong and is corrected. The old examples are still there, most of them inside the text. The quizzes went. LP-05 repeats the definition of a basis and the corner theorem, so that it can be read alone |
| LP-05 | in review | `simplex-algorithm-first-principles` | Pilot. Waits for the owner to read it. Steps of length zero and Bland's rule are explained briefly here, without the proof, because LP-07 does not exist yet; when it does, that section can shrink and point to it. In print, code and worked examples now go on overleaf instead of leaving an empty page |
| LP-06 | in review | unchanged | Waits for the owner to read it. The four steps of the old derivation, the tableau of both phases, the big-M trace with M = 100 and the infeasible example are still there, now as one story about a clinic and a bakery. The claim that a penalty above 10¹² breaks the method had no source and was replaced by a program that shows where it breaks. The old listing was replaced by four. The quizzes went, and five exercises stayed or were replaced |
| LP-08 | in review | unchanged | Waits for the owner to read it. The table with the conversion rules is still there, now with the reason for each sign. The quizzes went, and five of the exercises stayed or were replaced, each with a full solution. The best prices at a corner with too many limits are only mentioned, because they belong to LP-09, and the dual simplex method is left to LP-10 |
| LP-09 | in review | unchanged | Waits for the owner to read it. The furniture example was replaced by the Apex workshop, so that the numbers continue chapters 11 and 13. All old topics are still there: both kinds of ranges, the new product, the 100 percent rule and the degenerate prices, the last two now with proofs. The interactive about hours now works for any limit of any small problem and also appears in SOL-02. The quizzes went, and five exercises stayed or were replaced |
| LP-10 | in review | unchanged | Waits for the owner to read it. LP-11 and LP-13 are not written yet, so the interior-point derivation and the presolve, scaling and tolerance material stay here, with more detail than before, until those chapters exist. The old text said that a variable in a single equation can always be deleted with its row. That was wrong and is corrected with an example. The two old presolve examples, the tolerance example and the choice between simplex and barrier are still there. No exercises, as before |
| STO-03 | in review | `queues-you-can-solve-exactly` | Pilot. Waits for the owner to read it. New slug, since `markov-chains-queuing-and-mdps` stays with STO-01. Random arrivals and exponential times are introduced briefly here, because STO-02 does not exist yet, and the variability of service times is only mentioned, because it belongs to STO-04. When those exist, add references to them, and to STO-08 for simulation |
| PROD-03 | in review | `end-to-end-optimization-saas-project` | Pilot. Waits for the owner to read it. The `opt_saas/` service in `code/` is new, and its own programs run it and break it on purpose. The listings of PROD-05 still belong to the old version, with Redis, and must be fitted to this one. The warehouse and portfolio models are no longer in the service, because other chapters already show them |
| PROD-09 | in review | unchanged | Waits for the owner to read it. The four blueprints gave way to one complete product, `cutopt/` in `code/`, at the owner's wish: Python, FastAPI, Pydantic and React, no Redis, a folder for each part, deployment on Vercel. RosterPulse, RouteLite and PeakShave are short ideas at the end; their old code is in Git. Its last section is a course of 16 lessons to click through, `CutOptCourse`, with every file of the product and what each command printed; it has no quiz, as in every rebuilt chapter. Built and tested here, also with PostgreSQL and `vercel build`, but never deployed to an account |
| PROD-14 | done | `optimization-saas-from-math-to-production` | The chapter that PROD-03 replaced, restored from Git with its five interactives and `src/data/optSaasProject.ts`. Only its ID, its address and the missing reading time differ |
| CASE-01 to CASE-05 | in review | unchanged | Waits for the owner to read them. The IDs were APP-03, 06, 09, 12 and 15, which the plan needs for chapters of part 12. Each case is described once as data in `src/lib/cases/studies/`, and the page, the interactives and the tests read it there. The reader's own model is tested exactly for eight of the ten cases. The advertising and portfolio cases have curved goals, which the editor cannot read, so they have a derivation and a curve to explore instead |
