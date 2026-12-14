# Product Specification: Mathematical Optimization Interactive Textbook

## 1. Product Vision
**Mathematical Optimization: First Principles of Linear, Integer, Mixed-Integer and Nonlinear Programming — From Mathematical Foundations to Real-World Optimization SaaS** is an interactive, university-grade digital textbook and reference platform.

Inspired by Gilbert Strang's first-principles teaching philosophy and modern technical documentation platforms, it bridges the gap between rigorous mathematical theory, computational implementation in Python, and commercial Optimization SaaS engineering.

## 2. Target Audience
- **University Students & Researchers** in Mathematics, Operations Research, Industrial Engineering, Computer Science, and Quantitative Finance.
- **Data Scientists & ML Engineers** transitioning from predictive modeling to prescriptive decision-making.
- **Software Engineers & Technical Founders** building commercial Optimization SaaS products.

## 3. Core Features
1. **Academic Homepage**:
   - Book title, subtitle, abstract, author/editorial notes, and topic overview.
   - Interactive learning roadmap & prerequisite dependency map.
   - Expandable full Table of Contents across all 8 Parts.
   - Live reading progress tracker (`localStorage`-backed).
   - Featured mathematical illustrations.
   - Direct actions: **Start Reading** and **Download Complete Book PDF**.
2. **Three-Column Reading Interface**:
   - **Left Sidebar**: Book title, instant search trigger, expandable part/chapter navigation, active chapter highlight, completion badges, reading progress bar.
   - **Center Reading Column**: Optimal measure (`68ch`–`74ch`), chapter metadata (reading time, prerequisites, learning objectives), KaTeX equations, Mermaid diagrams, Shiki-highlighted Python code, interactive mathematical visualizations, worked examples, exercises with expandable solutions, key takeaways, and prev/next chapter navigation.
   - **Right Sidebar**: Auto-generated "On this page" table of contents with scroll-spy active section highlighting, font-size controls, theme toggle, and chapter PDF/print actions.
   - **Mobile/Tablet**: Responsive accessible slide-over drawers for navigation and TOC.
3. **Interactive Mathematical Visualizations**:
   - LP Feasible Region & Objective Slider (graphical optimization).
   - Simplex Vertex-Stepping Visualizer.
   - Gradient Descent & Learning Rate Trajectory Explorer.
   - Convex vs. Nonconvex Landscape Explorer.
   - LP Relaxation vs. Integer Lattice & Branch-and-Bound Tree Visualizer.
   - KKT Conditions & Tangent Cone Visualizer.
4. **PDF & Print Publishing System**:
   - Static build-time generated complete textbook PDF (`public/mathematical-optimization-textbook.pdf`) with cover page, table of contents, page numbers, equations, and structured formatting.
   - Per-chapter PDF/Print view with `@media print` academic typesetting.
5. **Search & Study Tools**:
   - Full-text client-side search across all chapters, definitions, theorems, and equations with result highlighting and keyboard shortcut (`Ctrl/Cmd + K`).
   - Chapter completion markers, reading progress percentage, font-size adjustment, dark/light mode, copy-to-clipboard for LaTeX equations and Python code.

## 4. Curriculum Architecture (8 Parts)
1. **Part I — Mathematical Foundations**: Decision modeling, functions, linear algebra, geometry of optimization, multivariable calculus, convexity.
2. **Part II — Linear Programming**: LP formulation, graphical solutions, standard form, Simplex algorithm, Two-Phase & Big-M, duality theory, sensitivity analysis, interior-point methods.
3. **Part III — Integer & Mixed-Integer Programming**: Integrality, binary & logical constraints, classic ILP/MILP formulations, LP relaxation, Branch and Bound, cutting planes, advanced MILP modeling.
4. **Part IV — Nonlinear Programming**: Nonlinearity, unconstrained optima, gradient descent & Newton's method, Lagrange multipliers & KKT conditions, convex NLP, nonconvex & global optimization, SQP & barrier solvers.
5. **Part V — Advanced Operations Research**: Network optimization, scheduling, stochastic & robust optimization, decomposition (Dantzig-Wolfe, Benders).
6. **Part VI — Python & Optimization Solvers**: NumPy/SciPy, PuLP, Pyomo, OR-Tools, HiGHS, CVXPY, IPOPT, Gurobi/CPLEX/SCIP, solver debugging & IIS.
7. **Part VII — Real-World Case Studies**: Production mix, facility location, inventory, vehicle routing, workforce scheduling, energy, portfolio optimization, telecom, pricing, capital budgeting.
8. **Part VIII — Building Optimization SaaS**: SaaS architecture, reusable optimization engines, FastAPI & async job queues, database modeling, UX for non-technical users, scalability & commercialization.

