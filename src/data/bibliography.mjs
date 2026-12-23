/**
 * Every source the book cites. A chapter cites one with <Cite source="kuhn-1955" />, and the
 * list of references at its end is made from what it cites. Keys are permanent.
 *
 * `read` says what the person who added the source actually read, so nobody leans on more than that:
 *   record     the publisher's entry: enough to say where a result was published, never to back a number
 *   abstract   the abstract as well: enough for what the abstract says
 *   text       the work itself
 *   page       a web page, read on the day in `seen`
 *
 * @typedef {{
 *   by: string,
 *   title: string,
 *   in?: string,
 *   from?: string,
 *   year?: number,
 *   doi?: string,
 *   url?: string,
 *   read: "record" | "abstract" | "text" | "page",
 *   seen?: string,
 * }} Source `in` is the journal or book with volume and pages; `from` is a publisher. One of `doi` and `url`.
 */

/** @type {Record<string, Source>} */
export const SOURCES = {
  // History of the field
  "mactutor-erlang": { by: "J. J. O'Connor and E. F. Robertson", title: "Agner Krarup Erlang", from: "MacTutor History of Mathematics, University of St Andrews", url: "https://mathshistory.st-andrews.ac.uk/Biographies/Erlang/", read: "page", seen: "2026-12-23" },
  "harris-1913": { by: "Ford W. Harris", title: "How Many Parts to Make at Once", in: "Factory, The Magazine of Management, 1913; reprinted in Operations Research 38(6), 947–950", year: 1990, doi: "10.1287/opre.38.6.947", read: "abstract" },
  "erlenkotter-1990": { by: "Donald Erlenkotter", title: "Ford Whitman Harris and the Economic Order Quantity Model", in: "Operations Research 38(6), 937–946", year: 1990, doi: "10.1287/opre.38.6.937", read: "abstract" },
  "von-neumann-1928": { by: "John von Neumann", title: "Zur Theorie der Gesellschaftsspiele", in: "Mathematische Annalen 100(1), 295–320", year: 1928, doi: "10.1007/BF01448847", read: "record" },
  "minimax-theorem": { by: "Wikipedia", title: "Minimax theorem", url: "https://en.wikipedia.org/wiki/Minimax_theorem", read: "page", seen: "2026-12-23" },
  "kantorovich-1960": { by: "L. V. Kantorovich", title: "Mathematical Methods of Organizing and Planning Production", in: "Management Science 6(4), 366–422 (English translation of the 1939 booklet)", year: 1960, doi: "10.1287/mnsc.6.4.366", read: "abstract" },
  "mactutor-kantorovich": { by: "J. J. O'Connor and E. F. Robertson", title: "Leonid Vital'evich Kantorovich", from: "MacTutor History of Mathematics, University of St Andrews", url: "https://mathshistory.st-andrews.ac.uk/Biographies/Kantorovich/", read: "page", seen: "2026-12-23" },
  "nobel-1975": { by: "The Royal Swedish Academy of Sciences", title: "The Prize in Economics 1975: press release", from: "NobelPrize.org", year: 1975, url: "https://www.nobelprize.org/prizes/economic-sciences/1975/press-release/", read: "page", seen: "2026-12-23" },
  "slide-rule-strategy": { by: "John Merrill", title: "Slide Rule Strategy Begins", from: "Naval Submarine League", year: 2000, url: "https://archive.navalsubleague.org/2000/slide-rule-strategy-begins-mr-merrill", read: "page", seen: "2026-12-23" },
  "or-in-the-atlantic": { by: "Naval Gazing", title: "Operations Research in the Atlantic", url: "https://www.navalgazing.net/OR-in-the-Atlantic", read: "page", seen: "2026-12-23" },
  "morse-kimball-1951": { by: "Philip M. Morse and George E. Kimball", title: "Methods of Operations Research", from: "MIT Press and Wiley", year: 1951, url: "https://openlibrary.org/works/OL9180400W", read: "record" },
  "dantzig-2002": { by: "George B. Dantzig", title: "Linear Programming", in: "Operations Research 50(1), 42–47", year: 2002, doi: "10.1287/opre.50.1.42.17798", read: "record" },
  "bixby-2012": { by: "Robert E. Bixby", title: "A Brief History of Linear and Mixed-Integer Programming Computation", in: "Documenta Mathematica, Extra Volume: Optimization Stories, 107–121", year: 2012, doi: "10.4171/DMS/6/16", read: "text" },
  "stigler-1945": { by: "George J. Stigler", title: "The Cost of Subsistence", in: "Journal of Farm Economics 27(2), 303", year: 1945, doi: "10.2307/1231810", read: "abstract" },
  "diet-history": { by: "Statistical Laboratory, University of Cambridge", title: "History of the Diet Problem", url: "https://www.dpmms.cam.ac.uk/~rrw1/opt/diet_history.html", read: "page", seen: "2026-12-23" },
  "vahrenkamp-2023": { by: "Richard Vahrenkamp", title: "Mathematical Management – Operations Research in the United States and Western Europe, 1945–1990", in: "management revue 34(1), 69–91", year: 2023, doi: "10.5771/0935-9915-2023-1-69", read: "text" },
  "cottle-2012": { by: "Richard W. Cottle", title: "William Karush and the KKT Theorem", in: "Documenta Mathematica, Extra Volume: Optimization Stories, 255–269", year: 2012, doi: "10.4171/DMS/6/28", read: "text" },
  "mactutor-bellman": { by: "J. J. O'Connor and E. F. Robertson", title: "Richard Ernest Bellman", from: "MacTutor History of Mathematics, University of St Andrews", url: "https://mathshistory.st-andrews.ac.uk/Biographies/Bellman/", read: "page", seen: "2026-12-23" },
  "karp-list": { by: "Wikipedia", title: "Karp's 21 NP-complete problems", url: "https://en.wikipedia.org/wiki/Karp%27s_21_NP-complete_problems", read: "page", seen: "2026-12-23" },

  // Linear programming
  "bland-1977": { by: "Robert G. Bland", title: "New Finite Pivoting Rules for the Simplex Method", in: "Mathematics of Operations Research 2(2), 103–107", year: 1977, doi: "10.1287/moor.2.2.103", read: "abstract" },
  "cottle-johnson-wets-2007": { by: "Richard Cottle, Ellis Johnson and Roger Wets", title: "George B. Dantzig (1914–2005)", in: "Notices of the American Mathematical Society 54(3), 344–362", year: 2007, url: "http://math.dartmouth.edu/archive/m16s07/public_html/dantzig.pdf", read: "text" },
  "shamir-1987": { by: "Ron Shamir", title: "The Efficiency of the Simplex Method: A Survey", in: "Management Science 33(3), 301–334", year: 1987, doi: "10.1287/mnsc.33.3.301", read: "abstract" },
  "vanderbei-307": { by: "Robert Vanderbei", title: "ORF 307, Lecture 4: Degeneracy", from: "Princeton University", year: 2018, url: "https://vanderbei.princeton.edu/307/lectures/lec4_show.pdf", read: "text" },
  "burke-407": { by: "James V. Burke", title: "Solving LPs: The Simplex Algorithm of George Dantzig", from: "notes for Math 407, University of Washington", url: "https://sites.math.washington.edu/~burke/crs/407/notes/section2.pdf", read: "page", seen: "2026-12-23" },
  "erickson-simplex": { by: "Jeff Erickson", title: "Linear Programming Algorithms", from: "lecture notes on algorithms, University of Illinois", url: "https://jeffe.cs.illinois.edu/teaching/algorithms/notes/I-simplex.pdf", read: "page", seen: "2026-12-23" },
  "khachiyan-1980": { by: "L. G. Khachiyan", title: "Polynomial algorithms in linear programming", in: "USSR Computational Mathematics and Mathematical Physics 20(1), 53–72", year: 1980, doi: "10.1016/0041-5553(80)90061-0", read: "record" },
  "karmarkar-1984": { by: "N. Karmarkar", title: "A new polynomial-time algorithm for linear programming", in: "Combinatorica 4(4), 373–395", year: 1984, doi: "10.1007/BF02579150", read: "record" },
  "klee-minty-cube": { by: "Wikipedia", title: "Klee–Minty cube", url: "https://en.wikipedia.org/wiki/Klee%E2%80%93Minty_cube", read: "page", seen: "2026-12-23" },
  "forrest-tomlin-1972": { by: "J. J. H. Forrest and J. A. Tomlin", title: "Updated triangular factors of the basis to maintain sparsity in the product form simplex method", in: "Mathematical Programming 2(1), 263–278", year: 1972, doi: "10.1007/BF01584548", read: "record" },
  "harris-1973": { by: "Paula M. J. Harris", title: "Pivot selection methods of the Devex LP code", in: "Mathematical Programming 5(1), 1–28", year: 1973, doi: "10.1007/BF01580108", read: "record" },
  "forrest-goldfarb-1992": { by: "John J. Forrest and Donald Goldfarb", title: "Steepest-edge simplex algorithms for linear programming", in: "Mathematical Programming 57(1–3), 341–374", year: 1992, doi: "10.1007/BF01581089", read: "record" },
  "andersen-1995": { by: "Erling D. Andersen and Knud D. Andersen", title: "Presolving in linear programming", in: "Mathematical Programming 71(2), 221–245", year: 1995, doi: "10.1007/BF01586000", read: "record" },
  "highs-solvers": { by: "HiGHS", title: "Solvers", from: "HiGHS documentation", url: "https://ergo-code.github.io/HiGHS/dev/solvers/", read: "page", seen: "2026-12-23" },
  "highs-options": { by: "HiGHS", title: "List of options", from: "HiGHS documentation", url: "https://ergo-code.github.io/HiGHS/stable/options/definitions/", read: "page", seen: "2026-12-23" },
  "highs-iis": { by: "HiGHS", title: "Advanced features", from: "HiGHS documentation", url: "https://ergo-code.github.io/HiGHS/dev/guide/advanced/", read: "page", seen: "2026-12-23" },
  "gurobi-simplex": { by: "Gurobi Optimization", title: "Simplex Logging", from: "Gurobi Optimizer Reference Manual", url: "https://docs.gurobi.com/projects/optimizer/en/current/concepts/logging/simplex.html", read: "page", seen: "2026-12-23" },
  "gurobi-iis": { by: "Gurobi Optimization", title: "Infeasibility Analysis", from: "Gurobi Optimizer Reference Manual", url: "https://docs.gurobi.com/projects/optimizer/en/current/features/infeasibility.html", read: "page", seen: "2026-12-23" },

  // Integer programming
  "gomory-1958": { by: "Ralph E. Gomory", title: "Outline of an algorithm for integer solutions to linear programs", in: "Bulletin of the American Mathematical Society 64(5), 275–278", year: 1958, doi: "10.1090/S0002-9904-1958-10224-4", read: "record" },
  "land-doig-1960": { by: "A. H. Land and A. G. Doig", title: "An Automatic Method of Solving Discrete Programming Problems", in: "Econometrica 28(3), 497", year: 1960, doi: "10.2307/1910129", read: "record" },
  "chvatal-1973": { by: "V. Chvátal", title: "Edmonds polytopes and a hierarchy of combinatorial problems", in: "Discrete Mathematics 4(4), 305–337", year: 1973, doi: "10.1016/0012-365X(73)90167-2", read: "record" },
  "cook-1971": { by: "Stephen A. Cook", title: "The complexity of theorem-proving procedures", in: "Proceedings of the Third Annual ACM Symposium on Theory of Computing, 151–158", year: 1971, doi: "10.1145/800157.805047", read: "record" },
  "karp-1972": { by: "Richard M. Karp", title: "Reducibility among Combinatorial Problems", in: "Complexity of Computer Computations, 85–103", year: 1972, doi: "10.1007/978-1-4684-2001-2_9", read: "record" },
  "marchand-wolsey-2001": { by: "Hugues Marchand and Laurence A. Wolsey", title: "Aggregation and Mixed Integer Rounding to Solve MIPs", in: "Operations Research 49(3), 363–371", year: 2001, doi: "10.1287/opre.49.3.363.11211", read: "abstract" },
  "balas-1996": { by: "E. Balas, S. Ceria, G. Cornuéjols and N. Natraj", title: "Gomory cuts revisited", in: "Operations Research Letters 19(1), 1–9", year: 1996, doi: "10.1016/0167-6377(96)00007-7", read: "record" },
  "savelsbergh-1994": { by: "M. W. P. Savelsbergh", title: "Preprocessing and Probing Techniques for Mixed Integer Programming Problems", in: "ORSA Journal on Computing 6(4), 445–454", year: 1994, doi: "10.1287/ijoc.6.4.445", read: "abstract" },
  "achterberg-2005": { by: "Tobias Achterberg, Thorsten Koch and Alexander Martin", title: "Branching rules revisited", in: "Operations Research Letters 33(1), 42–54", year: 2005, doi: "10.1016/j.orl.2004.04.002", read: "record" },
  "scip-parameters": { by: "SCIP", title: "List of all SCIP parameters", from: "SCIP documentation", url: "https://www.scipopt.org/doc/html/PARAMETERS.php", read: "page", seen: "2026-12-23" },
  "danna-2005": { by: "Emilie Danna, Edward Rothberg and Claude Le Pape", title: "Exploring relaxation induced neighborhoods to improve MIP solutions", in: "Mathematical Programming 102(1), 71–90", year: 2005, doi: "10.1007/s10107-004-0518-7", read: "record" },
  "fischetti-2005": { by: "Matteo Fischetti, Fred Glover and Andrea Lodi", title: "The feasibility pump", in: "Mathematical Programming 104(1), 91–104", year: 2005, doi: "10.1007/s10107-004-0570-3", read: "record" },
  "achterberg-2020": { by: "Tobias Achterberg, Robert E. Bixby, Zonghao Gu, Edward Rothberg and Dieter Weninger", title: "Presolve Reductions in Mixed Integer Programming", in: "INFORMS Journal on Computing 32(2), 473–506", year: 2020, doi: "10.1287/ijoc.2018.0857", read: "abstract" },
  "koch-2022": { by: "Thorsten Koch, Timo Berthold, Jaap Pedersen and Charlie Vanaret", title: "Progress in mathematical programming solvers from 2001 to 2020", in: "EURO Journal on Computational Optimization 10, 100031", year: 2022, doi: "10.1016/j.ejco.2022.100031", read: "text" },
  "miplib": { by: "Zuse Institute Berlin and partners", title: "MIPLIB 2017 – The Mixed Integer Programming Library", url: "https://miplib.zib.de/", read: "page", seen: "2026-12-23" },

  // Networks, routing and assignment
  "dantzig-fulkerson-johnson-1954": { by: "G. Dantzig, R. Fulkerson and S. Johnson", title: "Solution of a Large-Scale Traveling-Salesman Problem", in: "Journal of the Operations Research Society of America 2(4), 393–410", year: 1954, doi: "10.1287/opre.2.4.393", read: "abstract" },
  "tsp-history": { by: "Wikipedia", title: "Travelling salesman problem", url: "https://en.wikipedia.org/wiki/Travelling_salesman_problem", read: "page", seen: "2026-12-23" },
  "tsp-optimal": { by: "William Cook", title: "Optimal TSP Tours", from: "University of Waterloo", url: "https://www.math.uwaterloo.ca/tsp/optimal/index.html", read: "page", seen: "2026-12-23" },
  "kuhn-1955": { by: "H. W. Kuhn", title: "The Hungarian method for the assignment problem", in: "Naval Research Logistics Quarterly 2(1–2), 83–97", year: 1955, doi: "10.1002/nav.3800020109", read: "abstract" },
  "munkres-1957": { by: "James Munkres", title: "Algorithms for the Assignment and Transportation Problems", in: "Journal of the Society for Industrial and Applied Mathematics 5(1), 32–38", year: 1957, doi: "10.1137/0105003", read: "record" },
  "kim-2010": { by: "Edward D. Kim", title: "Geometric Combinatorics of Transportation Polytopes and the Behavior of the Simplex Method", from: "arXiv:1006.2416", year: 2010, url: "https://arxiv.org/abs/1006.2416", read: "text" },
  "tomizawa-1971": { by: "N. Tomizawa", title: "On some techniques useful for solution of transportation network problems", in: "Networks 1(2), 173–194", year: 1971, doi: "10.1002/net.3230010206", read: "abstract" },
  "edmonds-karp-1972": { by: "Jack Edmonds and Richard M. Karp", title: "Theoretical Improvements in Algorithmic Efficiency for Network Flow Problems", in: "Journal of the ACM 19(2), 248–264", year: 1972, doi: "10.1145/321694.321699", read: "record" },
  "ford-fulkerson-1956": { by: "L. R. Ford and D. R. Fulkerson", title: "Maximal Flow Through a Network", in: "Canadian Journal of Mathematics 8, 399–404", year: 1956, doi: "10.4153/CJM-1956-045-5", read: "abstract" },
  "dijkstra-1959": { by: "E. W. Dijkstra", title: "A note on two problems in connexion with graphs", in: "Numerische Mathematik 1(1), 269–271", year: 1959, doi: "10.1007/BF01386390", read: "record" },
  "kruskal-1956": { by: "Joseph B. Kruskal", title: "On the shortest spanning subtree of a graph and the traveling salesman problem", in: "Proceedings of the American Mathematical Society 7(1), 48–50", year: 1956, doi: "10.1090/S0002-9939-1956-0078686-7", read: "record" },
  "prim-1957": { by: "R. C. Prim", title: "Shortest Connection Networks And Some Generalizations", in: "Bell System Technical Journal 36(6), 1389–1401", year: 1957, doi: "10.1002/j.1538-7305.1957.tb01515.x", read: "record" },
  "heller-tompkins-1956": { by: "I. Heller and C. B. Tompkins", title: "An Extension of a Theorem of Dantzig's", in: "Linear Inequalities and Related Systems, Annals of Mathematics Studies 38, 247–254", year: 1956, doi: "10.1515/9781400881987-015", read: "record" },
  "unimodular-matrix": { by: "Wikipedia", title: "Unimodular matrix", url: "https://en.wikipedia.org/wiki/Unimodular_matrix", read: "page", seen: "2026-12-23" },
  "clarke-wright-1964": { by: "G. Clarke and J. W. Wright", title: "Scheduling of Vehicles from a Central Depot to a Number of Delivery Points", in: "Operations Research 12(4), 568–581", year: 1964, doi: "10.1287/opre.12.4.568", read: "abstract" },
  "croes-1958": { by: "G. A. Croes", title: "A Method for Solving Traveling-Salesman Problems", in: "Operations Research 6(6), 791–812", year: 1958, doi: "10.1287/opre.6.6.791", read: "abstract" },
  "miller-tucker-zemlin-1960": { by: "C. E. Miller, A. W. Tucker and R. A. Zemlin", title: "Integer Programming Formulation of Traveling Salesman Problems", in: "Journal of the ACM 7(4), 326–329", year: 1960, doi: "10.1145/321043.321046", read: "abstract" },
  "christofides-1976": { by: "Nicos Christofides", title: "Worst-Case Analysis of a New Heuristic for the Travelling Salesman Problem", in: "Report 388, Carnegie Mellon University, 1976; reprinted in Operations Research Forum 3(1)", year: 2022, doi: "10.1007/s43069-021-00101-z", read: "abstract" },
  "karlin-2021": { by: "Anna R. Karlin, Nathan Klein and Shayan Oveis Gharan", title: "A (slightly) improved approximation algorithm for metric TSP", in: "Proceedings of the 53rd Annual ACM SIGACT Symposium on Theory of Computing, 32–45", year: 2021, doi: "10.1145/3406325.3451009", read: "abstract" },
  "kirkpatrick-1983": { by: "S. Kirkpatrick, C. D. Gelatt and M. P. Vecchi", title: "Optimization by Simulated Annealing", in: "Science 220(4598), 671–680", year: 1983, doi: "10.1126/science.220.4598.671", read: "abstract" },
  "glover-1986": { by: "Fred Glover", title: "Future paths for integer programming and links to artificial intelligence", in: "Computers & Operations Research 13(5), 533–549", year: 1986, doi: "10.1016/0305-0548(86)90048-1", read: "record" },
  "shaw-1998": { by: "Paul Shaw", title: "Using Constraint Programming and Local Search Methods to Solve Vehicle Routing Problems", in: "Principles and Practice of Constraint Programming, Lecture Notes in Computer Science, 417–431", year: 1998, doi: "10.1007/3-540-49481-2_30", read: "record" },
  "ropke-pisinger-2006": { by: "Stefan Ropke and David Pisinger", title: "An Adaptive Large Neighborhood Search Heuristic for the Pickup and Delivery Problem with Time Windows", in: "Transportation Science 40(4), 455–472", year: 2006, doi: "10.1287/trsc.1050.0135", read: "abstract" },
  "cvrplib": { by: "CVRPLIB", title: "All Instances", from: "PUC-Rio", url: "https://galgos.inf.puc-rio.br/cvrplib/index.php/en/instances", read: "page", seen: "2026-12-23" },
  "ortools-routing": { by: "Google", title: "Routing Options", from: "OR-Tools documentation", url: "https://developers.google.com/optimization/routing/routing_options?hl=en", read: "page", seen: "2026-12-23" },

  // Inventory, scheduling and production
  "wagner-whitin-1958": { by: "Harvey M. Wagner and Thomson M. Whitin", title: "Dynamic Version of the Economic Lot Size Model", in: "Management Science 5(1), 89–96", year: 1958, doi: "10.1287/mnsc.5.1.89", read: "abstract" },
  "k-convex": { by: "Wikipedia", title: "K-convex function", url: "https://en.wikipedia.org/wiki/K-convex_function", read: "page", seen: "2026-12-23" },
  "clark-scarf-1960": { by: "Andrew J. Clark and Herbert Scarf", title: "Optimal Policies for a Multi-Echelon Inventory Problem", in: "Management Science 6(4), 475–490", year: 1960, doi: "10.1287/mnsc.6.4.475", read: "abstract" },
  "eppen-1979": { by: "Gary D. Eppen", title: "Effects of Centralization on Expected Costs in a Multi-Location Newsboy Problem", in: "Management Science 25(5), 498–501", year: 1979, doi: "10.1287/mnsc.25.5.498", read: "abstract" },
  "johnson-1954": { by: "S. M. Johnson", title: "Optimal two- and three-stage production schedules with setup times included", in: "Naval Research Logistics Quarterly 1(1), 61–68", year: 1954, doi: "10.1002/nav.3800010110", read: "abstract" },
  "smith-1956": { by: "Wayne E. Smith", title: "Various optimizers for single-stage production", in: "Naval Research Logistics Quarterly 3(1–2), 59–66", year: 1956, doi: "10.1002/nav.3800030106", read: "record" },
  "moore-1968": { by: "J. Michael Moore", title: "An n Job, One Machine Sequencing Algorithm for Minimizing the Number of Late Jobs", in: "Management Science 15(1), 102–109", year: 1968, doi: "10.1287/mnsc.15.1.102", read: "abstract" },
  "gilmore-gomory-1961": { by: "P. C. Gilmore and R. E. Gomory", title: "A Linear Programming Approach to the Cutting-Stock Problem", in: "Operations Research 9(6), 849–859", year: 1961, doi: "10.1287/opre.9.6.849", read: "abstract" },

  // Nonlinear optimization
  "kkt-conditions": { by: "Wikipedia", title: "Karush–Kuhn–Tucker conditions", url: "https://en.wikipedia.org/wiki/Karush%E2%80%93Kuhn%E2%80%93Tucker_conditions", read: "page", seen: "2026-12-23" },
  "markowitz-1952": { by: "Harry Markowitz", title: "Portfolio Selection", in: "The Journal of Finance 7(1), 77–91", year: 1952, doi: "10.1111/j.1540-6261.1952.tb01525.x", read: "record" },
  "ledoit-wolf-2004": { by: "Olivier Ledoit and Michael Wolf", title: "A well-conditioned estimator for large-dimensional covariance matrices", in: "Journal of Multivariate Analysis 88(2), 365–411", year: 2004, doi: "10.1016/S0047-259X(03)00096-4", read: "record" },
  "scipy-line-search": { by: "SciPy", title: "scipy.optimize.line_search", from: "SciPy documentation", url: "https://docs.scipy.org/doc/scipy/reference/generated/scipy.optimize.line_search.html", read: "page", seen: "2026-12-23" },
  "liu-nocedal-1989": { by: "Dong C. Liu and Jorge Nocedal", title: "On the limited memory BFGS method for large scale optimization", in: "Mathematical Programming 45(1–3), 503–528", year: 1989, doi: "10.1007/BF01589116", read: "record" },
  "mccormick-1976": { by: "Garth P. McCormick", title: "Computability of global solutions to factorable nonconvex programs: Part I – Convex underestimating problems", in: "Mathematical Programming 10(1), 147–175", year: 1976, doi: "10.1007/BF01580665", read: "record" },
  "androulakis-1995": { by: "I. P. Androulakis, C. D. Maranas and C. A. Floudas", title: "αBB: A global optimization method for general constrained nonconvex problems", in: "Journal of Global Optimization 7(4), 337–363", year: 1995, doi: "10.1007/BF01099647", read: "record" },
  "gleixner-2017": { by: "Ambros M. Gleixner, Timo Berthold, Benjamin Müller and Stefan Weltge", title: "Three enhancements for optimization-based bound tightening", in: "Journal of Global Optimization 67(4), 731–757", year: 2017, doi: "10.1007/s10898-016-0450-4", read: "record" },
  "wachter-biegler-2006": { by: "Andreas Wächter and Lorenz T. Biegler", title: "On the implementation of an interior-point filter line-search algorithm for large-scale nonlinear programming", in: "Mathematical Programming 106(1), 25–57", year: 2006, doi: "10.1007/s10107-004-0559-y", read: "record" },

  // Uncertainty and large-scale methods
  "rockafellar-uryasev-2000": { by: "R. Tyrrell Rockafellar and Stanislav Uryasev", title: "Optimization of conditional value-at-risk", in: "The Journal of Risk 2(3), 21–41", year: 2000, doi: "10.21314/JOR.2000.038", read: "abstract" },
  "bertsimas-sim-2004": { by: "Dimitris Bertsimas and Melvyn Sim", title: "The Price of Robustness", in: "Operations Research 52(1), 35–53", year: 2004, doi: "10.1287/opre.1030.0065", read: "abstract" },
  "kleywegt-2002": { by: "Anton J. Kleywegt, Alexander Shapiro and Tito Homem-de-Mello", title: "The Sample Average Approximation Method for Stochastic Discrete Optimization", in: "SIAM Journal on Optimization 12(2), 479–502", year: 2002, doi: "10.1137/S1052623499363220", read: "abstract" },
  "dantzig-wolfe-1960": { by: "George B. Dantzig and Philip Wolfe", title: "Decomposition Principle for Linear Programs", in: "Operations Research 8(1), 101–111", year: 1960, doi: "10.1287/opre.8.1.101", read: "abstract" },
  "benders-1962": { by: "J. F. Benders", title: "Partitioning procedures for solving mixed-variables programming problems", in: "Numerische Mathematik 4(1), 238–252", year: 1962, doi: "10.1007/BF01386316", read: "record" },
  "geoffrion-1974": { by: "A. M. Geoffrion", title: "Lagrangean relaxation for integer programming", in: "Mathematical Programming Studies, 82–114", year: 1974, doi: "10.1007/BFb0120690", read: "record" },
  "barnhart-1998": { by: "Cynthia Barnhart, Ellis L. Johnson, George L. Nemhauser, Martin W. P. Savelsbergh and Pamela H. Vance", title: "Branch-and-Price: Column Generation for Solving Huge Integer Programs", in: "Operations Research 46(3), 316–329", year: 1998, doi: "10.1287/opre.46.3.316", read: "abstract" },

  // Dynamic programming, queues and games
  "bellman-1954": { by: "Richard Bellman", title: "The theory of dynamic programming", in: "Bulletin of the American Mathematical Society 60(6), 503–515", year: 1954, doi: "10.1090/S0002-9904-1954-09848-8", read: "abstract" },
  "bellman-1957": { by: "Richard Bellman", title: "A Markovian Decision Process", in: "Indiana University Mathematics Journal 6(4), 679–684", year: 1957, doi: "10.1512/iumj.1957.6.56038", read: "record" },
  "curse-of-dimensionality": { by: "Wikipedia", title: "Curse of dimensionality", url: "https://en.wikipedia.org/wiki/Curse_of_dimensionality", read: "page", seen: "2026-12-23" },
  "little-1961": { by: "John D. C. Little", title: "A Proof for the Queuing Formula: L = λW", in: "Operations Research 9(3), 383–387", year: 1961, doi: "10.1287/opre.9.3.383", read: "abstract" },
  "kendall-1953": { by: "David G. Kendall", title: "Stochastic Processes Occurring in the Theory of Queues and their Analysis by the Method of the Imbedded Markov Chain", in: "The Annals of Mathematical Statistics 24(3), 338–354", year: 1953, doi: "10.1214/aoms/1177728975", read: "record" },
  "manne-1960": { by: "Alan S. Manne", title: "Linear Programming and Sequential Decisions", in: "Management Science 6(3), 259–267", year: 1960, doi: "10.1287/mnsc.6.3.259", read: "abstract" },
  "nash-1950": { by: "John F. Nash", title: "Equilibrium points in n-person games", in: "Proceedings of the National Academy of Sciences 36(1), 48–49", year: 1950, doi: "10.1073/pnas.36.1.48", read: "record" },
  "mavrotas-2009": { by: "George Mavrotas", title: "Effective implementation of the ε-constraint method in Multi-Objective Mathematical Programming problems", in: "Applied Mathematics and Computation 213(2), 455–465", year: 2009, doi: "10.1016/j.amc.2009.03.037", read: "record" },

  // Optimization at work
  "subramanian-1994": { by: "Radhika Subramanian, Richard P. Scheff, John D. Quillinan, D. Steve Wiper and Roy E. Marsten", title: "Coldstart: Fleet Assignment at Delta Air Lines", in: "Interfaces 24(1), 104–120", year: 1994, doi: "10.1287/inte.24.1.104", read: "abstract" },
  "smith-1992": { by: "Barry C. Smith, John F. Leimkuhler and Ross M. Darrow", title: "Yield Management at American Airlines", in: "Interfaces 22(1), 8–31", year: 1992, doi: "10.1287/inte.22.1.8", read: "abstract" },
  "holland-2017": { by: "Chuck Holland, Jack Levis, Ranganath Nuggehalli, Bob Santilli and Jeff Winters", title: "UPS Optimizes Delivery Routes", in: "Interfaces 47(1), 8–23", year: 2017, doi: "10.1287/inte.2016.0875", read: "abstract" },
  "farasyn-2011": { by: "Ingrid Farasyn and nine others", title: "Inventory Optimization at Procter & Gamble: Achieving Real Benefits Through User Adoption of Inventory Tools", in: "Interfaces 41(1), 66–78", year: 2011, doi: "10.1287/inte.1100.0546", read: "abstract" },
  "carlson-2012": { by: "Brian Carlson and twelve others", title: "MISO Unlocks Billions in Savings Through the Application of Operations Research for Energy and Ancillary Services Markets", in: "Interfaces 42(1), 58–73", year: 2012, doi: "10.1287/inte.1110.0601", read: "abstract" },
  "anderson-2015": { by: "Ross Anderson, Itai Ashlagi, David Gamarnik and Alvin E. Roth", title: "Finding long chains in kidney exchange using the traveling salesman problem", in: "Proceedings of the National Academy of Sciences 112(3), 663–668", year: 2015, doi: "10.1073/pnas.1421853112", read: "abstract" },
  "mclaren-2017": { by: "Joyce A. McLaren, Pieter J. Gagnon and Seth Mullendore", title: "Identifying Potential Markets for Behind-the-Meter Battery Energy Storage: A Survey of U.S. Demand Charges", from: "National Renewable Energy Laboratory", year: 2017, url: "https://www.osti.gov/biblio/1374803", read: "abstract" },

  // Software: each link is the licence itself, because licences change
  "highs-license": { by: "HiGHS", title: "Licence (MIT)", from: "GitHub", url: "https://github.com/ERGO-Code/HiGHS/blob/master/LICENSE.txt", read: "page", seen: "2026-12-23" },
  "cbc-license": { by: "COIN-OR CBC", title: "Licence (Eclipse Public License 2.0)", from: "GitHub", url: "https://github.com/coin-or/Cbc/blob/master/LICENSE", read: "page", seen: "2026-12-23" },
  "scip-license": { by: "SCIP", title: "Licence (Apache 2.0)", from: "GitHub", url: "https://github.com/scipopt/scip/blob/master/LICENSE", read: "page", seen: "2026-12-23" },
  "glpk-license": { by: "Wikipedia", title: "GNU Linear Programming Kit (GPL 3)", url: "https://en.wikipedia.org/wiki/GNU_Linear_Programming_Kit", read: "page", seen: "2026-12-23" },
  "ortools-license": { by: "Google OR-Tools", title: "Licence (Apache 2.0)", from: "GitHub", url: "https://github.com/google/or-tools/blob/main/LICENSE", read: "page", seen: "2026-12-23" },
  "clarabel-license": { by: "Clarabel", title: "Licence (Apache 2.0)", from: "GitHub", url: "https://github.com/oxfordcontrol/Clarabel.rs/blob/main/LICENSE.md", read: "page", seen: "2026-12-23" },
  "osqp-license": { by: "OSQP", title: "Licence (Apache 2.0)", from: "GitHub", url: "https://github.com/osqp/osqp/blob/master/LICENSE", read: "page", seen: "2026-12-23" },
  "scs-license": { by: "SCS", title: "Licence (MIT)", from: "GitHub", url: "https://github.com/cvxgrp/scs/blob/master/LICENSE.txt", read: "page", seen: "2026-12-23" },
  "ipopt-license": { by: "COIN-OR Ipopt", title: "Licence (Eclipse Public License 2.0)", from: "GitHub", url: "https://github.com/coin-or/Ipopt/blob/stable/3.14/LICENSE", read: "page", seen: "2026-12-23" },
  "scipy-license": { by: "SciPy", title: "Licence (BSD, 3 clauses)", from: "GitHub", url: "https://github.com/scipy/scipy/blob/main/LICENSE.txt", read: "page", seen: "2026-12-23" },
  "pulp-license": { by: "COIN-OR PuLP", title: "Licence", from: "GitHub", url: "https://github.com/coin-or/pulp/blob/master/LICENSE", read: "page", seen: "2026-12-23" },
  "pyomo-license": { by: "Pyomo", title: "Licence", from: "GitHub", url: "https://github.com/Pyomo/pyomo/blob/main/LICENSE.md", read: "page", seen: "2026-12-23" },
  "cvxpy-license": { by: "CVXPY", title: "Licence (Apache 2.0)", from: "GitHub", url: "https://github.com/cvxpy/cvxpy/blob/master/LICENSE", read: "page", seen: "2026-12-23" },
  "cvxpy-solvers": { by: "CVXPY", title: "Solver Features", from: "CVXPY documentation", url: "https://www.cvxpy.org/tutorial/solvers/index.html", read: "page", seen: "2026-12-23" },
  "scipy-highs": { by: "SciPy", title: "linprog(method='highs')", from: "SciPy documentation", url: "https://docs.scipy.org/doc/scipy/reference/optimize.linprog-highs.html", read: "page", seen: "2026-12-23" },

  // Textbooks
  "hillier-lieberman": { by: "Frederick S. Hillier and Gerald J. Lieberman", title: "Introduction to Operations Research", from: "McGraw Hill", url: "https://www.mheducation.com/highered/product/Introduction-to-Operations-Research-Hillier.html", read: "record" },
  "winston": { by: "Wayne L. Winston", title: "Operations Research: Applications and Algorithms", url: "https://openlibrary.org/works/OL2963851W", read: "record" },
  "bertsimas-tsitsiklis-1997": { by: "Dimitris Bertsimas and John N. Tsitsiklis", title: "Introduction to Linear Optimization", from: "Athena Scientific", year: 1997, url: "http://athenasc.com/linoptbook.html", read: "record" },
  "ahuja-magnanti-orlin-1993": { by: "Ravindra K. Ahuja, Thomas L. Magnanti and James B. Orlin", title: "Network Flows: Theory, Algorithms, and Applications", from: "Prentice Hall", year: 1993, url: "https://openlibrary.org/works/OL11310827W", read: "record" },
  "wolsey-2020": { by: "Laurence A. Wolsey", title: "Integer Programming", from: "Wiley", year: 2020, doi: "10.1002/9781119606475", read: "record" },
  "conforti-2014": { by: "Michele Conforti, Gérard Cornuéjols and Giacomo Zambelli", title: "Integer Programming", from: "Springer", year: 2014, doi: "10.1007/978-3-319-11008-0", read: "record" },
  "puterman-1994": { by: "Martin L. Puterman", title: "Markov Decision Processes: Discrete Stochastic Dynamic Programming", from: "Wiley", year: 1994, doi: "10.1002/9780470316887", read: "record" },
  "shortle-2018": { by: "John F. Shortle, James M. Thompson, Donald Gross and Carl M. Harris", title: "Fundamentals of Queueing Theory", from: "Wiley", year: 2018, doi: "10.1002/9781119453765", read: "record" },
  "pinedo-2022": { by: "Michael L. Pinedo", title: "Scheduling: Theory, Algorithms, and Systems", from: "Springer", year: 2022, doi: "10.1007/978-3-031-05921-6", read: "record" },
  "nahmias": { by: "Steven Nahmias and Tava Lennon Olsen", title: "Production and Operations Analysis", url: "https://openlibrary.org/works/OL24151315W", read: "record" },
  "silver-2017": { by: "Edward A. Silver, David F. Pyke and Douglas J. Thomas", title: "Inventory and Production Management in Supply Chains", from: "CRC Press", year: 2017, doi: "10.1201/9781315374406", read: "record" },
  "boyd-vandenberghe-2004": { by: "Stephen Boyd and Lieven Vandenberghe", title: "Convex Optimization", from: "Cambridge University Press; free to read on the authors' page", year: 2004, url: "https://web.stanford.edu/~boyd/cvxbook/", read: "record" },
  "nocedal-wright-2006": { by: "Jorge Nocedal and Stephen J. Wright", title: "Numerical Optimization", from: "Springer", year: 2006, doi: "10.1007/978-0-387-40065-5", read: "record" },
};
